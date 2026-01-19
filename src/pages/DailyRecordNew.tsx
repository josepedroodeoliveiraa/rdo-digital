import { useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, AlertTriangle, Lock, Users, HardHat, FileText, PenLine, 
  Camera, CheckCircle, XCircle, ImagePlus, Trash2,
  ChevronRight, Construction, Clock, Calendar
} from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { mockRDOs } from '@/data/mockData';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { canCreateDailyLog, getWorkTypeLabel, getRoleLabel } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { useDailyRecords, createDailyRecord } from '@/hooks/useDailyRecords';
import { getScaffoldStatusDisplay } from '@/lib/scaffoldValidation';
import { useAuth } from '@/contexts/AuthContext';

type DailyLogStep = 'overview' | 'ppe' | 'services' | 'signature';

export default function DailyRecordNew() {
  const { user } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const rdo = mockRDOs.find(r => r.id === id);
  
  // Create a user object compatible with permissions
  const currentUser = user || { id: '', name: '', email: '', role: 'third_party' as const };
  
  // Use the daily records hook for automatic refresh
  const { addRecord, getRecordByDate } = useDailyRecords(id || '');
  
  // Form state
  const [step, setStep] = useState<DailyLogStep>('overview');
  const [workAtHeight, setWorkAtHeight] = useState<boolean | null>(null);
  
  // Date selection state - default to today
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  // PPE State
  const [ppePhoto, setPpePhoto] = useState<string | null>(null);
  const [showPpeCamera, setShowPpeCamera] = useState(false);
  const ppeVideoRef = useRef<HTMLVideoElement>(null);
  const ppeStreamRef = useRef<MediaStream | null>(null);

  // Services State
  const [servicePhotos, setServicePhotos] = useState<string[]>([]);
  const [serviceDescription, setServiceDescription] = useState('');
  const [showServiceCamera, setShowServiceCamera] = useState(false);
  const serviceVideoRef = useRef<HTMLVideoElement>(null);
  const serviceStreamRef = useRef<MediaStream | null>(null);

  // Signature State
  const [responsibleName, setResponsibleName] = useState('');
  const [signatureConfirmed, setSignatureConfirmed] = useState(false);
  
  // Get selected date as YYYY-MM-DD string
  const getSelectedDateStr = () => {
    const d = selectedDate;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  
  // Check if record already exists for selected date
  const existingRecordForDate = rdo ? getRecordByDate(getSelectedDateStr()) : null;
  const hasExistingRecord = !!existingRecordForDate;

  // If no project context, show warning
  if (!rdo) {
    return (
      <AppLayout title="Registro Diário">
        <div className="animate-fade-in px-4 py-8">
          <div className="touch-card text-center py-8 border-warning border-2">
            <AlertTriangle className="w-16 h-16 mx-auto mb-4 text-warning" />
            <h2 className="text-xl font-bold text-foreground mb-2">
              Projeto não encontrado
            </h2>
            <p className="text-muted-foreground mb-6">
              Registros diários devem ser criados dentro de um projeto (RDO).
            </p>
            <div className="space-y-3">
              <Link to="/rdos?status=execution,pending" className="block">
                <Button variant="accent" className="w-full">
                  Selecionar Obra Ativa
                </Button>
              </Link>
              <Link to="/rdos" className="block">
                <Button variant="outline" className="w-full">
                  Ver Todas as Obras
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  // Check permissions
  const permission = canCreateDailyLog(currentUser, rdo);

  // If user doesn't have permission, show restriction message
  if (!permission.allowed) {
    return (
      <AppLayout title="Registro Diário">
        <div className="animate-fade-in px-4 py-8">
          <div className="touch-card text-center py-8 border-muted border-2">
            <Lock className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-bold text-foreground mb-2">
              Acesso Restrito
            </h2>
            <p className="text-muted-foreground mb-2">
              <strong>{rdo.client}</strong>
            </p>
            <div className="flex items-center justify-center gap-2 mb-4">
              <span className="px-2 py-1 rounded-full bg-accent/10 text-accent text-xs font-medium">
                {getWorkTypeLabel(rdo.workType)}
              </span>
              <span className="px-2 py-1 rounded-full bg-muted text-muted-foreground text-xs font-medium">
                {getRoleLabel(currentUser.role)}
              </span>
            </div>
            <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
              {permission.reason}
            </p>
            
            {currentUser.role === 'supervisor' && rdo.workType === 'own_team' && (
              <div className="bg-muted/50 rounded-lg p-4 mb-6 text-left">
                <div className="flex items-start gap-2">
                  <Users className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-foreground text-sm">Responsabilidade do Líder</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Para obras com equipe própria, os registros diários são responsabilidade do Líder de Equipe designado.
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            <Link to={`/rdos/${rdo.id}`}>
              <Button variant="outline" className="w-full">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar ao RDO
              </Button>
            </Link>
          </div>
        </div>
      </AppLayout>
    );
  }

  const today = format(new Date(), "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR });

  // Scaffold validation blocking logic (project-level)
  const isExecutionPhase = rdo.status === 'execution';
  const scaffoldStatus = getScaffoldStatusDisplay(rdo);
  
  // Check if scaffold validation blocks work at height
  const isScaffoldBlocking = (): boolean => {
    if (!isExecutionPhase) return false;
    if (workAtHeight !== true) return false;
    
    // Block if scaffold validation is pending or rejected at project level
    const scaffoldValidation = rdo.scaffoldValidation;
    if (!scaffoldValidation) return true; // No validation = pending
    if (scaffoldValidation.status === 'pending') return true;
    if (scaffoldValidation.status === 'rejected') return true;
    
    return false;
  };

  // Get blocking reason for display
  const getScaffoldBlockingReason = (): string => {
    if (!isExecutionPhase || workAtHeight !== true) return '';
    
    const scaffoldValidation = rdo.scaffoldValidation;
    if (!scaffoldValidation || scaffoldValidation.status === 'pending') {
      return 'A validação de andaime do projeto está PENDENTE. Um Supervisor deve aprovar a validação no nível do projeto antes de registrar trabalho em altura.';
    }
    if (scaffoldValidation.status === 'rejected') {
      return `A validação de andaime do projeto foi REJEITADA. Motivo: ${scaffoldValidation.rejectionReason || 'Não especificado'}. Corrija os problemas de segurança antes de continuar.`;
    }
    return '';
  };

  // Camera handlers for PPE
  const startPpeCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      ppeStreamRef.current = stream;
      if (ppeVideoRef.current) {
        ppeVideoRef.current.srcObject = stream;
      }
      setShowPpeCamera(true);
    } catch (error) {
      console.error('Error accessing camera:', error);
    }
  };

  const stopPpeCamera = () => {
    if (ppeStreamRef.current) {
      ppeStreamRef.current.getTracks().forEach(track => track.stop());
      ppeStreamRef.current = null;
    }
    setShowPpeCamera(false);
  };

  const capturePpePhoto = () => {
    if (ppeVideoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = ppeVideoRef.current.videoWidth;
      canvas.height = ppeVideoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(ppeVideoRef.current, 0, 0);
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(0, canvas.height - 40, canvas.width, 40);
        ctx.fillStyle = 'white';
        ctx.font = '14px sans-serif';
        ctx.fillText(`EPI - ${new Date().toLocaleString('pt-BR')}`, 10, canvas.height - 15);
        const photoData = canvas.toDataURL('image/jpeg', 0.8);
        setPpePhoto(photoData);
        stopPpeCamera();
      }
    }
  };

  // Camera handlers for Service
  const startServiceCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      serviceStreamRef.current = stream;
      if (serviceVideoRef.current) {
        serviceVideoRef.current.srcObject = stream;
      }
      setShowServiceCamera(true);
    } catch (error) {
      console.error('Error accessing camera:', error);
    }
  };

  const stopServiceCamera = () => {
    if (serviceStreamRef.current) {
      serviceStreamRef.current.getTracks().forEach(track => track.stop());
      serviceStreamRef.current = null;
    }
    setShowServiceCamera(false);
  };

  const captureServicePhoto = () => {
    if (serviceVideoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = serviceVideoRef.current.videoWidth;
      canvas.height = serviceVideoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(serviceVideoRef.current, 0, 0);
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(0, canvas.height - 40, canvas.width, 40);
        ctx.fillStyle = 'white';
        ctx.font = '14px sans-serif';
        ctx.fillText(`Serviço - ${new Date().toLocaleString('pt-BR')}`, 10, canvas.height - 15);
        const photoData = canvas.toDataURL('image/jpeg', 0.8);
        setServicePhotos(prev => [...prev, photoData]);
        stopServiceCamera();
      }
    }
  };

  // Check if form can be finalized
  const canFinalize = () => {
    // Block if record already exists for selected date
    if (hasExistingRecord) return false;
    
    // Block if scaffold validation is required but not approved
    if (isScaffoldBlocking()) return false;
    
    const ppeOk = !!ppePhoto;
    const servicesOk = servicePhotos.length > 0 && serviceDescription.trim().length > 0;
    const signatureOk = responsibleName.trim() && signatureConfirmed;
    return ppeOk && servicesOk && signatureOk;
  };
  
  // Check if can proceed from overview step
  const canProceedFromOverview = () => {
    // Block if record already exists for selected date
    if (hasExistingRecord) return false;
    
    // During execution, must answer work at height question
    if (isExecutionPhase && workAtHeight === null) return false;
    
    // Block if scaffold validation is required but not approved
    if (isScaffoldBlocking()) return false;
    
    return true;
  };

  const handleSubmit = () => {
    // Ensure project linking - Daily Log must always be linked to a Project (RDO)
    if (!rdo || !rdo.id) {
      console.error('Cannot create Daily Log: No Project (RDO) reference');
      return;
    }
    
    // Block if record already exists for selected date
    if (hasExistingRecord) {
      console.error('Cannot create Daily Log: Record already exists for this date');
      return;
    }

    // CRITICAL: Use selected date, never null or empty
    const dailyLogDate = getSelectedDateStr();
    
    // Validate date is not null or empty
    if (!dailyLogDate) {
      console.error('Cannot create Daily Log: Date assignment failed');
      return;
    }

    const currentDate = new Date();

    // Create the daily record using the helper function with SELECTED date
    const newRecord = createDailyRecord(rdo.id, {
      date: dailyLogDate, // Use selected date, not current date
      servicesDescription: serviceDescription,
      epiPhotos: ppePhoto ? [{
        id: `epi-${Date.now()}`,
        url: ppePhoto,
        type: 'epi',
        takenAt: currentDate.toISOString(),
      }] : [],
      servicePhotos: servicePhotos.map((photo, index) => ({
        id: `sp-${Date.now()}-${index}`,
        url: photo,
        type: 'during' as const,
        takenAt: currentDate.toISOString(),
      })),
      signature: responsibleName,
      signedAt: currentDate.toISOString(),
    });

    // Add to the store - this triggers automatic refresh in RDODetail
    addRecord(newRecord);

    console.log('✅ Daily Log created as ACTIVE (immediately visible):', newRecord);
    console.log(`📎 Linked to Project: ${rdo.id} (${rdo.client})`);
    console.log(`📅 Date: ${dailyLogDate} (user selected date)`);
    console.log('📋 Status: active | Finalized: true');
    console.log('🔄 Daily Log list will auto-refresh - no manual reload needed');
    
    navigate(`/rdos/${rdo.id}`);
  };

  // Step indicator - simplified without scaffold
  const steps = [
    { key: 'overview', label: 'Início' },
    { key: 'ppe', label: 'EPI' },
    { key: 'services', label: 'Serviços' },
    { key: 'signature', label: 'Assinatura' },
  ];

  return (
    <AppLayout title="Novo Registro Diário">
      <div className="animate-fade-in min-h-[calc(100vh-180px)] flex flex-col">
        {/* Project Context Header */}
        <div className="px-4 py-3 bg-accent/10 border-b border-accent/20">
          <p className="text-xs text-accent font-semibold uppercase">Obra</p>
          <p className="font-bold text-foreground">{rdo.client}</p>
          <p className="text-sm text-muted-foreground">
            {rdo.location.city}/{rdo.location.state} • {today}
          </p>
        </div>

        {/* Step Indicator */}
        {step !== 'overview' && (
          <div className="px-4 py-2 bg-muted/30 border-b flex items-center gap-2 overflow-x-auto">
            {steps.map((s, i) => (
              <div key={s.key} className="flex items-center gap-1 shrink-0">
                <span className={cn(
                  "text-xs px-2 py-1 rounded-full",
                  step === s.key ? "bg-accent text-accent-foreground font-medium" : "bg-muted text-muted-foreground"
                )}>
                  {s.label}
                </span>
                {i < steps.length - 1 && <ChevronRight className="w-3 h-3 text-muted-foreground" />}
              </div>
            ))}
          </div>
        )}

        {/* Step: Overview */}
        {step === 'overview' && (
          <div className="flex-1 px-4 py-6 flex flex-col">
            <div className="text-center mb-6">
              <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-4">
                <FileText className="w-8 h-8 text-accent" />
              </div>
              <h2 className="text-xl font-bold text-foreground mb-2">Registro Diário</h2>
              <p className="text-muted-foreground text-sm">
                Documentação de execução, segurança e serviços
              </p>
            </div>

            {/* Date Selection - Required before proceeding */}
            <div className="touch-card border-accent border-2 mb-4">
              <div className="flex items-center gap-2 mb-3">
                <Calendar className="w-5 h-5 text-accent" />
                <span className="font-semibold">Data do Registro</span>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Selecione a data para este registro diário
              </p>
              
              <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !selectedDate && "text-muted-foreground"
                    )}
                  >
                    <Calendar className="mr-2 h-4 w-4" />
                    {format(selectedDate, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 z-50 bg-background" align="start">
                  <CalendarComponent
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => {
                      if (date) {
                        setSelectedDate(date);
                        setDatePickerOpen(false);
                      }
                    }}
                    disabled={(date) => date > new Date()}
                    initialFocus
                    locale={ptBR}
                  />
                </PopoverContent>
              </Popover>
              
              {/* Warning if record already exists for selected date */}
              {hasExistingRecord && (
                <div className="mt-3 p-3 rounded-lg bg-destructive/10 border border-destructive/30">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-destructive">Já existe um registro para esta data</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Selecione outra data ou{' '}
                        <Link 
                          to={`/rdos/${rdo.id}/daily-record/${existingRecordForDate?.id}`}
                          className="text-accent underline"
                        >
                          abra o registro existente
                        </Link>
                        .
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Work at Height Question - Only during Execution phase */}
            {isExecutionPhase && (
              <div className="touch-card border-info border-2 mb-4">
                <div className="flex items-center gap-2 mb-3">
                  <Construction className="w-5 h-5 text-info" />
                  <span className="font-semibold">Trabalho em Altura</span>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  Há trabalho em altura envolvido hoje? (andaimes, escadas, plataformas)
                </p>
                <div className="flex gap-3">
                  <Button
                    variant={workAtHeight === true ? "default" : "outline"}
                    className={cn("flex-1", workAtHeight === true && "bg-info hover:bg-info/90")}
                    onClick={() => setWorkAtHeight(true)}
                  >
                    Sim
                  </Button>
                  <Button
                    variant={workAtHeight === false ? "default" : "outline"}
                    className="flex-1"
                    onClick={() => setWorkAtHeight(false)}
                  >
                    Não
                  </Button>
                </div>
              </div>
            )}

            {/* Scaffold Blocking Warning */}
            {isExecutionPhase && workAtHeight === true && isScaffoldBlocking() && (
              <div className="touch-card border-destructive border-2 mb-4 bg-destructive/5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-destructive/20 flex items-center justify-center shrink-0">
                    <Lock className="w-5 h-5 text-destructive" />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-destructive text-lg mb-1">
                      🚫 REGISTRO BLOQUEADO
                    </p>
                    <p className="text-sm text-muted-foreground mb-3">
                      {getScaffoldBlockingReason()}
                    </p>
                    <div className="p-2 rounded bg-destructive/10 border border-destructive/20">
                      <p className="text-xs text-destructive font-medium flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        Trabalho em altura não pode ser registrado sem validação de andaime aprovada.
                      </p>
                    </div>
                    {scaffoldStatus && (
                      <div className="mt-3 p-2 rounded bg-muted/50 border border-muted">
                        <p className="text-xs text-muted-foreground">
                          <Clock className="w-3 h-3 inline mr-1" />
                          Status atual do andaime: <strong className={cn(
                            scaffoldStatus.status === 'pending' && "text-warning",
                            scaffoldStatus.status === 'rejected' && "text-destructive",
                            scaffoldStatus.status === 'approved' && "text-success"
                          )}>{scaffoldStatus.label}</strong>
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Structure Preview */}
            <div className="touch-card bg-muted/30 mb-4">
              <h4 className="font-semibold text-foreground mb-3 text-sm">Etapas do Registro:</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <HardHat className="w-4 h-4 text-warning" />
                  <span>Evidência de EPI</span>
                  <span className="text-xs bg-warning/20 text-warning px-2 py-0.5 rounded">Obrigatório</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Camera className="w-4 h-4 text-accent" />
                  <span>Fotos e Descrição dos Serviços</span>
                  <span className="text-xs bg-accent/20 text-accent px-2 py-0.5 rounded">Obrigatório</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <PenLine className="w-4 h-4 text-primary" />
                  <span>Assinatura Digital</span>
                  <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded">Obrigatório</span>
                </div>
              </div>
            </div>

            <div className="mt-auto space-y-3">
              {isScaffoldBlocking() ? (
                <>
                  <Button 
                    variant="destructive" 
                    className="w-full opacity-60 cursor-not-allowed" 
                    size="lg"
                    disabled
                  >
                    <Lock className="w-5 h-5 mr-2" />
                    Bloqueado - Validação de Andaime Necessária
                  </Button>
                  <Link to={`/rdos/${rdo.id}`} className="block">
                    <Button variant="outline" className="w-full">
                      <Construction className="w-4 h-4 mr-2" />
                      Ir para Validação do Projeto
                    </Button>
                  </Link>
                </>
              ) : hasExistingRecord ? (
                <>
                  <Button 
                    variant="destructive" 
                    className="w-full opacity-60 cursor-not-allowed" 
                    size="lg"
                    disabled
                  >
                    <AlertTriangle className="w-5 h-5 mr-2" />
                    Já Existe Registro para Esta Data
                  </Button>
                  <Link to={`/rdos/${rdo.id}/daily-record/${existingRecordForDate?.id}`} className="block">
                    <Button variant="outline" className="w-full">
                      <FileText className="w-4 h-4 mr-2" />
                      Abrir Registro Existente
                    </Button>
                  </Link>
                </>
              ) : (
                <>
                  <Button 
                    variant="accent" 
                    className="w-full" 
                    size="lg"
                    disabled={!canProceedFromOverview()}
                    onClick={() => setStep('ppe')}
                  >
                    Iniciar Registro
                    <ChevronRight className="w-5 h-5 ml-2" />
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => navigate(`/rdos/${rdo.id}`)}
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Voltar ao RDO
                  </Button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Step: PPE */}
        {step === 'ppe' && (
          <div className="flex-1 px-4 py-6 flex flex-col">
            <div className="flex items-center gap-2 mb-4">
              <HardHat className="w-6 h-6 text-warning" />
              <h2 className="text-lg font-bold text-foreground">Evidência de EPI</h2>
            </div>

            <div className="space-y-4 flex-1 overflow-y-auto">
              <div className={cn(
                "touch-card border-l-4",
                ppePhoto ? "border-l-success" : "border-l-destructive"
              )}>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-semibold">Foto da Equipe com EPI *</span>
                  <span className={cn(
                    "text-xs font-bold px-2 py-1 rounded",
                    ppePhoto ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"
                  )}>
                    {ppePhoto ? "FOTO ✓" : "OBRIGATÓRIA"}
                  </span>
                </div>

                {showPpeCamera ? (
                  <div className="relative rounded-lg overflow-hidden bg-black">
                    <video 
                      ref={ppeVideoRef}
                      autoPlay 
                      playsInline 
                      muted
                      className="w-full aspect-video object-cover"
                    />
                    <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-4">
                      <Button 
                        variant="ghost" 
                        size="icon"
                        className="bg-black/50 text-white"
                        onClick={stopPpeCamera}
                      >
                        <XCircle className="w-6 h-6" />
                      </Button>
                      <Button 
                        variant="accent"
                        onClick={capturePpePhoto}
                        className="px-6"
                      >
                        <Camera className="w-5 h-5 mr-2" />
                        Capturar
                      </Button>
                    </div>
                  </div>
                ) : ppePhoto ? (
                  <div className="relative">
                    <img 
                      src={ppePhoto} 
                      alt="Foto EPI" 
                      className="w-full aspect-video object-cover rounded-lg"
                    />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute top-2 right-2"
                      onClick={() => setPpePhoto(null)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={startPpeCamera}
                  >
                    <ImagePlus className="w-5 h-5 mr-2" />
                    Tirar foto da equipe com EPI
                  </Button>
                )}

                {!ppePhoto && (
                  <div className="mt-3 p-2 rounded bg-destructive/10 border border-destructive/20">
                    <p className="text-xs text-destructive font-medium">
                      ⚠️ Foto de EPI é obrigatória todos os dias
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <Button 
                variant="accent" 
                className="w-full" 
                size="lg"
                disabled={!ppePhoto}
                onClick={() => setStep('services')}
              >
                Próximo: Serviços
                <ChevronRight className="w-5 h-5 ml-2" />
              </Button>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => setStep('overview')}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar
              </Button>
            </div>
          </div>
        )}

        {/* Step: Services */}
        {step === 'services' && (
          <div className="flex-1 px-4 py-6 flex flex-col">
            <div className="flex items-center gap-2 mb-4">
              <Camera className="w-6 h-6 text-accent" />
              <h2 className="text-lg font-bold text-foreground">Serviços Executados</h2>
            </div>

            <div className="space-y-4 flex-1 overflow-y-auto">
              {/* Service Photos */}
              <div className="touch-card">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-semibold">Fotos do Serviço *</span>
                  <span className="text-xs text-muted-foreground">{servicePhotos.length} foto(s)</span>
                </div>

                {showServiceCamera ? (
                  <div className="relative rounded-lg overflow-hidden bg-black">
                    <video 
                      ref={serviceVideoRef}
                      autoPlay 
                      playsInline 
                      muted
                      className="w-full aspect-video object-cover"
                    />
                    <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-4">
                      <Button 
                        variant="ghost" 
                        size="icon"
                        className="bg-black/50 text-white"
                        onClick={stopServiceCamera}
                      >
                        <XCircle className="w-6 h-6" />
                      </Button>
                      <Button 
                        variant="accent"
                        onClick={captureServicePhoto}
                        className="px-6"
                      >
                        <Camera className="w-5 h-5 mr-2" />
                        Capturar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    {servicePhotos.length > 0 && (
                      <div className="grid grid-cols-2 gap-2 mb-3">
                        {servicePhotos.map((photo, index) => (
                          <div key={index} className="relative">
                            <img 
                              src={photo} 
                              alt={`Serviço ${index + 1}`} 
                              className="w-full aspect-video object-cover rounded-lg"
                            />
                            <Button
                              variant="destructive"
                              size="icon"
                              className="absolute top-1 right-1 w-6 h-6"
                              onClick={() => setServicePhotos(prev => prev.filter((_, i) => i !== index))}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                    <Button 
                      variant="outline" 
                      className="w-full"
                      onClick={startServiceCamera}
                    >
                      <ImagePlus className="w-5 h-5 mr-2" />
                      {servicePhotos.length > 0 ? 'Adicionar mais fotos' : 'Tirar foto do serviço'}
                    </Button>
                  </>
                )}
              </div>

              {/* Service Description */}
              <div className="space-y-2">
                <Label>Descrição dos Serviços Executados *</Label>
                <Textarea
                  placeholder="Descreva detalhadamente os serviços realizados hoje..."
                  value={serviceDescription}
                  onChange={(e) => setServiceDescription(e.target.value)}
                  className="min-h-[120px]"
                />
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <Button 
                variant="accent" 
                className="w-full" 
                size="lg"
                disabled={servicePhotos.length === 0 || !serviceDescription.trim()}
                onClick={() => setStep('signature')}
              >
                Próximo: Assinatura
                <ChevronRight className="w-5 h-5 ml-2" />
              </Button>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => setStep('ppe')}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar
              </Button>
            </div>
          </div>
        )}

        {/* Step: Signature */}
        {step === 'signature' && (
          <div className="flex-1 px-4 py-6 flex flex-col">
            <div className="flex items-center gap-2 mb-4">
              <PenLine className="w-6 h-6 text-primary" />
              <h2 className="text-lg font-bold text-foreground">Assinatura Digital</h2>
            </div>

            <div className="space-y-4 flex-1 overflow-y-auto">
              {/* Scaffold Blocking Warning in Signature Step */}
              {isScaffoldBlocking() && (
                <div className="p-4 rounded-lg bg-destructive border-2 border-destructive">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-destructive-foreground/20 flex items-center justify-center shrink-0">
                      <Lock className="w-6 h-6 text-destructive-foreground" />
                    </div>
                    <div>
                      <p className="font-bold text-destructive-foreground text-lg">
                        🚫 REGISTRO DIÁRIO BLOQUEADO
                      </p>
                      <p className="text-destructive-foreground/90 text-sm mt-1">
                        {getScaffoldBlockingReason()}
                      </p>
                      <div className="mt-3 p-2 rounded bg-destructive-foreground/10">
                        <p className="text-destructive-foreground text-xs font-medium">
                          ⚠️ Trabalho em altura não pode prosseguir sem validação de andaime aprovada no projeto.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Summary */}
              <div className="touch-card bg-muted/30">
                <h4 className="font-semibold mb-3 text-sm">Resumo do Registro</h4>
                <div className="space-y-2 text-sm">
                  {isExecutionPhase && workAtHeight !== null && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Trabalho em Altura</span>
                      <span className={cn(
                        "font-medium",
                        workAtHeight ? (isScaffoldBlocking() ? "text-destructive" : "text-success") : "text-muted-foreground"
                      )}>
                        {workAtHeight ? (isScaffoldBlocking() ? 'Bloqueado ⚠️' : 'Liberado ✓') : 'Não aplicável'}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">EPI</span>
                    <span className="text-success font-medium">Registrado ✓</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Fotos de Serviço</span>
                    <span className="font-medium">{servicePhotos.length} foto(s)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Descrição</span>
                    <span className="text-success font-medium">Preenchida ✓</span>
                  </div>
                </div>
              </div>

              {/* Signature Input */}
              <div className={cn(
                "touch-card border-2",
                isScaffoldBlocking() ? "border-muted opacity-60" : "border-primary"
              )}>
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label>Nome Completo do Responsável *</Label>
                    <input
                      type="text"
                      value={responsibleName}
                      onChange={(e) => setResponsibleName(e.target.value)}
                      placeholder="Digite seu nome completo"
                      disabled={isScaffoldBlocking()}
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                  </div>
                  
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                    <Checkbox
                      id="signatureConfirm"
                      checked={signatureConfirmed}
                      onCheckedChange={(checked) => setSignatureConfirmed(checked as boolean)}
                      disabled={isScaffoldBlocking()}
                    />
                    <Label htmlFor="signatureConfirm" className={cn(
                      "cursor-pointer text-sm leading-relaxed",
                      isScaffoldBlocking() && "opacity-50 cursor-not-allowed"
                    )}>
                      Confirmo que todas as informações prestadas neste registro são verdadeiras e 
                      assumo responsabilidade pela veracidade dos dados registrados.
                    </Label>
                  </div>

                  {responsibleName && signatureConfirmed && !isScaffoldBlocking() && (
                    <div className="p-3 rounded-lg bg-success/10 border border-success/20">
                      <p className="text-sm text-success font-medium">
                        ✓ Assinado digitalmente por: {responsibleName}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date().toLocaleString('pt-BR')}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {isScaffoldBlocking() ? (
                <>
                  <Button 
                    variant="destructive" 
                    className="w-full opacity-60 cursor-not-allowed" 
                    size="lg"
                    disabled
                  >
                    <Lock className="w-5 h-5 mr-2" />
                    Bloqueado - Validação de Andaime Necessária
                  </Button>
                  <Link to={`/rdos/${rdo.id}`} className="block">
                    <Button variant="outline" className="w-full">
                      <Construction className="w-4 h-4 mr-2" />
                      Ir para Validação do Projeto
                    </Button>
                  </Link>
                </>
              ) : (
                <Button 
                  variant="default" 
                  className="w-full" 
                  size="lg"
                  disabled={!canFinalize()}
                  onClick={handleSubmit}
                >
                  <CheckCircle className="w-5 h-5 mr-2" />
                  Finalizar Registro Diário
                </Button>
              )}
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => setStep('services')}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Voltar
              </Button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
