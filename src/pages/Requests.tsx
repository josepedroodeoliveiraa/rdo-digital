import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Wrench, Plus, Clock, CheckCircle, XCircle, ChevronRight, AlertTriangle, FileText } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Request, RequestStatus } from '@/types';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { mockRDOs } from '@/data/mockData';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useAuth } from '@/contexts/AuthContext';

const mockRequests: Request[] = [
  {
    id: 'req-1',
    rdoId: 'rdo-1',
    dailyRecordId: 'dr-1',
    type: 'material',
    description: 'Perfil metálico 50x50mm - 10 metros',
    quantity: 10,
    reason: 'missing',
    urgency: 'high',
    photos: [],
    impact: ['deadline'],
    status: 'analyzing',
    createdBy: 'user-2',
    createdAt: '2024-01-16T10:00:00',
    updatedAt: '2024-01-16T10:00:00',
    statusHistory: [],
  },
  {
    id: 'req-2',
    rdoId: 'rdo-1',
    type: 'tool',
    description: 'Furadeira de impacto',
    quantity: 1,
    reason: 'damaged',
    urgency: 'critical',
    photos: [],
    impact: ['deadline', 'cost'],
    status: 'approved',
    createdBy: 'user-2',
    createdAt: '2024-01-15T14:00:00',
    updatedAt: '2024-01-16T09:00:00',
    statusHistory: [],
  },
];

const statusConfig: Record<RequestStatus, { label: string; className: string; icon: typeof Clock }> = {
  created: { label: 'Criada', className: 'bg-secondary text-secondary-foreground', icon: Clock },
  analyzing: { label: 'Em Análise', className: 'bg-info/10 text-info', icon: Clock },
  approved: { label: 'Aprovada', className: 'bg-success/10 text-success', icon: CheckCircle },
  rejected: { label: 'Rejeitada', className: 'bg-destructive/10 text-destructive', icon: XCircle },
  in_progress: { label: 'Em Atendimento', className: 'bg-accent/10 text-accent', icon: Clock },
  completed: { label: 'Atendida', className: 'bg-success/10 text-success', icon: CheckCircle },
  cancelled: { label: 'Cancelada', className: 'bg-muted text-muted-foreground', icon: XCircle },
};

const urgencyLabels: Record<string, { label: string; className: string }> = {
  low: { label: 'Baixa', className: 'bg-secondary text-secondary-foreground' },
  medium: { label: 'Média', className: 'bg-info/10 text-info' },
  high: { label: 'Alta', className: 'bg-warning/10 text-warning' },
  critical: { label: 'Crítica', className: 'bg-destructive/10 text-destructive' },
};

type FilterStatus = RequestStatus | 'all';

