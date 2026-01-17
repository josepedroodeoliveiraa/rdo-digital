import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  MapPin, Calendar, FileText, Package, Camera, 
  ChevronRight, Plus, Clock, CheckCircle, AlertTriangle, Ban, Lock, FileCheck, Shield, Eye, User, Construction, X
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
  getStatusStyles 
} from '@/lib/dailyRecordStatus';
import { canCreateDailyLog, canValidateProject, canValidateScaffold, getWorkTypeLabel } from '@/lib/permissions';
import { ProjectValidationModal } from '@/components/rdo/ProjectValidationModal';
import { ScaffoldValidationModal } from '@/components/rdo/ScaffoldValidationModal';
import { RDOValidationStatus, ScaffoldValidationStatus, ScaffoldValidation } from '@/types';
import { getScaffoldStatusDisplay } from '@/lib/scaffoldValidation';
import { useDailyRecords } from '@/hooks/useDailyRecords';

export default function RDODetail() {
  const { id } = useParams();
  const [showValidationModal, setShowValidationModal] = useState(false);
  const [showScaffoldModal, setShowScaffoldModal] = useState(false);
  const [scaffoldValidation, setScaffoldValidation] = useState<typeof rdo.scaffoldValidation | undefined>(undefined);
  const [, forceUpdate] = useState({});
  
  // Use the daily records hook for automatic refresh (subscribes automatically via useEffect)
  const { records: dailyRecords, todayRecord, recordCount } = useDailyRecords(id || '');
  
  const rdo = mockRDOs.find(r => r.id === id);
  const alerts = mockAlerts.filter(a => a.rdoId === id && !a.acknowledged);

  // Initialize scaffold validation state from RDO
  useEffect(() => {
    if (rdo) {
      setScaffoldValidation(rdo.scaffoldValidation);
    }
  }, [rdo?.scaffoldValidation]);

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
  const validatePermission = canValidateProject(currentUser, rdo);
  
  // Use local state for scaffold status display
  const currentScaffoldValidation = scaffoldValidation || rdo.scaffoldValidation;
  const scaffoldStatus = currentScaffoldValidation 
    ? getScaffoldStatusDisplay({ ...rdo, scaffoldValidation: currentScaffoldValidation })
    : null;
  
  // Check if user can validate scaffold (supervisors/managers only)
  const scaffoldPermission = canValidateScaffold(currentUser, rdo);
  
  // Scaffold validation only applicable during execution
  const isExecutionPhase = rdo.status === 'execution';
  
  // Check if project is already validated (locked)
  const isProjectLocked = !!rdo.validationStatus;
  
  // Check if project can be validated (must be in finishing or execution/pending with records)
  const canBeValidated = validatePermission.allowed && 
    !isProjectLocked && 
    (rdo.status === 'finishing' || rdo.status === 'execution' || rdo.status === 'pending') &&
    rdo.dailyRecords.length > 0;

  const handleValidationSubmit = (status: RDOValidationStatus, comment: string) => {
    console.log('Validation submitted:', { status, comment });
    // In real app, this would update the RDO
    setShowValidationModal(false);
    // Show success feedback
  };

  const handleScaffoldValidationSubmit = (data: {
    status: ScaffoldValidationStatus;
    photo: string;
    checklist: { structureAssembled: boolean; guardrails: boolean; toeBoards: boolean; safeAccess: boolean; };
    rejectionReason?: string;
  }) => {
    console.log('Scaffold validation submitted:', data);
    
    // Get current date and time
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    
    // Create history entry
    const historyEntry = {
      status: data.status,
      responsibleId: currentUser.id,
      responsibleName: currentUser.name,
      date: dateStr,
      time: timeStr,
      photo: data.photo,
      checklist: data.checklist,
      rejectionReason: data.rejectionReason,
    };
    
    // Build new validation object
    const newValidation: ScaffoldValidation = {
      status: data.status,
      responsibleId: currentUser.id,
      responsibleName: currentUser.name,
      lastValidationDate: dateStr,
      lastValidationTime: timeStr,
      photo: data.photo,
      checklist: data.checklist,
      rejectionReason: data.rejectionReason,
      history: [...(scaffoldValidation?.history || []), historyEntry],
    };
    
    setScaffoldValidation(newValidation);
    
    // In real app, this would update the RDO in database
    // For now, also update the mock data for consistency
    rdo.scaffoldValidation = newValidation;
    
    console.log('✅ Scaffold validation updated:', newValidation);
    setShowScaffoldModal(false);
    forceUpdate({});
  };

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

          {/* Scaffold Validation Status Card - Show during execution phase */}
          {isExecutionPhase && (
            <div className={cn(
              "touch-card border-l-4",
              !scaffoldStatus && "border-l-muted-foreground bg-muted/30",
              scaffoldStatus?.color === 'pending' && "border-l-muted-foreground bg-muted/30",
              scaffoldStatus?.color === 'warning' && "border-l-warning bg-warning/5",
              scaffoldStatus?.color === 'success' && "border-l-success bg-success/5",
              scaffoldStatus?.color === 'error' && "border-l-destructive bg-destructive/5"
            )}>
              <div className="flex items-start gap-3">
                <div className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                  !scaffoldStatus && "bg-muted text-muted-foreground",
                  scaffoldStatus?.color === 'pending' && "bg-muted text-muted-foreground",
                  scaffoldStatus?.color === 'warning' && "bg-warning/10 text-warning",
                  scaffoldStatus?.color === 'success' && "bg-success/10 text-success",
                  scaffoldStatus?.color === 'error' && "bg-destructive/10 text-destructive"
                )}>
                  <Construction className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h4 className="font-semibold text-foreground">Validação de Andaime</h4>
                    {scaffoldStatus ? (
                      <Badge 
                        variant={scaffoldStatus.color === 'error' ? 'destructive' : scaffoldStatus.color === 'success' ? 'default' : 'secondary'}
                        className={cn(
                          "text-xs",
                          scaffoldStatus.color === 'warning' && "bg-warning/20 text-warning border-warning/30"
                        )}
                      >
                        {scaffoldStatus.icon === 'clock' && <Clock className="w-3 h-3 mr-1" />}
                        {scaffoldStatus.icon === 'check' && <CheckCircle className="w-3 h-3 mr-1" />}
                        {scaffoldStatus.icon === 'x' && <X className="w-3 h-3 mr-1" />}
                        {scaffoldStatus.label}
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs">
                        <Clock className="w-3 h-3 mr-1" />
                        Não Iniciada
                      </Badge>
                    )}
                  </div>
                  
                  {scaffoldStatus?.lastDate && (
                    <p className="text-sm text-muted-foreground">
                      Última validação: {format(new Date(scaffoldStatus.lastDate), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                    </p>
                  )}
                  
                  {scaffoldStatus?.responsibleName && (
                    <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                      <User className="w-3.5 h-3.5" />
                      Responsável: {scaffoldStatus.responsibleName}
                    </p>
                  )}
                  
                  {/* Warning for rejected or pending */}
                  {scaffoldStatus?.status === 'rejected' && (
                    <div className="mt-2 p-2 rounded bg-destructive/10 border border-destructive/20">
                      <p className="text-xs text-destructive font-medium flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Registros diários bloqueados até nova aprovação
                      </p>
                      {currentScaffoldValidation?.rejectionReason && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Motivo: {currentScaffoldValidation.rejectionReason}
                        </p>
                      )}
                    </div>
                  )}
                  
                  {(!scaffoldStatus || scaffoldStatus.status === 'pending') && (
                    <div className="mt-2 p-2 rounded bg-muted border border-border">
                      <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        Aguardando validação do Supervisor
                      </p>
                    </div>
                  )}
                  
                  {scaffoldStatus?.status === 'approved' && (
                    <div className="mt-2 p-2 rounded bg-success/10 border border-success/20">
                      <p className="text-xs text-success font-medium flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5" />
                        Trabalho em altura liberado
                      </p>
                    </div>
                  )}
                  
                  {/* Action Button - Supervisors/Managers can validate */}
                  {scaffoldPermission.allowed && !isProjectLocked && (
                    <div className="mt-3">
                      <Button
                        variant={scaffoldStatus?.status === 'approved' ? 'outline' : 'accent'}
                        size="sm"
                        className="w-full"
                        onClick={() => setShowScaffoldModal(true)}
                      >
                        <Construction className="w-4 h-4 mr-2" />
                        {!scaffoldStatus || scaffoldStatus.status === 'pending' 
                          ? 'Iniciar Validação de Andaime'
                          : scaffoldStatus.status === 'rejected'
                          ? 'Refazer Validação de Andaime'
                          : 'Atualizar Validação'}
                      </Button>
                    </div>
                  )}
                  
                  {/* View-only notice for non-authorized users */}
                  {!scaffoldPermission.allowed && (
                    <div className="mt-3 p-2 rounded bg-muted/50 border border-border">
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        {scaffoldPermission.reason}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="touch-card text-center">
              <FileText className="w-6 h-6 mx-auto mb-1 text-accent" />
              <p className="text-2xl font-bold text-foreground">{recordCount}</p>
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
                {dailyRecords.reduce((acc, dr) => acc + dr.servicePhotos.length + dr.epiPhotos.length, 0)}
              </p>
              <p className="text-xs text-muted-foreground">Fotos</p>
            </div>
          </div>

          {/* Daily Records Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <h4 className="section-title">Registros Diários</h4>
                {isProjectLocked && (
                  <Badge variant="outline" className="text-xs text-muted-foreground border-muted-foreground">
                    <Lock className="w-3 h-3 mr-1" />
                    Bloqueados
                  </Badge>
                )}
              </div>
              {!isProjectLocked && (rdo.status === 'execution' || rdo.status === 'pending') && (() => {
                if (todayRecord) {
                  // Today's record exists - open it instead
                  return (
                    <Link to={`/rdos/${rdo.id}/daily-record/${todayRecord.id}`}>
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

            {/* Locked Project Warning */}
            {isProjectLocked && (
              <div className="mb-3 p-3 rounded-lg bg-muted/50 border border-border">
                <div className="flex items-start gap-2 text-sm">
                  <Lock className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-foreground">Projeto validado</p>
                    <p className="text-muted-foreground text-xs mt-0.5">
                      Os registros diários estão bloqueados e não podem ser alterados.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Permission Warning for Supervisors on own_team projects */}
            {!isProjectLocked && !createPermission.allowed && currentUser.role === 'supervisor' && (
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

            {dailyRecords.length === 0 ? (
              <div className="touch-card text-center py-8">
                <Clock className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
                <p className="text-muted-foreground">Nenhum registro diário ainda</p>
                {!isProjectLocked && createPermission.allowed && (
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
                {dailyRecords.map((record) => {
                  const statusInfo = getDailyRecordStatus(record);
                  const styles = getStatusStyles(statusInfo.status);
                  
                  // Individual compliance checks
                  const hasCheckIn = !!record.checkIn;
                  const hasEpiPhotos = record.epiPhotos.length > 0;
                  const hasServicePhotos = record.servicePhotos.length > 0;
                  const hasServiceDescription = !!record.servicesDescription && record.servicesDescription.trim().length > 0;
                  
                  return (
                    <Link
                      key={record.id}
                      to={`/rdos/${rdo.id}/daily-record/${record.id}`}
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
                          {statusInfo.status === 'warning' && <AlertTriangle className="w-5 h-5" />}
                          {statusInfo.status === 'incomplete' && <Clock className="w-5 h-5" />}
                          {statusInfo.status === 'blocked' && <Ban className="w-5 h-5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-foreground">
                              {format(new Date(record.date), "EEEE, dd 'de' MMMM", { locale: ptBR })}
                            </p>
                            {/* Completed section indicators - positive only, green badges */}
                            {hasEpiPhotos && (
                              <Badge variant="outline" className="text-xs text-success border-success/50 bg-success/5">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                EPI
                              </Badge>
                            )}
                            {hasServicePhotos && (
                              <Badge variant="outline" className="text-xs text-success border-success/50 bg-success/5">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Fotos
                              </Badge>
                            )}
                            {hasServiceDescription && (
                              <Badge variant="outline" className="text-xs text-success border-success/50 bg-success/5">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Descrição
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {record.checkIn 
                              ? `Check-in: ${record.checkIn.time}${record.checkOut ? ` • Check-out: ${record.checkOut.time}` : ''}`
                              : ''
                            }
                            {!record.checkIn && record.checkOut && `Check-out: ${record.checkOut.time}`}
                          </p>
                          {/* Single warning message for missing check-in, below the date */}
                          {!hasCheckIn && (
                            <p className="text-xs text-warning mt-1">
                              Registro diário criado sem check-in
                            </p>
                          )}
                        </div>
                        <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0 mt-2" />
                      </div>
                      
                      {/* Content Summary - All sections visible */}
                      <div className="mt-3 pt-3 border-t border-border/50">
                        <div className="grid grid-cols-2 gap-2">
                          {/* EPI Photos */}
                          <div className={cn(
                            "flex items-center gap-2 p-2 rounded-lg text-xs",
                            hasEpiPhotos ? "bg-success/5 text-success" : "bg-destructive/5 text-destructive"
                          )}>
                            {hasEpiPhotos ? (
                              <CheckCircle className="w-4 h-4 shrink-0" />
                            ) : (
                              <AlertTriangle className="w-4 h-4 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="font-medium">Fotos EPI</p>
                              <p className="text-[10px] opacity-80">
                                {hasEpiPhotos ? `${record.epiPhotos.length} foto(s)` : 'Pendente'}
                              </p>
                            </div>
                          </div>
                          
                          {/* Service Photos */}
                          <div className={cn(
                            "flex items-center gap-2 p-2 rounded-lg text-xs",
                            hasServicePhotos ? "bg-success/5 text-success" : "bg-destructive/5 text-destructive"
                          )}>
                            {hasServicePhotos ? (
                              <CheckCircle className="w-4 h-4 shrink-0" />
                            ) : (
                              <AlertTriangle className="w-4 h-4 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="font-medium">Fotos Serviço</p>
                              <p className="text-[10px] opacity-80">
                                {hasServicePhotos ? `${record.servicePhotos.length} foto(s)` : 'Pendente'}
                              </p>
                            </div>
                          </div>
                          
                          {/* Service Description */}
                          <div className={cn(
                            "flex items-center gap-2 p-2 rounded-lg text-xs col-span-2",
                            hasServiceDescription ? "bg-success/5 text-success" : "bg-muted/50 text-muted-foreground"
                          )}>
                            {hasServiceDescription ? (
                              <CheckCircle className="w-4 h-4 shrink-0" />
                            ) : (
                              <Clock className="w-4 h-4 shrink-0" />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="font-medium">Descrição do Serviço</p>
                              {hasServiceDescription ? (
                                <p className="text-[10px] opacity-80 truncate">
                                  {record.servicesDescription.substring(0, 60)}{record.servicesDescription.length > 60 ? '...' : ''}
                                </p>
                              ) : (
                                <p className="text-[10px] opacity-80">Não preenchida</p>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        {/* Critical Items Warning - Red */}
                        {statusInfo.status === 'blocked' && statusInfo.criticalItems.length > 0 && (
                          <div className="mt-2 p-2 rounded-md bg-destructive/10 text-destructive">
                            <div className="flex items-start gap-2 text-xs">
                              <Ban className="w-4 h-4 shrink-0 mt-0.5" />
                              <div>
                                <p className="font-semibold">Itens críticos pendentes</p>
                                <ul className="mt-1 space-y-0.5">
                                  {statusInfo.criticalItems.map((item, idx) => (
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

          {/* Site Visits Section */}
          {(rdo.siteVisits.length > 0 || (currentUser.role === 'supervisor' || currentUser.role === 'manager')) && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Eye className="w-5 h-5 text-info" />
                  <h4 className="section-title">Visitas de Supervisão</h4>
                </div>
                {!isProjectLocked && (currentUser.role === 'supervisor' || currentUser.role === 'manager') && (
                  <Link to={`/site-visit?rdoId=${rdo.id}`}>
                    <Button variant="outline" size="sm">
                      <Plus className="w-4 h-4 mr-1" />
                      Nova Visita
                    </Button>
                  </Link>
                )}
              </div>

              {rdo.siteVisits.length === 0 ? (
                <div className="touch-card text-center py-6 border-dashed border-info/30">
                  <Eye className="w-10 h-10 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Nenhuma visita de supervisão registrada</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {rdo.siteVisits.map((visit) => (
                    <div
                      key={visit.id}
                      className="touch-card border-l-4 border-l-info"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-info/10 flex items-center justify-center shrink-0">
                          <User className="w-5 h-5 text-info" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-foreground">
                              {visit.supervisorName}
                            </p>
                            <Badge variant="outline" className="text-xs text-info border-info">
                              {visit.purpose === 'routine' && 'Rotina'}
                              {visit.purpose === 'inspection' && 'Inspeção'}
                              {visit.purpose === 'issue_resolution' && 'Problema'}
                              {visit.purpose === 'client_meeting' && 'Cliente'}
                              {visit.purpose === 'other' && 'Outro'}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {format(new Date(visit.date), "dd/MM/yyyy", { locale: ptBR })} às {visit.checkIn.time}
                            {visit.checkOut && ` - ${visit.checkOut.time}`}
                          </p>
                          <p className="text-sm text-foreground mt-2 line-clamp-2">
                            {visit.observations}
                          </p>
                          {visit.issues.length > 0 && (
                            <div className="flex items-center gap-1 mt-2 text-xs text-warning">
                              <AlertTriangle className="w-3 h-3" />
                              <span>{visit.issues.length} problema(s) identificado(s)</span>
                            </div>
                          )}
                        </div>
                        {visit.isFinalized && (
                          <CheckCircle className="w-5 h-5 text-success shrink-0" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Validation Status */}
          {rdo.validationStatus ? (
            <div className={cn(
              "touch-card border-l-4",
              rdo.validationStatus === 'approved' && "border-l-success bg-success/5",
              rdo.validationStatus === 'approved_with_remarks' && "border-l-warning bg-warning/5",
              rdo.validationStatus === 'rejected' && "border-l-destructive bg-destructive/5"
            )}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    {rdo.validationStatus === 'approved' && <CheckCircle className="w-5 h-5 text-success" />}
                    {rdo.validationStatus === 'approved_with_remarks' && <AlertTriangle className="w-5 h-5 text-warning" />}
                    {rdo.validationStatus === 'rejected' && <Ban className="w-5 h-5 text-destructive" />}
                    <h4 className="section-title">Validação Final</h4>
                  </div>
                  <p className="font-semibold text-foreground mb-1">
                    {rdo.validationStatus === 'approved' && 'Aprovada'}
                    {rdo.validationStatus === 'approved_with_remarks' && 'Aprovada com Ressalvas'}
                    {rdo.validationStatus === 'rejected' && 'Reprovada'}
                  </p>
                  {rdo.validationComment && (
                    <p className="text-sm text-muted-foreground">{rdo.validationComment}</p>
                  )}
                  {rdo.validatedAt && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Validado em {format(new Date(rdo.validatedAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                    </p>
                  )}
                </div>
                <Badge variant="outline" className="shrink-0 text-muted-foreground border-muted-foreground">
                  <Lock className="w-3 h-3 mr-1" />
                  Bloqueado
                </Badge>
              </div>
            </div>
          ) : canBeValidated ? (
            <div className="touch-card border-2 border-dashed border-accent">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                  <FileCheck className="w-5 h-5 text-accent" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-foreground mb-1">Finalizar Projeto</h4>
                  <p className="text-sm text-muted-foreground mb-3">
                    Revise os registros diários e valide o projeto para concluir a obra.
                  </p>
                  <Button 
                    variant="accent" 
                    className="w-full sm:w-auto"
                    onClick={() => setShowValidationModal(true)}
                  >
                    <FileCheck className="w-4 h-4 mr-2" />
                    Validar e Finalizar
                  </Button>
                </div>
              </div>
            </div>
          ) : validatePermission.allowed && !isProjectLocked && rdo.dailyRecords.length === 0 ? (
            <div className="touch-card bg-muted/30">
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-foreground">Validação indisponível</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    É necessário ter pelo menos um registro diário para validar o projeto.
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
      
      {/* Validation Modal */}
      <ProjectValidationModal
        isOpen={showValidationModal}
        onClose={() => setShowValidationModal(false)}
        onSubmit={handleValidationSubmit}
        projectName={rdo.client}
        dailyRecordsCount={rdo.dailyRecords.length}
      />
      
      {/* Scaffold Validation Modal */}
      <ScaffoldValidationModal
        isOpen={showScaffoldModal}
        onClose={() => setShowScaffoldModal(false)}
        onSubmit={handleScaffoldValidationSubmit}
        currentStatus={currentScaffoldValidation?.status}
        supervisorName={currentUser.name}
      />
    </AppLayout>
  );
}
