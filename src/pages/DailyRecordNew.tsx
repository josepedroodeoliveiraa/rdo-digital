import { useState, useRef } from 'react';
import { useParams, useNavigate, Link, Navigate } from 'react-router-dom';
import { 
  ArrowLeft, AlertTriangle, Clock, Lock, Users, HardHat, FileText, PenLine, 
  Camera, Construction, CheckCircle, XCircle, ImagePlus, Trash2, Shield,
  ChevronRight, Loader2
} from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { mockRDOs, currentUser } from '@/data/mockData';
import { format, isToday, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { canCreateDailyLog, getWorkTypeLabel, getRoleLabel } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { useDailyRecords, createDailyRecord } from '@/hooks/useDailyRecords';

type DailyLogStep = 'overview' | 'scaffold' | 'ppe' | 'services' | 'signature' | 'confirm';
type PhotoSource = 'internal' | 'third_party' | '';
type ScaffoldApproval = 'approved' | 'rejected' | 'pending';

interface ScaffoldChecklist {
  structureAssembled: boolean;
  guardrails: boolean;
  toeBoards: boolean;
  safeAccess: boolean;
}

const scaffoldItems = [
  { key: 'structureAssembled', label: 'Estrutura montada corretamente' },
  { key: 'guardrails', label: 'Guarda-corpos instalados' },
  { key: 'toeBoards', label: 'Rodapés de proteção' },
  { key: 'safeAccess', label: 'Acesso seguro ao andaime' },
] as const;

export default function DailyRecordNew() {
  const { id } = useParams();
  const navigate = useNavigate();
  const rdo = mockRDOs.find(r => r.id === id);
  
  // Use the daily records hook for automatic refresh
  const { addRecord, hasTodayRecord, todayRecord } = useDailyRecords(id || '');
  
  // Form state
  const [step, setStep] = useState<DailyLogStep>('overview');
  const [workAtHeight, setWorkAtHeight] = useState<boolean | null>(null);
  
  // Scaffold Validation State
  const [scaffoldPhoto, setScaffoldPhoto] = useState<string | null>(null);
  const [scaffoldPhotoSource, setScaffoldPhotoSource] = useState<PhotoSource>('');
  const [scaffoldChecklist, setScaffoldChecklist] = useState<ScaffoldChecklist>({
    structureAssembled: false,
    guardrails: false,
    toeBoards: false,
    safeAccess: false,
  });
  const [scaffoldApproval, setScaffoldApproval] = useState<ScaffoldApproval>('pending');
  const [scaffoldRejectionReason, setScaffoldRejectionReason] = useState('');
  const [showScaffoldCamera, setShowScaffoldCamera] = useState(false);
  const scaffoldVideoRef = useRef<HTMLVideoElement>(null);
  const scaffoldStreamRef = useRef<MediaStream | null>(null);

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
  
  // If today's record exists (from hook), redirect to it
  if (rdo && todayRecord) {
    return <Navigate to={`/rdos/${rdo.id}/records/${todayRecord.id}`} replace />;
  }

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
  const isSupervisor = currentUser.role === 'supervisor';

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

  // Camera handlers for Scaffold
  const startScaffoldCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      scaffoldStreamRef.current = stream;
      if (scaffoldVideoRef.current) {
        scaffoldVideoRef.current.srcObject = stream;
      }
      setShowScaffoldCamera(true);
    } catch (error) {
      console.error('Error accessing camera:', error);
    }
  };

  const stopScaffoldCamera = () => {
    if (scaffoldStreamRef.current) {
      scaffoldStreamRef.current.getTracks().forEach(track => track.stop());
      scaffoldStreamRef.current = null;
    }
    setShowScaffoldCamera(false);
  };

  const captureScaffoldPhoto = () => {
    if (scaffoldVideoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = scaffoldVideoRef.current.videoWidth;
      canvas.height = scaffoldVideoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(scaffoldVideoRef.current, 0, 0);
        // Add timestamp
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(0, canvas.height - 40, canvas.width, 40);
        ctx.fillStyle = 'white';
        ctx.font = '14px sans-serif';
        ctx.fillText(`Andaime - ${new Date().toLocaleString('pt-BR')}`, 10, canvas.height - 15);
        const photoData = canvas.toDataURL('image/jpeg', 0.8);
        setScaffoldPhoto(photoData);
        stopScaffoldCamera();
      }
    }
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

  const handleScaffoldChecklistChange = (key: keyof ScaffoldChecklist, value: boolean) => {
    setScaffoldChecklist(prev => ({ ...prev, [key]: value }));
  };

  // Check if scaffold validation is complete
  const isScaffoldComplete = () => {
    if (workAtHeight === false) return true;
    return scaffoldPhoto && scaffoldPhotoSource && scaffoldApproval !== 'pending';
  };

  // Scaffold validation is ONLY available when project status is 'execution'
  const isExecutionPhase = rdo.status === 'execution';

  // Check if scaffold is blocking (only during execution phase)
  const isScaffoldBlocking = () => {
    if (!isExecutionPhase) return false; // No blocking outside execution phase
    if (workAtHeight === false) return false;
    if (scaffoldApproval === 'pending') return true;
    if (scaffoldApproval === 'rejected') return true;
    return false;
  };

  // Get scaffold blocking reason
  const getScaffoldBlockingReason = (): string => {
    if (!isExecutionPhase) return '';
    if (workAtHeight === false) return '';
    if (scaffoldApproval === 'rejected') {
      return 'A validação visual do andaime foi REJEITADA. Corrija os problemas de segurança antes de continuar.';
    }
    if (scaffoldApproval === 'pending') {
      return 'A validação visual do andaime está PENDENTE. Um Supervisor deve aprovar antes de finalizar o registro.';
    }
    return '';
  };

  // Check if form can be finalized
  const canFinalize = () => {
    // Scaffold validation only required during execution with work at height
    const scaffoldOk = !isExecutionPhase || workAtHeight === false || scaffoldApproval === 'approved';
    const ppeOk = !!ppePhoto;
    const servicesOk = servicePhotos.length > 0 && serviceDescription.trim().length > 0;
    const signatureOk = responsibleName.trim() && signatureConfirmed;
    return scaffoldOk && ppeOk && servicesOk && signatureOk;
  };

  const handleSubmit = () => {
    // Ensure project linking - Daily Log must always be linked to a Project (RDO)
    if (!rdo || !rdo.id) {
      console.error('Cannot create Daily Log: No Project (RDO) reference');
      return;
    }

    // CRITICAL: Date assignment - always use current date, never null or empty
    const currentDate = new Date();
    const dailyLogDate = currentDate.toISOString().split('T')[0]; // YYYY-MM-DD format
    
    // Validate date is not null or empty
    if (!dailyLogDate) {
      console.error('Cannot create Daily Log: Date assignment failed');
      return;
    }

    // Create the daily record using the helper function
    const newRecord = createDailyRecord(rdo.id, {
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
    console.log(`📅 Date: ${dailyLogDate} (auto-assigned to current date)`);
    console.log('📋 Status: active | Finalized: true');
    console.log('🔄 Daily Log list will auto-refresh - no manual reload needed');
    
    navigate(`/rdos/${rdo.id}`);
  };

  const scaffoldValidationAvailable = isExecutionPhase && workAtHeight === true;

  // Step indicator - scaffold only shows during execution phase
  const steps = [
    { key: 'overview', label: 'Início' },
    ...(scaffoldValidationAvailable ? [{ key: 'scaffold', label: 'Andaime' }] : []),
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

        {/* Work at Height Blocked Banner - only during execution */}
        {isExecutionPhase && workAtHeight && isScaffoldBlocking() && step !== 'overview' && (
          <div className="px-4 py-3 bg-destructive text-destructive-foreground">
            <div className="flex items-center gap-2">
              <Lock className="w-5 h-5 shrink-0" />
              <div>
                <p className="font-bold text-sm">⚠️ TRABALHO EM ALTURA BLOQUEADO</p>
                <p className="text-xs opacity-90">
                  {scaffoldApproval === 'rejected' 
                    ? 'Andaime REJEITADO - Corrija os problemas de segurança'
                    : 'Aguardando aprovação do Supervisor para validação do andaime'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Step Indicator */}
        {step !== 'overview' && step !== 'confirm' && (
          <div className="px-4 py-2 bg-muted/30 border-b flex items-center gap-2 overflow-x-auto">
            {steps.map((s, i) => (
              <div key={s.key} className="flex items-center gap-1 shrink-0">
                <span className={cn(
                  "text-xs px-2 py-1 rounded-full",
                  step === s.key ? "bg-accent text-accent-foreground font-medium" : "bg-muted text-muted-foreground",
                  s.key === 'scaffold' && isScaffoldBlocking() && "bg-destructive text-destructive-foreground"
                )}>
                  {s.key === 'scaffold' && isScaffoldBlocking() ? '⚠️ Andaime' : s.label}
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

            {/* Work at Height Question - Only during Execution phase */}
            {isExecutionPhase ? (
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
            ) : (
              <div className="touch-card border-muted border-2 mb-4 bg-muted/20">
                <div className="flex items-center gap-2 mb-3">
                  <Construction className="w-5 h-5 text-muted-foreground" />
                  <span className="font-semibold text-muted-foreground">Validação de Andaime</span>
                  <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded">Não Aplicável</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  A validação de andaime é necessária <strong>apenas durante a fase de Execução</strong> do projeto.
                </p>
                <div className="mt-3 p-2 rounded bg-muted/50 border border-muted">
                  <p className="text-xs text-muted-foreground">
                    <Clock className="w-3 h-3 inline mr-1" />
                    Status atual do projeto: <strong className="text-foreground">{rdo.status === 'pending' ? 'Pendente' : rdo.status === 'planning' ? 'Planejamento' : rdo.status === 'production' ? 'Produção' : rdo.status === 'transit' ? 'Trânsito' : rdo.status === 'finishing' ? 'Acabamento' : rdo.status === 'completed' ? 'Concluído' : rdo.status}</strong>
                  </p>
                </div>
              </div>
            )}

            {/* Structure Preview */}
            <div className="touch-card bg-muted/30 mb-4">
              <h4 className="font-semibold text-foreground mb-3 text-sm">Etapas do Registro:</h4>
              <div className="space-y-2">
                {scaffoldValidationAvailable && (
                  <div className="flex items-center gap-2 text-sm">
                    <Construction className="w-4 h-4 text-info" />
                    <span>Validação Visual de Andaime</span>
                    <span className="text-xs bg-info/20 text-info px-2 py-0.5 rounded">Obrigatório</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm">
                  <HardHat className="w-4 h-4 text-warning" />
                  <span>Evidência de EPI</span>
                  <span className="text-xs bg-warning/20 text-warning px-2 py-0.5 rounded">Obrigatório</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Camera className="w-4 h-4 text-accent" />
                  <span>Fotos e Descrição dos Serviços</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <PenLine className="w-4 h-4 text-primary" />
                  <span>Assinatura Digital</span>
                </div>
              </div>
            </div>

            <div className="mt-auto space-y-3">
              <Button 
                variant="accent" 
                className="w-full" 
                size="lg"
                disabled={isExecutionPhase ? workAtHeight === null : false}
                onClick={() => {
                  // Scaffold step only during execution with work at height
                  if (scaffoldValidationAvailable) {
                    setStep('scaffold');
                  } else {
                    setStep('ppe');
                  }
                }}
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
            </div>
          </div>
        )}

        {/* Step: Scaffold Visual Validation */}
        {step === 'scaffold' && (
          <div className="flex-1 px-4 py-6 flex flex-col">
            <div className="flex items-center gap-2 mb-4">
              <Construction className="w-6 h-6 text-info" />
              <h2 className="text-lg font-bold text-foreground">Validação Visual de Andaime</h2>
            </div>

            {/* Warning about supervisor approval */}
            {!isSupervisor && (
              <div className="mb-4 p-3 rounded-lg bg-warning/10 border border-warning/20">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-warning">Aprovação de Supervisor Necessária</p>
                    <p className="text-muted-foreground text-xs mt-1">
                      A validação visual do andaime deve ser aprovada por um Supervisor. 
                      O registro ficará bloqueado até a aprovação.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-4 flex-1 overflow-y-auto">
              {/* Photo Source Selection */}
              <div className="space-y-2">
                <Label>Fonte da Foto *</Label>
                <Select value={scaffoldPhotoSource} onValueChange={(v) => setScaffoldPhotoSource(v as PhotoSource)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a origem" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="internal">
                      <span className="flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        Equipe Interna
                      </span>
                    </SelectItem>
                    <SelectItem value="third_party">
                      <span className="flex items-center gap-2">
                        <Shield className="w-4 h-4" />
                        Equipe Terceirizada
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Scaffold Photo */}
              <div className={cn(
                "touch-card border-l-4",
                scaffoldPhoto ? "border-l-success" : "border-l-destructive"
              )}>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-semibold">Foto do Andaime Montado *</span>
                  <span className={cn(
                    "text-xs font-bold px-2 py-1 rounded",
                    scaffoldPhoto ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"
                  )}>
                    {scaffoldPhoto ? "FOTO ✓" : "OBRIGATÓRIA"}
                  </span>
                </div>

                {showScaffoldCamera ? (
                  <div className="relative rounded-lg overflow-hidden bg-black">
                    <video 
                      ref={scaffoldVideoRef}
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
                        onClick={stopScaffoldCamera}
                      >
                        <XCircle className="w-6 h-6" />
                      </Button>
                      <Button 
                        variant="accent"
                        onClick={captureScaffoldPhoto}
                        className="px-6"
                      >
                        <Camera className="w-5 h-5 mr-2" />
                        Capturar
                      </Button>
                    </div>
                  </div>
                ) : scaffoldPhoto ? (
                  <div className="relative">
                    <img 
                      src={scaffoldPhoto} 
                      alt="Foto Andaime" 
                      className="w-full aspect-video object-cover rounded-lg"
                    />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute top-2 right-2"
                      onClick={() => {
                        setScaffoldPhoto(null);
                        setScaffoldApproval('pending');
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={startScaffoldCamera}
                  >
                    <ImagePlus className="w-5 h-5 mr-2" />
                    Tirar foto do andaime
                  </Button>
                )}
              </div>

              {/* Scaffold Checklist */}
              <div className="touch-card">
                <p className="font-semibold mb-3">Checklist de Segurança</p>
                <div className="space-y-3">
                  {scaffoldItems.map(({ key, label }) => (
                    <div key={key} className="flex items-center gap-3">
                      <Checkbox
                        id={`scaffold-${key}`}
                        checked={scaffoldChecklist[key]}
                        onCheckedChange={(checked) => handleScaffoldChecklistChange(key, checked as boolean)}
                      />
                      <Label htmlFor={`scaffold-${key}`} className="cursor-pointer">{label}</Label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Supervisor Approval Section */}
              {isSupervisor && scaffoldPhoto && (
                <div className="touch-card border-2 border-primary">
                  <div className="flex items-center gap-2 mb-3">
                    <Shield className="w-5 h-5 text-primary" />
                    <span className="font-semibold">Aprovação do Supervisor</span>
                  </div>
                  
                  <div className="flex gap-3 mb-3">
                    <Button
                      variant={scaffoldApproval === 'approved' ? "default" : "outline"}
                      className={cn("flex-1", scaffoldApproval === 'approved' && "bg-success hover:bg-success/90")}
                      onClick={() => setScaffoldApproval('approved')}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Aprovar
                    </Button>
                    <Button
                      variant={scaffoldApproval === 'rejected' ? "destructive" : "outline"}
                      className="flex-1"
                      onClick={() => setScaffoldApproval('rejected')}
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Rejeitar
                    </Button>
                  </div>

                  {scaffoldApproval === 'rejected' && (
                    <div className="space-y-2">
                      <Label>Motivo da Rejeição *</Label>
                      <Textarea
                        placeholder="Descreva o motivo da rejeição..."
                        value={scaffoldRejectionReason}
                        onChange={(e) => setScaffoldRejectionReason(e.target.value)}
                        className="min-h-[80px]"
                      />
                    </div>
                  )}

                  {scaffoldApproval === 'approved' && (
                    <div className="p-3 rounded-lg bg-success/10 border border-success/20">
                      <p className="text-sm text-success font-medium flex items-center gap-2">
                        <CheckCircle className="w-4 h-4" />
                        Aprovado por: {currentUser.name}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date().toLocaleString('pt-BR')}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Non-supervisor pending approval message */}
              {!isSupervisor && scaffoldPhoto && (
                <div className="touch-card bg-muted/50 border-2 border-dashed border-warning">
                  <div className="flex items-center gap-2 mb-2">
                    <Loader2 className="w-5 h-5 text-warning animate-spin" />
                    <span className="font-semibold text-warning">Aguardando Aprovação</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    A validação visual do andaime foi registrada. Um Supervisor precisa aprovar 
                    para que o registro diário possa ser finalizado.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 space-y-3">
              <Button 
                variant="accent" 
                className="w-full" 
                size="lg"
                disabled={!scaffoldPhoto || !scaffoldPhotoSource || (scaffoldApproval === 'rejected')}
                onClick={() => setStep('ppe')}
              >
                {scaffoldApproval === 'pending' && !isSupervisor ? 'Continuar (Pendente Aprovação)' : 'Próximo: EPI'}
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
                onClick={() => setStep(workAtHeight ? 'scaffold' : 'overview')}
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

            {/* Scaffold Blocking Warning - PROMINENT */}
            {isScaffoldBlocking() && (
              <div className="mb-4 p-4 rounded-lg bg-destructive border-2 border-destructive">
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
                        ⚠️ Trabalho em altura não pode prosseguir sem validação aprovada do andaime.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-4 flex-1 overflow-y-auto">
              {/* Summary */}
              <div className="touch-card bg-muted/30">
                <h4 className="font-semibold mb-3 text-sm">Resumo do Registro</h4>
                <div className="space-y-2 text-sm">
                  {workAtHeight && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Andaime</span>
                      <span className={cn(
                        "font-medium",
                        scaffoldApproval === 'approved' ? "text-success" :
                        scaffoldApproval === 'rejected' ? "text-destructive" : "text-warning"
                      )}>
                        {scaffoldApproval === 'approved' ? 'Aprovado ✓' :
                         scaffoldApproval === 'rejected' ? 'Rejeitado ✗' : 'Pendente'}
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
                </div>
              </div>

              {/* Signature Input */}
              <div className="touch-card border-2 border-primary">
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label>Nome Completo do Responsável *</Label>
                    <input
                      type="text"
                      value={responsibleName}
                      onChange={(e) => setResponsibleName(e.target.value)}
                      placeholder="Digite seu nome completo"
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground"
                    />
                  </div>
                  
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                    <Checkbox
                      id="signatureConfirm"
                      checked={signatureConfirmed}
                      onCheckedChange={(checked) => setSignatureConfirmed(checked as boolean)}
                      disabled={isScaffoldBlocking()}
                    />
                    <Label htmlFor="signatureConfirm" className="cursor-pointer text-sm leading-relaxed">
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
                <div className="space-y-3">
                  <Button 
                    variant="destructive" 
                    className="w-full opacity-50 cursor-not-allowed" 
                    size="lg"
                    disabled
                  >
                    <Lock className="w-5 h-5 mr-2" />
                    Bloqueado - Aprovação de Andaime Necessária
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => setStep('scaffold')}
                  >
                    <Construction className="w-4 h-4 mr-2" />
                    Ir para Validação de Andaime
                  </Button>
                </div>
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
