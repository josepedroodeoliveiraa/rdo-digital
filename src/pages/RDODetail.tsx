import { useParams, Link } from 'react-router-dom';
import { 
  MapPin, Calendar, FileText, Package, Camera, 
  ChevronRight, Plus, Clock, CheckCircle, AlertTriangle, Ban, Lock
} from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { mockRDOs, pipelineLabels, pipelineColors, mockAlerts, currentUser } from '@/data/mockData';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  getDailyRecordStatus, 
  findTodayRecord, 
  getStatusStyles 
} from '@/lib/dailyRecordStatus';
import { canCreateDailyLog, getWorkTypeLabel } from '@/lib/permissions';

export default function RDODetail() {
  const { id } = useParams();
  const rdo = mockRDOs.find(r => r.id === id);
  const alerts = mockAlerts.filter(a => a.rdoId === id && !a.acknowledged);

  if (!rdo) {
    return (
      <AppLayout title="RDO não encontrado">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">RDO não encontrado</p>
        </div>
      </AppLayout>
    );
  }

  const workTypeLabel = getWorkTypeLabel(rdo.workType);
  const createPermission = canCreateDailyLog(currentUser, rdo);

  return (
    <AppLayout title={rdo.client}>
      <div className="animate-fade-in">
        {/* Status Header */}
        <div className={cn("px-4 py-4", pipelineColors[rdo.status])}>
          <div className="flex items-center justify-between">
            <div>
              <span className="text-white/80 text-sm">Status</span>
              <p className="text-white font-bold text-lg">{pipelineLabels[rdo.status]}</p>
            </div>
            <span className="bg-white/20 text-white px-3 py-1 rounded-full text-sm font-medium">
              {workTypeLabel}
            </span>
          </div>
        </div>

        {/* Alerts */}
        {alerts.length > 0 && (
          <div className="px-4 py-3 bg-warning/10 border-b border-warning/20">
            <div className="flex items-center gap-2 text-warning">
              <AlertTriangle className="w-5 h-5" />
              <span className="font-semibold">{alerts.length} alerta(s) ativo(s)</span>
            </div>
          </div>
        )}

        {/* Info Cards */}
        <div className="px-4 py-4 space-y-4">
          {/* Client & Location */}
          <div className="touch-card">
            <h3 className="font-semibold text-foreground mb-3">{rdo.client}</h3>
            <div className="space-y-2 text-sm text-muted-foreground">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-0.5 text-accent" />
                <span>{rdo.location.address}, {rdo.location.city}/{rdo.location.state}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-accent" />
                <span>
                  {format(new Date(rdo.startDate), "dd/MM/yyyy", { locale: ptBR })} - {format(new Date(rdo.endDate), "dd/MM/yyyy", { locale: ptBR })}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-accent" />
                <span>Pedido: {rdo.orderId}</span>
              </div>
            </div>
          </div>

          {/* Contract Object */}
          <div className="touch-card">
            <h4 className="section-title mb-2">Objeto Contratual</h4>
            <p className="text-foreground">{rdo.contractObject}</p>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="touch-card text-center">
              <FileText className="w-6 h-6 mx-auto mb-1 text-accent" />
              <p className="text-2xl font-bold text-foreground">{rdo.dailyRecords.length}</p>
              <p className="text-xs text-muted-foreground">Registros</p>
            </div>
            <div className="touch-card text-center">
              <Package className="w-6 h-6 mx-auto mb-1 text-accent" />
              <p className="text-2xl font-bold text-foreground">{rdo.requests.length}</p>
              <p className="text-xs text-muted-foreground">Requisições</p>
            </div>
            <div className="touch-card text-center">
              <Camera className="w-6 h-6 mx-auto mb-1 text-accent" />
              <p className="text-2xl font-bold text-foreground">
                {rdo.dailyRecords.reduce((acc, dr) => acc + dr.servicePhotos.length + dr.epiPhotos.length, 0)}
              </p>
              <p className="text-xs text-muted-foreground">Fotos</p>
            </div>
          </div>

          {/* Daily Records Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="section-title">Registros Diários</h4>
              {(rdo.status === 'execution' || rdo.status === 'pending') && (() => {
                const todayRecord = findTodayRecord(rdo.dailyRecords);
                if (todayRecord) {
                  // Today's record exists - open it instead
                  return (
                    <Link to={`/rdos/${rdo.id}/records/${todayRecord.id}`}>
                      <Button variant="outline" size="sm">
                        <FileText className="w-4 h-4 mr-1" />
                        Abrir Registro de Hoje
                      </Button>
                    </Link>
                  );
                }
                
                // Check permissions for creating
                if (!createPermission.allowed) {
                  return (
                    <Button variant="outline" size="sm" disabled className="opacity-50">
                      <Lock className="w-4 h-4 mr-1" />
                      Registro Restrito
                    </Button>
                  );
                }
                
                // No record for today - allow creation
                return (
                  <Link to={`/rdos/${rdo.id}/daily-record/new`}>
                    <Button variant="accent" size="sm">
                      <Plus className="w-4 h-4 mr-1" />
                      Registro Diário (Hoje)
                    </Button>
                  </Link>
                );
              })()}
            </div>

            {/* Permission Warning for Supervisors on own_team projects */}
            {!createPermission.allowed && currentUser.role === 'supervisor' && (
              <div className="mb-3 p-3 rounded-lg bg-muted/50 border border-border">
                <div className="flex items-start gap-2 text-sm">
                  <Lock className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-foreground">Visualização apenas</p>
                    <p className="text-muted-foreground text-xs mt-0.5">
                      {createPermission.reason}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {rdo.dailyRecords.length === 0 ? (
              <div className="touch-card text-center py-8">
                <Clock className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
                <p className="text-muted-foreground">Nenhum registro diário ainda</p>
                {createPermission.allowed && (
                  <Link to={`/rdos/${rdo.id}/daily-record/new`}>
                    <Button variant="accent" className="mt-4">
                      <Plus className="w-4 h-4 mr-2" />
                      Criar Registro Diário (Hoje)
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {rdo.dailyRecords.map((record) => {
                  const statusInfo = getDailyRecordStatus(record);
                  const styles = getStatusStyles(statusInfo.status);
                  
                  // Individual compliance checks
                  const hasCheckIn = !!record.checkIn;
                  const hasEpiPhotos = record.epiPhotos.length > 0;
                  const hasServicePhotos = record.servicePhotos.length > 0;
                  
                  return (
                    <Link
                      key={record.id}
                      to={`/rdos/${rdo.id}/records/${record.id}`}
                      className={cn(
                        "touch-card block border-l-4",
                        styles.borderColor
                      )}
                    >
                      {/* Header Row */}
                      <div className="flex items-start gap-3">
                        <div className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                          styles.bgColor, styles.textColor
                        )}>
                          {statusInfo.status === 'complete' && <CheckCircle className="w-5 h-5" />}
                          {statusInfo.status === 'incomplete' && <Clock className="w-5 h-5" />}
                          {statusInfo.status === 'blocked' && <Ban className="w-5 h-5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-foreground">
                              {format(new Date(record.date), "EEEE, dd 'de' MMMM", { locale: ptBR })}
                            </p>
                            <Badge 
                              variant="outline" 
                              className={cn(
                                "text-xs",
                                styles.textColor, styles.borderColor
                              )}
                            >
                              {styles.label}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {record.checkIn ? `Check-in: ${record.checkIn.time}` : 'Sem check-in'} 
                            {record.checkOut ? ` • Check-out: ${record.checkOut.time}` : ''}
                          </p>
                        </div>
                        <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0 mt-2" />
                      </div>
                      
                      {/* Compliance Indicators */}
                      <div className="mt-3 pt-3 border-t border-border/50">
                        <div className="flex items-center gap-4 flex-wrap">
                          {/* Check-in Indicator */}
                          <div className={cn(
                            "flex items-center gap-1.5 text-xs font-medium",
                            hasCheckIn ? "text-success" : "text-destructive"
                          )}>
                            {hasCheckIn ? (
                              <CheckCircle className="w-4 h-4" />
                            ) : (
                              <AlertTriangle className="w-4 h-4" />
                            )}
                            <span>Check-in</span>
                          </div>
                          
                          {/* EPI Photos Indicator */}
                          <div className={cn(
                            "flex items-center gap-1.5 text-xs font-medium",
                            hasEpiPhotos ? "text-success" : "text-destructive"
                          )}>
                            {hasEpiPhotos ? (
                              <CheckCircle className="w-4 h-4" />
                            ) : (
                              <AlertTriangle className="w-4 h-4" />
                            )}
                            <span>EPI ({record.epiPhotos.length})</span>
                          </div>
                          
                          {/* Service Photos Indicator */}
                          <div className={cn(
                            "flex items-center gap-1.5 text-xs font-medium",
                            hasServicePhotos ? "text-success" : "text-destructive"
                          )}>
                            {hasServicePhotos ? (
                              <CheckCircle className="w-4 h-4" />
                            ) : (
                              <AlertTriangle className="w-4 h-4" />
                            )}
                            <span>Serviço ({record.servicePhotos.length})</span>
                          </div>
                        </div>
                        
                        {/* Missing Items Warning */}
                        {statusInfo.status === 'blocked' && (
                          <div className="mt-2 p-2 rounded-md bg-destructive/10 text-destructive">
                            <div className="flex items-start gap-2 text-xs">
                              <Ban className="w-4 h-4 shrink-0 mt-0.5" />
                              <div>
                                <p className="font-semibold">Registro bloqueado</p>
                                <ul className="mt-1 space-y-0.5">
                                  {statusInfo.missingItems.map((item, idx) => (
                                    <li key={idx}>• {item}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Equipment */}
          {(rdo.equipmentInstalled.length > 0 || rdo.equipmentRemoved.length > 0) && (
            <div className="touch-card">
              <h4 className="section-title mb-3">Equipamentos</h4>
              {rdo.equipmentInstalled.length > 0 && (
                <div className="mb-3">
                  <p className="text-sm font-medium text-success mb-1">Instalados:</p>
                  <ul className="space-y-1">
                    {rdo.equipmentInstalled.map((eq, i) => (
                      <li key={i} className="text-sm text-foreground flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-success" />
                        {eq}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {rdo.equipmentRemoved.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-destructive mb-1">Removidos:</p>
                  <ul className="space-y-1">
                    {rdo.equipmentRemoved.map((eq, i) => (
                      <li key={i} className="text-sm text-foreground flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-destructive" />
                        {eq}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Validation Status */}
          {rdo.validationStatus && (
            <div className={cn(
              "touch-card border-l-4",
              rdo.validationStatus === 'approved' && "border-l-success bg-success/5",
              rdo.validationStatus === 'approved_with_remarks' && "border-l-warning bg-warning/5",
              rdo.validationStatus === 'rejected' && "border-l-destructive bg-destructive/5"
            )}>
              <h4 className="section-title mb-2">Validação Final</h4>
              <p className="font-semibold text-foreground mb-1">
                {rdo.validationStatus === 'approved' && 'Aprovada'}
                {rdo.validationStatus === 'approved_with_remarks' && 'Aprovada com Ressalvas'}
                {rdo.validationStatus === 'rejected' && 'Reprovada'}
              </p>
              {rdo.validationComment && (
                <p className="text-sm text-muted-foreground">{rdo.validationComment}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
