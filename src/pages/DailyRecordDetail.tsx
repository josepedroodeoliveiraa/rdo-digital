import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, MapPin, Clock, CheckCircle, AlertTriangle, Ban,
  Camera, Shield, Package, Plus, ChevronRight, Users, FileText, Wrench,
  Search, Calendar, X, ZoomIn
} from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { mockRDOs } from '@/data/mockData';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { getDailyRecordStatus, getStatusStyles } from '@/lib/dailyRecordStatus';
import { Request, RequestStatus } from '@/types';
import { useDailyRecords } from '@/hooks/useDailyRecords';

// Mock requests linked to daily records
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
    createdAt: '2024-01-15T10:00:00',
    updatedAt: '2024-01-15T10:00:00',
    statusHistory: [],
  },
  {
    id: 'req-2',
    rdoId: 'rdo-1',
    dailyRecordId: 'dr-1',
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
  rejected: { label: 'Rejeitada', className: 'bg-destructive/10 text-destructive', icon: Ban },
  in_progress: { label: 'Em Atendimento', className: 'bg-accent/10 text-accent', icon: Clock },
  completed: { label: 'Atendida', className: 'bg-success/10 text-success', icon: CheckCircle },
  cancelled: { label: 'Cancelada', className: 'bg-muted text-muted-foreground', icon: Ban },
};

const urgencyLabels: Record<string, { label: string; className: string }> = {
  low: { label: 'Baixa', className: 'bg-secondary text-secondary-foreground' },
  medium: { label: 'Média', className: 'bg-info/10 text-info' },
  high: { label: 'Alta', className: 'bg-warning/10 text-warning' },
  critical: { label: 'Crítica', className: 'bg-destructive/10 text-destructive' },
};