export default function Requests() {
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [showContextWarning, setShowContextWarning] = useState(false);
  
  const isLeader = user?.role === 'leader';

  const filteredRequests = mockRequests.filter(
    req => statusFilter === 'all' || req.status === statusFilter
  );

  const filters: { value: FilterStatus; label: string }[] = [
    { value: 'all', label: 'Todas' },
    { value: 'created', label: 'Criadas' },
    { value: 'analyzing', label: 'Em Análise' },
    { value: 'approved', label: 'Aprovadas' },
    { value: 'in_progress', label: 'Em Atendimento' },
    { value: 'completed', label: 'Atendidas' },
  ];

  // Get RDO and Daily Record info for each request
  const getRequestContext = (request: Request) => {
    const rdo = mockRDOs.find(r => r.id === request.rdoId);
    const dailyRecord = rdo?.dailyRecords.find(dr => dr.id === request.dailyRecordId);
    return { rdo, dailyRecord };
  };

  const handleFABClick = () => {
    if (isLeader) {
      setShowContextWarning(true);
    }
  };

  return (
    <AppLayout title="Requisições">
      <div className="animate-fade-in">
        {/* Context Warning Modal for Leaders */}
        {showContextWarning && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-background rounded-2xl p-6 max-w-sm w-full shadow-xl">
              <div className="text-center">
                <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-warning" />
                <h3 className="text-lg font-bold text-foreground mb-2">
                  Contexto Obrigatório
                </h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Requisições devem ser criadas a partir de um Registro Diário para garantir rastreabilidade.
                </p>
                <div className="space-y-3">
                  <Link to="/rdos?status=execution,pending" className="block">
                    <Button variant="accent" className="w-full">
                      <FileText className="w-4 h-4 mr-2" />
                      Ir para Obras Ativas
                    </Button>
                  </Link>
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => setShowContextWarning(false)}
                  >
                    Fechar
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex gap-2 px-4 py-3">
            {filters.map((filter) => (
              <button
                key={filter.value}
                onClick={() => setStatusFilter(filter.value)}
                className={cn(
                  "px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap",
                  statusFilter === filter.value
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <ScrollBar orientation="horizontal" className="invisible" />
        </ScrollArea>

        {/* Request List */}
        <div className="px-4 space-y-3 pb-4">
          {filteredRequests.map((request) => {
            const status = statusConfig[request.status];
            const urgency = urgencyLabels[request.urgency];
            const StatusIcon = status.icon;
            const { rdo, dailyRecord } = getRequestContext(request);

            return (
              <div key={request.id} className="touch-card">
                {/* RDO/Daily Record Context */}
                {rdo && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2 pb-2 border-b border-border">
                    <span className="font-medium text-foreground">{rdo.client}</span>
                    {dailyRecord && (
                      <>
                        <span>•</span>
                        <Link 
                          to={`/rdos/${rdo.id}/daily-record/${dailyRecord.id}`}
                          className="text-accent hover:underline"
                        >
                          Registro {format(new Date(dailyRecord.date), "dd/MM", { locale: ptBR })}
                        </Link>
                      </>
                    )}
                  </div>
                )}
                
                <div className="flex items-start gap-3">
                  <div className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center",
                    request.type === 'material' ? "bg-info/10 text-info" : "bg-accent/10 text-accent"
                  )}>
                    {request.type === 'material' ? (
                      <Package className="w-5 h-5" />
                    ) : (
                      <Wrench className="w-5 h-5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className={cn("status-badge", status.className)}>
                        <StatusIcon className="w-3 h-3 mr-1" />
                        {status.label}
                      </span>
                      <span className={cn("status-badge", urgency.className)}>
                        {urgency.label}
                      </span>
                    </div>
                    <p className="font-medium text-foreground">{request.description}</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Qtd: {request.quantity} • {request.type === 'material' ? 'Material' : 'Ferramenta'}
                    </p>
                    {request.impact.length > 0 && (
                      <div className="flex gap-2 mt-2">
                        {request.impact.includes('deadline') && (
                          <span className="text-xs bg-warning/10 text-warning px-2 py-0.5 rounded">
                            Impacta prazo
                          </span>
                        )}
                        {request.impact.includes('cost') && (
                          <span className="text-xs bg-destructive/10 text-destructive px-2 py-0.5 rounded">
                            Impacta custo
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground" />
                </div>
              </div>
            );
          })}

          {filteredRequests.length === 0 && (
            <div className="text-center py-12">
              <Package className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">Nenhuma requisição encontrada</p>
            </div>
          )}
        </div>

        {/* FAB - Different behavior for Leaders vs Supervisors */}
        {isLeader ? (
          <Button
            variant="accent"
            size="lg"
            className="fixed bottom-24 right-4 z-40 rounded-full shadow-lg w-14 h-14 p-0"
            onClick={handleFABClick}
          >
            <Plus className="w-6 h-6" />
          </Button>
        ) : (
          <Link to="/requests/new">
            <Button
              variant="accent"
              size="lg"
              className="fixed bottom-24 right-4 z-40 rounded-full shadow-lg w-14 h-14 p-0"
            >
              <Plus className="w-6 h-6" />
            </Button>
          </Link>
        )}
      </div>
    </AppLayout>
  );
}
