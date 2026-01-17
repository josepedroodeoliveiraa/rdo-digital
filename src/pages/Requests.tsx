import { useState } from 'react';
import { Package, Wrench, Plus, Clock, CheckCircle, XCircle, ChevronRight } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Request, RequestStatus } from '@/types';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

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
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');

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

  return (
    <AppLayout title="Requisições">
      <div className="animate-fade-in">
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

            return (
              <div key={request.id} className="touch-card">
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

        {/* FAB */}
        <Button
          variant="accent"
          size="lg"
          className="fixed bottom-24 right-4 z-40 rounded-full shadow-lg w-14 h-14 p-0"
        >
          <Plus className="w-6 h-6" />
        </Button>
      </div>
    </AppLayout>
  );
}