export default function DailyRecordDetail() {
  const { id: rdoId, recordId } = useParams();
  const rdo = mockRDOs.find(r => r.id === rdoId);
  
  // Photo viewer modal state
  const [photoViewerOpen, setPhotoViewerOpen] = useState(false);
  const [photoViewerType, setPhotoViewerType] = useState<'epi' | 'service'>('epi');
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  
  // Use hook to get records from persistent store
  const { getRecordById, records } = useDailyRecords(rdoId || '');
  
  // Try to find record in hook store first, then fallback to mock data
  const record = getRecordById(recordId || '') || rdo?.dailyRecords.find(dr => dr.id === recordId);

  // RDO not found
  if (!rdo) {
    return (
      <AppLayout title="Projeto não encontrado">
        <div className="animate-fade-in px-4 py-8">
          <div className="touch-card text-center py-8 border-warning border-2">
            <Search className="w-16 h-16 mx-auto mb-4 text-warning" />
            <h2 className="text-xl font-bold text-foreground mb-2">
              Projeto não encontrado
            </h2>
            <p className="text-muted-foreground mb-6">
              O projeto solicitado não existe ou foi removido.
            </p>
            <div className="space-y-3">
              <Link to="/rdos" className="block">
                <Button variant="accent" className="w-full">
                  Ver Todos os Projetos
                </Button>
              </Link>
              <Link to="/" className="block">
                <Button variant="outline" className="w-full">
                  Voltar ao Início
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  // Record not found - show helpful message with options
  if (!record) {
    return (
      <AppLayout title="Registro não encontrado">
        <div className="animate-fade-in px-4 py-8">
          {/* Project Context */}
          <div className="px-4 py-3 bg-accent/10 border-b border-accent/20 -mx-4 -mt-8 mb-6">
            <Link to={`/rdos/${rdo.id}`} className="flex items-center gap-2 text-accent text-sm mb-1">
              <ArrowLeft className="w-4 h-4" />
              Voltar ao Projeto
            </Link>
            <p className="font-bold text-foreground">{rdo.client}</p>
            <p className="text-sm text-muted-foreground">
              {rdo.location.city}/{rdo.location.state}
            </p>
          </div>

          <div className="touch-card text-center py-8 border-warning border-2">
            <Calendar className="w-16 h-16 mx-auto mb-4 text-warning" />
            <h2 className="text-xl font-bold text-foreground mb-2">
              Registro Diário não encontrado
            </h2>
            <p className="text-muted-foreground mb-4">
              O registro solicitado não existe ou foi removido.
            </p>
            <p className="text-sm text-muted-foreground mb-6">
              ID buscado: <code className="bg-muted px-2 py-1 rounded">{recordId}</code>
            </p>
            
            {records.length > 0 && (
              <div className="mb-6">
                <p className="text-sm font-medium text-foreground mb-3">
                  Registros disponíveis para este projeto:
                </p>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {records.slice(0, 5).map(r => (
                    <Link 
                      key={r.id} 
                      to={`/rdos/${rdo.id}/daily-record/${r.id}`}
                      className="block p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors text-left"
                    >
                      <p className="font-medium text-foreground">
                        {format(new Date(r.date), "EEEE, dd 'de' MMMM", { locale: ptBR })}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        ID: {r.id}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
            
            <div className="space-y-3">
              <Link to={`/rdos/${rdo.id}/daily-record/new`} className="block">
                <Button variant="accent" className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Novo Registro
                </Button>
              </Link>
              <Link to={`/rdos/${rdo.id}`} className="block">
                <Button variant="outline" className="w-full">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Voltar ao Projeto
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  const statusInfo = getDailyRecordStatus(record);
  const styles = getStatusStyles(statusInfo.status);
  
  // Get linked requests for this daily record
  const linkedRequests = mockRequests.filter(req => req.dailyRecordId === record.id);
  
  // Compliance checks
  const hasCheckIn = !!record.checkIn;
  const hasEpiPhotos = record.epiPhotos.length > 0;
  const hasServicePhotos = record.servicePhotos.length > 0;

  // Get current photos for viewer
  const currentPhotos = photoViewerType === 'epi' ? record.epiPhotos : record.servicePhotos;

  const openPhotoViewer = (type: 'epi' | 'service', index = 0) => {
    setPhotoViewerType(type);
    setSelectedPhotoIndex(index);
    setPhotoViewerOpen(true);
  };

  return (
    <AppLayout title="Registro Diário">
      <div className="animate-fade-in">
        {/* Header with RDO context */}
        <div className="px-4 py-3 bg-accent/10 border-b border-accent/20">
          <Link to={`/rdos/${rdo.id}`} className="flex items-center gap-2 text-accent text-sm mb-1">
            <ArrowLeft className="w-4 h-4" />
            Voltar ao RDO
          </Link>
          <p className="font-bold text-foreground">{rdo.client}</p>
          <p className="text-sm text-muted-foreground">
            {rdo.location.city}/{rdo.location.state}
          </p>
        </div>

        {/* Status Banner */}
        <div className={cn(
          "px-4 py-3 border-b",
          styles.bgColor
        )}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center",
                styles.bgColor, styles.textColor
              )}>
                {statusInfo.status === 'complete' && <CheckCircle className="w-5 h-5" />}
                {statusInfo.status === 'incomplete' && <Clock className="w-5 h-5" />}
              </div>
              <div>
                <p className="font-semibold text-foreground capitalize">
                  {format(new Date(record.date), "EEEE, dd 'de' MMMM", { locale: ptBR })}
                </p>
                <Badge 
                  variant="outline" 
                  className={cn("text-xs", styles.textColor, styles.borderColor)}
                >
                  {styles.label}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 py-4 space-y-4">
          {/* Informational note for missing check-in - not blocking */}
          {!hasCheckIn && (
            <div className="touch-card border-muted border bg-muted/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">
                  Sem check-in registrado
                </p>
              </div>
            </div>
          )}

          {/* Compliance Indicators */}
          <div className="touch-card">
            <h4 className="section-title mb-3">Itens Obrigatórios</h4>
            <div className="space-y-3">
              {/* Check-in - Only show if completed */}
              {hasCheckIn && (
                <div className="flex items-center justify-between p-3 rounded-lg border bg-success/5 border-success/20">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center bg-success/10 text-success">
                      <CheckCircle className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Check-in</p>
                      <p className="text-sm text-muted-foreground">
                        Realizado às {record.checkIn?.time}
                      </p>
                    </div>
                  </div>
                  <MapPin className="w-5 h-5 text-success" />
                </div>
              )}

              {/* EPI Photos */}
              <div className={cn(
                "flex items-center justify-between p-3 rounded-lg border",
                hasEpiPhotos ? "bg-success/5 border-success/20" : "bg-destructive/5 border-destructive/20"
              )}>
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center",
                    hasEpiPhotos ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
                  )}>
                    {hasEpiPhotos ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Fotos de EPI</p>
                    <p className="text-sm text-muted-foreground">
                      {hasEpiPhotos ? `${record.epiPhotos.length} foto(s)` : 'Nenhuma foto'}
                    </p>
                  </div>
                </div>
                {hasEpiPhotos ? (
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => openPhotoViewer('epi', 0)}
                  >
                    <ZoomIn className="w-4 h-4 mr-1" />
                    Ver
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" disabled>
                    <Camera className="w-4 h-4 mr-1" />
                    Enviar
                  </Button>
                )}
              </div>

              {/* Service Photos */}
              <div className={cn(
                "flex items-center justify-between p-3 rounded-lg border",
                hasServicePhotos ? "bg-success/5 border-success/20" : "bg-destructive/5 border-destructive/20"
              )}>
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center",
                    hasServicePhotos ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
                  )}>
                    {hasServicePhotos ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Fotos do Serviço</p>
                    <p className="text-sm text-muted-foreground">
                      {hasServicePhotos ? `${record.servicePhotos.length} foto(s)` : 'Nenhuma foto'}
                    </p>
                  </div>
                </div>
                {hasServicePhotos ? (
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => openPhotoViewer('service', 0)}
                  >
                    <ZoomIn className="w-4 h-4 mr-1" />
                    Ver
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" disabled>
                    <Camera className="w-4 h-4 mr-1" />
                    Enviar
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Status Summary - Show completed vs pending items */}
          {statusInfo.status === 'incomplete' && (
            <div className="touch-card border border-border">
              <h4 className="section-title mb-3">Resumo do Registro</h4>
              
              {/* Completed Items - Always show what's done */}
              <div className="space-y-2 mb-4">
                <p className="text-xs font-medium text-success uppercase tracking-wide">Itens Concluídos</p>
                {hasCheckIn && (
                  <div className="flex items-center gap-2 text-sm text-success">
                    <CheckCircle className="w-4 h-4" />
                    <span>Check-in realizado às {record.checkIn?.time}</span>
                  </div>
                )}
                {hasEpiPhotos && (
                  <div className="flex items-center gap-2 text-sm text-success">
                    <CheckCircle className="w-4 h-4" />
                    <span>{record.epiPhotos.length} foto(s) de EPI enviada(s)</span>
                  </div>
                )}
                {hasServicePhotos && (
                  <div className="flex items-center gap-2 text-sm text-success">
                    <CheckCircle className="w-4 h-4" />
                    <span>{record.servicePhotos.length} foto(s) do serviço enviada(s)</span>
                  </div>
                )}
                {record.servicesDescription && (
                  <div className="flex items-center gap-2 text-sm text-success">
                    <CheckCircle className="w-4 h-4" />
                    <span>Descrição do serviço preenchida</span>
                  </div>
                )}
                {!hasCheckIn && !hasEpiPhotos && !hasServicePhotos && !record.servicesDescription && (
                  <p className="text-sm text-muted-foreground italic">Nenhum item concluído ainda</p>
                )}
              </div>

              {/* Pending mandatory items */}
              {statusInfo.missingItems.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Itens Pendentes</p>
                  {statusInfo.missingItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="w-4 h-4" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Informational items */}
              {statusInfo.infoItems.length > 0 && (
                <div className="space-y-2 mt-4 pt-4 border-t border-border/50">
                  <p className="text-xs font-medium text-muted-foreground/70 uppercase tracking-wide">Observações</p>
                  {statusInfo.infoItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-sm text-muted-foreground/70">
                      <FileText className="w-4 h-4" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Team Present */}
          {record.teamPresent.length > 0 && (
            <div className="touch-card">
              <div className="flex items-center gap-2 mb-3">
                <Users className="w-5 h-5 text-accent" />
                <h4 className="section-title">Equipe Presente</h4>
              </div>
              <div className="space-y-2">
                {record.teamPresent.filter(m => m.present).map((member) => (
                  <div key={member.id} className="flex items-center gap-2 text-sm">
                    <CheckCircle className="w-4 h-4 text-success" />
                    <span className="font-medium">{member.name}</span>
                    <span className="text-muted-foreground">- {member.role}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Services Description */}
          {record.servicesDescription && (
            <div className="touch-card">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="w-5 h-5 text-accent" />
                <h4 className="section-title">Serviços Executados</h4>
              </div>
              <p className="text-foreground">{record.servicesDescription}</p>
            </div>
          )}

          {/* Linked Requests Section */}
          <div className="touch-card">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-accent" />
                <h4 className="section-title">Requisições</h4>
              </div>
              <Link to={`/requests/new?rdoId=${rdo.id}&dailyRecordId=${record.id}`}>
                <Button variant="accent" size="sm">
                  <Plus className="w-4 h-4 mr-1" />
                  Nova Requisição
                </Button>
              </Link>
            </div>

            {linkedRequests.length === 0 ? (
              <div className="text-center py-6 border border-dashed border-border rounded-lg">
                <Package className="w-10 h-10 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Nenhuma requisição neste registro
                </p>
                <Link to={`/requests/new?rdoId=${rdo.id}&dailyRecordId=${record.id}`}>
                  <Button variant="outline" size="sm" className="mt-3">
                    <Plus className="w-4 h-4 mr-1" />
                    Criar Requisição
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {linkedRequests.map((request) => {
                  const status = statusConfig[request.status];
                  const urgency = urgencyLabels[request.urgency];
                  const StatusIcon = status.icon;

                  return (
                    <Link
                      key={request.id}
                      to={`/requests/${request.id}`}
                      className="flex items-start gap-3 p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                    >
                      <div className={cn(
                        "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                        request.type === 'material' ? "bg-info/10 text-info" : "bg-accent/10 text-accent"
                      )}>
                        {request.type === 'material' ? (
                          <Package className="w-4 h-4" />
                        ) : (
                          <Wrench className="w-4 h-4" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className={cn("status-badge text-xs", status.className)}>
                            <StatusIcon className="w-3 h-3 mr-1" />
                            {status.label}
                          </span>
                          <span className={cn("status-badge text-xs", urgency.className)}>
                            {urgency.label}
                          </span>
                        </div>
                        <p className="font-medium text-foreground text-sm truncate">
                          {request.description}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Qtd: {request.quantity}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Observations */}
          {record.observations && (
            <div className="touch-card">
              <h4 className="section-title mb-2">Observações</h4>
              <p className="text-foreground">{record.observations}</p>
            </div>
          )}

          {/* Signature */}
          {record.signature && (
            <div className="touch-card bg-success/5 border-success/20">
              <div className="flex items-center gap-2 text-success">
                <CheckCircle className="w-5 h-5" />
                <span className="font-semibold">Assinado por {record.signature}</span>
              </div>
              {record.signedAt && (
                <p className="text-sm text-muted-foreground mt-1">
                  {format(new Date(record.signedAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Photo Viewer Modal */}
      <Dialog open={photoViewerOpen} onOpenChange={setPhotoViewerOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Camera className="w-5 h-5" />
              {photoViewerType === 'epi' ? 'Fotos de EPI' : 'Fotos do Serviço'}
              <Badge variant="secondary" className="ml-2">
                {selectedPhotoIndex + 1} / {currentPhotos.length}
              </Badge>
            </DialogTitle>
          </DialogHeader>
          
          {currentPhotos.length > 0 ? (
            <div className="space-y-4">
              {/* Main Photo */}
              <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
                <img 
                  src={currentPhotos[selectedPhotoIndex]?.url || '/placeholder.svg'} 
                  alt={currentPhotos[selectedPhotoIndex]?.caption || 'Foto'}
                  className="w-full h-full object-contain"
                />
              </div>
              
              {/* Photo Caption */}
              {currentPhotos[selectedPhotoIndex]?.caption && (
                <p className="text-sm text-muted-foreground text-center">
                  {currentPhotos[selectedPhotoIndex].caption}
                </p>
              )}
              
              {/* Thumbnail Navigation */}
              {currentPhotos.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {currentPhotos.map((photo, index) => (
                    <button
                      key={photo.id || index}
                      onClick={() => setSelectedPhotoIndex(index)}
                      className={cn(
                        "shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all",
                        selectedPhotoIndex === index 
                          ? "border-accent ring-2 ring-accent/20" 
                          : "border-transparent hover:border-muted-foreground/30"
                      )}
                    >
                      <img 
                        src={photo.url || '/placeholder.svg'} 
                        alt={`Miniatura ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
              
              {/* Navigation Buttons */}
              {currentPhotos.length > 1 && (
                <div className="flex justify-between">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedPhotoIndex(prev => prev > 0 ? prev - 1 : currentPhotos.length - 1)}
                  >
                    Anterior
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedPhotoIndex(prev => prev < currentPhotos.length - 1 ? prev + 1 : 0)}
                  >
                    Próxima
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              <Camera className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Nenhuma foto disponível</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
