import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  MapPin, Camera, CheckCircle, XCircle, Loader2, 
  RefreshCw, Navigation, AlertTriangle, ClipboardCheck, Eye,
  HardHat, Glasses, Shield, ImagePlus, Trash2, Construction,
  PenLine, Bell
} from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useGeolocation, calculateDistance, formatDistance } from '@/hooks/useGeolocation';
import { useCamera } from '@/hooks/useCamera';
import { mockRDOs } from '@/data/mockData';
import { RDO } from '@/types';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';

const VALID_RADIUS_METERS = 100;

type VisitPurpose = 'routine' | 'inspection' | 'issue_resolution' | 'client_meeting' | 'other';
type PPECompliance = 'compliant' | 'non_compliant' | '';
type ScaffoldCompliance = 'compliant' | 'non_compliant' | 'not_applicable' | '';
type OverallVisitStatus = 'compliant' | 'with_remarks' | 'non_compliant' | '';

interface PPEChecklist {
  helmet: boolean;
  safetyGlasses: boolean;
  gloves: boolean;
  safetyHarness: boolean;
  harnessApplicable: boolean;
}

interface ScaffoldChecklist {
  properAssembly: boolean;
  guardrails: boolean;
  toeBoards: boolean;
  safeAccess: boolean;
}

const purposeLabels: Record<VisitPurpose, string> = {
  routine: 'Visita de Rotina',
  inspection: 'Inspeção de Qualidade',
  issue_resolution: 'Resolução de Problemas',
  client_meeting: 'Reunião com Cliente',
  other: 'Outro',
};

const ppeItems = [
  { key: 'helmet', label: 'Capacete', icon: HardHat },
  { key: 'safetyGlasses', label: 'Óculos de Proteção', icon: Glasses },
  { key: 'gloves', label: 'Luvas', icon: Shield },
] as const;

const scaffoldItems = [
  { key: 'properAssembly', label: 'Montagem adequada' },
  { key: 'guardrails', label: 'Guarda-corpos instalados' },
  { key: 'toeBoards', label: 'Rodapés de proteção' },
  { key: 'safeAccess', label: 'Acesso seguro' },
] as const;

export default function SiteVisit() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rdoIdParam = searchParams.get('rdoId');
  const videoRef = useRef<HTMLVideoElement>(null);
  
  // Create a user object compatible with permissions
  const currentUser = user || { id: '', name: '', email: '', role: 'third_party' as const };
  
  const [selectedRDO, setSelectedRDO] = useState<RDO | null>(
    rdoIdParam ? mockRDOs.find(r => r.id === rdoIdParam) || null : null
  );
  const [step, setStep] = useState<'select' | 'location' | 'photo' | 'details' | 'confirm'>(
    rdoIdParam ? 'location' : 'select'
  );
  const [checkInData, setCheckInData] = useState<{
    latitude: number;
    longitude: number;
    distance: number;
    photo: string;
    timestamp: Date;
  } | null>(null);
  
  // Visit details
  const [purpose, setPurpose] = useState<VisitPurpose | ''>('');
  const [observations, setObservations] = useState('');
  const [issues, setIssues] = useState('');
  const [recommendations, setRecommendations] = useState('');
  
  // PPE Compliance
  const [ppeChecklist, setPpeChecklist] = useState<PPEChecklist>({
    helmet: false,
    safetyGlasses: false,
    gloves: false,
    safetyHarness: false,
    harnessApplicable: false,
  });
  const [ppePhoto, setPpePhoto] = useState<string | null>(null);
  const [ppeCompliance, setPpeCompliance] = useState<PPECompliance>('');
  const [showPpeCamera, setShowPpeCamera] = useState(false);
  const ppeVideoRef = useRef<HTMLVideoElement>(null);
  const ppeStreamRef = useRef<MediaStream | null>(null);

  // Scaffold Safety
  const [scaffoldChecklist, setScaffoldChecklist] = useState<ScaffoldChecklist>({
    properAssembly: false,
    guardrails: false,
    toeBoards: false,
    safeAccess: false,
  });
  const [scaffoldPhoto, setScaffoldPhoto] = useState<string | null>(null);
  const [scaffoldCompliance, setScaffoldCompliance] = useState<ScaffoldCompliance>('');
  const [showScaffoldCamera, setShowScaffoldCamera] = useState(false);
  const scaffoldVideoRef = useRef<HTMLVideoElement>(null);
  const scaffoldStreamRef = useRef<MediaStream | null>(null);

  // Final Visit Status
  const [overallStatus, setOverallStatus] = useState<OverallVisitStatus>('');
  const [finalObservations, setFinalObservations] = useState('');
  const [supervisorSignature, setSupervisorSignature] = useState('');
  const [signatureConfirmed, setSignatureConfirmed] = useState(false);
  const [alertsGenerated, setAlertsGenerated] = useState<string[]>([]);
  
  // Scaffold Override State
  const [scaffoldOverridesPrevious, setScaffoldOverridesPrevious] = useState(false);

  const { 
    latitude, longitude, accuracy, error: geoError, loading: geoLoading, refresh: refreshLocation 
  } = useGeolocation();
  
  const { 
    photo, error: cameraError, isCapturing, startCamera, capturePhoto, stopCamera, clearPhoto 
  } = useCamera();

  // Filter active RDOs for site visits
  const activeRDOs = mockRDOs.filter(rdo => 
    rdo.status === 'execution' || rdo.status === 'pending' || rdo.status === 'finishing'
  );

  const distance = selectedRDO && latitude && longitude
    ? calculateDistance(
        latitude, 
        longitude, 
        selectedRDO.location.latitude, 
        selectedRDO.location.longitude
      )
    : null;

  const isWithinRadius = distance !== null && distance <= VALID_RADIUS_METERS;

  useEffect(() => {
    if (step === 'photo' && videoRef.current) {
      startCamera(videoRef.current);
    }
    return () => {
      if (step !== 'photo') {
        stopCamera();
      }
    };
  }, [step, startCamera, stopCamera]);

  const handleSelectRDO = (rdo: RDO) => {
    setSelectedRDO(rdo);
    setStep('location');
    refreshLocation();
  };

  const handleCapturePhoto = () => {
    const capturedPhoto = capturePhoto();
    if (capturedPhoto && latitude && longitude && distance !== null) {
      const timestamp = new Date();
      setCheckInData({
        latitude,
        longitude,
        distance,
        photo: capturedPhoto,
        timestamp,
      });
      stopCamera();
      // Check-in automatically starts the Site Visit Report
      console.log('✅ Check-in automático realizado:', {
        supervisorId: currentUser.id,
        supervisorName: currentUser.name,
        rdoId: selectedRDO?.id,
        presenceProof: {
          gpsLocation: { latitude, longitude },
          timestamp: timestamp.toISOString(),
          photo: 'captured',
          distance: `${distance.toFixed(0)}m`,
        }
      });
      setStep('details');
    }
  };

  // PPE Camera handlers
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
        const photoData = canvas.toDataURL('image/jpeg', 0.8);
        setPpePhoto(photoData);
        stopPpeCamera();
      }
    }
  };

  const handlePpeChecklistChange = (key: keyof PPEChecklist, value: boolean) => {
    setPpeChecklist(prev => ({ ...prev, [key]: value }));
  };

  // Determine PPE status based on photo
  const getPpeStatus = (): 'compliant' | 'non_compliant' => {
    if (!ppePhoto) return 'non_compliant';
    return ppeCompliance === 'compliant' ? 'compliant' : 'non_compliant';
  };

  // Scaffold Camera handlers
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
        const photoData = canvas.toDataURL('image/jpeg', 0.8);
        setScaffoldPhoto(photoData);
        stopScaffoldCamera();
      }
    }
  };

  const handleScaffoldChecklistChange = (key: keyof ScaffoldChecklist, value: boolean) => {
    setScaffoldChecklist(prev => ({ ...prev, [key]: value }));
  };

  // Determine Scaffold status
  const getScaffoldStatus = (): 'compliant' | 'non_compliant' | 'not_applicable' => {
    if (scaffoldCompliance === 'not_applicable') return 'not_applicable';
    if (scaffoldCompliance === '' || !scaffoldPhoto) return 'non_compliant';
    return scaffoldCompliance === 'compliant' ? 'compliant' : 'non_compliant';
  };

  // Generate alerts for non-compliant items
  const generateAlerts = (): { message: string; level: 'warning' | 'critical' }[] => {
    const alerts: { message: string; level: 'warning' | 'critical' }[] = [];
    if (getPpeStatus() === 'non_compliant') {
      alerts.push({ 
        message: 'EPI Não Conforme - Equipe sem equipamentos de proteção adequados', 
        level: 'critical' 
      });
    }
    if (getScaffoldStatus() === 'non_compliant') {
      alerts.push({ 
        message: 'ALERTA CRÍTICO: Andaime Não Conforme - Validação presencial reprovada pelo Supervisor. Aprovações anteriores foram INVALIDADAS.', 
        level: 'critical' 
      });
    }
    return alerts;
  };

  // Check if scaffold override warning should be shown
  const shouldShowScaffoldOverride = () => {
    return scaffoldCompliance === 'non_compliant' && scaffoldPhoto;
  };

  // Check if visit can be finalized
  const canFinalizeVisit = (): boolean => {
    return !!(overallStatus && supervisorSignature.trim() && signatureConfirmed);
  };

  const handleConfirmVisit = () => {
    const alerts = generateAlerts();
    setAlertsGenerated(alerts.map(a => a.message));
    
    // Log alerts to console (would be sent to backend in production)
    if (alerts.length > 0) {
      console.log('🚨 ALERTAS GERADOS:', alerts);
      
      // Critical scaffold alert - override previous approvals
      const criticalScaffoldAlert = alerts.find(a => a.level === 'critical' && a.message.includes('Andaime'));
      if (criticalScaffoldAlert) {
        console.log('⛔ ALERTA CRÍTICO DE ANDAIME:', {
          message: criticalScaffoldAlert.message,
          action: 'INVALIDANDO aprovações visuais anteriores',
          rdoId: selectedRDO?.id,
          supervisorId: currentUser.id,
          timestamp: new Date().toISOString(),
        });
        setScaffoldOverridesPrevious(true);
      }
    }

    console.log('Site visit confirmed:', {
      rdoId: selectedRDO?.id,
      supervisorId: currentUser.id,
      supervisorName: currentUser.name,
      purpose,
      observations,
      issues: issues.split('\n').filter(i => i.trim()),
      recommendations: recommendations.split('\n').filter(r => r.trim()),
      ppeCompliance: {
        status: getPpeStatus(),
        checklist: ppeChecklist,
        photo: ppePhoto ? 'captured' : null,
        classification: ppeCompliance,
      },
      scaffoldOnsiteValidation: {
        status: getScaffoldStatus(),
        checklist: scaffoldChecklist,
        photo: scaffoldPhoto ? 'captured' : null,
        classification: scaffoldCompliance,
        overridesPreviousApproval: scaffoldCompliance === 'non_compliant',
        isCriticalAlert: scaffoldCompliance === 'non_compliant',
      },
      overallStatus,
      finalObservations,
      supervisorSignature,
      signatureTimestamp: new Date().toISOString(),
      alertsGenerated: alerts,
      ...checkInData,
    });
    navigate(`/rdos/${selectedRDO?.id}`);
  };

  return (
    <AppLayout title="Visita à Obra">
      <div className="animate-fade-in min-h-[calc(100vh-180px)] flex flex-col">
        
        {/* Info Banner - Mandatory Structure */}
        <div className="px-4 py-3 bg-info/10 border-b border-info/20">
          <div className="flex items-start gap-2">
            <Eye className="w-5 h-5 text-info shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-info">Relatório de Visita à Obra — Estrutura Obrigatória</p>
              <ul className="text-muted-foreground mt-1 space-y-0.5 text-xs">
                <li>✓ Check-in: GPS validado + data/hora + foto presencial</li>
                <li>✓ Segurança: EPI + Andaimes (foto obrigatória quando aplicável)</li>
                <li>✓ Sem foto = status automático "Não Conforme"</li>
                <li>✓ Assinatura digital obrigatória do supervisor</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Step 1: Select RDO */}
        {step === 'select' && (
          <div className="flex-1 px-4 py-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 rounded-full bg-info/10 flex items-center justify-center mx-auto mb-4">
                <ClipboardCheck className="w-8 h-8 text-info" />
              </div>
              <h2 className="text-xl font-bold text-foreground mb-2">Visita à Obra</h2>
              <p className="text-muted-foreground">
                Selecione a obra para registrar sua visita
              </p>
            </div>

            <div className="space-y-3">
              {activeRDOs.length === 0 ? (
                <div className="text-center py-8">
                  <AlertTriangle className="w-12 h-12 mx-auto mb-3 text-warning" />
                  <p className="text-muted-foreground">Nenhuma obra ativa disponível</p>
                </div>
              ) : (
                activeRDOs.map((rdo) => (
                  <button
                    key={rdo.id}
                    onClick={() => handleSelectRDO(rdo)}
                    className="touch-card w-full text-left"
                  >
                    <h3 className="font-semibold text-foreground">{rdo.client}</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {rdo.location.address}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {rdo.location.city}/{rdo.location.state}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* Step 2: Location Validation */}
        {step === 'location' && selectedRDO && (
          <div className="flex-1 px-4 py-6 flex flex-col">
            <div className="text-center mb-6">
              <h2 className="text-lg font-bold text-foreground mb-1">{selectedRDO.client}</h2>
              <p className="text-sm text-muted-foreground">{selectedRDO.location.address}</p>
            </div>

            <div className="touch-card mb-6">
              <div className="flex items-center justify-between mb-4">
                <span className="section-title">Sua Localização</span>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={refreshLocation}
                  disabled={geoLoading}
                >
                  <RefreshCw className={cn("w-4 h-4", geoLoading && "animate-spin")} />
                </Button>
              </div>

              {geoLoading && (
                <div className="flex items-center gap-3 py-4">
                  <Loader2 className="w-6 h-6 animate-spin text-info" />
                  <span className="text-muted-foreground">Obtendo localização...</span>
                </div>
              )}

              {geoError && (
                <div className="flex items-start gap-3 py-4 text-destructive">
                  <XCircle className="w-6 h-6 flex-shrink-0" />
                  <div>
                    <p className="font-medium">Erro de localização</p>
                    <p className="text-sm opacity-80">{geoError}</p>
                  </div>
                </div>
              )}

              {latitude && longitude && !geoLoading && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Navigation className="w-5 h-5 text-info" />
                    <div>
                      <p className="text-sm text-muted-foreground">Coordenadas</p>
                      <p className="font-mono text-sm">
                        {latitude.toFixed(6)}, {longitude.toFixed(6)}
                      </p>
                    </div>
                  </div>

                  {accuracy && (
                    <div className="flex items-center gap-3">
                      <MapPin className="w-5 h-5 text-info" />
                      <div>
                        <p className="text-sm text-muted-foreground">Precisão</p>
                        <p className="font-medium">±{Math.round(accuracy)}m</p>
                      </div>
                    </div>
                  )}

                  {distance !== null && (
                    <div className={cn(
                      "p-4 rounded-lg",
                      isWithinRadius ? "bg-success/10" : "bg-destructive/10"
                    )}>
                      <div className="flex items-center gap-3">
                        {isWithinRadius ? (
                          <CheckCircle className="w-6 h-6 text-success" />
                        ) : (
                          <XCircle className="w-6 h-6 text-destructive" />
                        )}
                        <div>
                          <p className={cn(
                            "font-semibold",
                            isWithinRadius ? "text-success" : "text-destructive"
                          )}>
                            {isWithinRadius ? 'Dentro do raio permitido' : 'Fora do raio permitido'}
                          </p>
                          <p className="text-sm opacity-80">
                            Distância: {formatDistance(distance)} (máx. {formatDistance(VALID_RADIUS_METERS)})
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-auto space-y-3">
              {!isWithinRadius && latitude && longitude && (
                <p className="text-center text-sm text-muted-foreground">
                  Você precisa estar dentro de {formatDistance(VALID_RADIUS_METERS)} da obra
                </p>
              )}
              <Button 
                variant="accent" 
                className="w-full" 
                size="lg"
                disabled={!isWithinRadius || geoLoading}
                onClick={() => setStep('photo')}
              >
                <Camera className="w-5 h-5 mr-2" />
                Capturar Foto
              </Button>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => {
                  setSelectedRDO(null);
                  setStep('select');
                }}
              >
                Trocar Obra
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Photo Capture */}
        {step === 'photo' && (
          <div className="flex-1 flex flex-col bg-black">
            <div className="relative flex-1">
              <video 
                ref={videoRef}
                autoPlay 
                playsInline 
                muted
                className="w-full h-full object-cover"
              />
              
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-sm p-3">
                  <p className="text-info font-medium">Visita de Supervisor</p>
                  {new Date().toLocaleString('pt-BR')}
                </div>
                <div className="absolute inset-8 border-2 border-white/30 rounded-lg" />
              </div>

              {cameraError && (
                <div className="absolute inset-0 flex items-center justify-center bg-black">
                  <div className="text-center text-white p-4">
                    <XCircle className="w-12 h-12 mx-auto mb-3 text-destructive" />
                    <p>{cameraError}</p>
                  </div>
                </div>
              )}

              {isCapturing && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                  <Loader2 className="w-12 h-12 animate-spin text-white" />
                </div>
              )}
            </div>

            <div className="bg-black p-6 safe-area-pb">
              <div className="flex items-center justify-center gap-8">
                <Button 
                  variant="ghost" 
                  size="icon"
                  className="text-white"
                  onClick={() => setStep('location')}
                >
                  <XCircle className="w-8 h-8" />
                </Button>
                
                <button
                  onClick={handleCapturePhoto}
                  disabled={isCapturing || !!cameraError}
                  className="w-20 h-20 rounded-full bg-info flex items-center justify-center disabled:opacity-50"
                >
                  <div className="w-16 h-16 rounded-full border-4 border-white" />
                </button>
                
                <div className="w-12" />
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Visit Details - Check-in already completed, now fill report */}
        {step === 'details' && checkInData && selectedRDO && (
          <div className="flex-1 px-4 py-6 flex flex-col">
            {/* Check-in confirmation banner */}
            <div className="mb-4 p-3 rounded-lg bg-success/10 border border-success/20">
              <div className="flex items-center gap-2 text-success">
                <CheckCircle className="w-5 h-5" />
                <span className="font-medium">Check-in realizado com sucesso!</span>
              </div>
              <div className="mt-2 text-xs text-muted-foreground space-y-1">
                <p>📍 GPS: {checkInData.latitude.toFixed(6)}, {checkInData.longitude.toFixed(6)}</p>
                <p>🕐 {checkInData.timestamp.toLocaleString('pt-BR')}</p>
                <p>📷 Foto capturada</p>
              </div>
            </div>

            <h2 className="text-lg font-bold text-foreground mb-2">Relatório da Visita</h2>
            <div className="mb-4 p-2 rounded bg-warning/10 border border-warning/20">
              <p className="text-xs text-warning font-medium">
                ⚠️ CAMPOS OBRIGATÓRIOS: Objetivo, EPI com foto, Andaimes (quando aplicável) com foto, e Observações.
                Sem fotos = status "Não Conforme" automático.
              </p>
            </div>

            <div className="space-y-4 flex-1 overflow-y-auto">
              {/* Purpose */}
              <div className="space-y-2">
                <Label>Objetivo da Visita *</Label>
                <Select value={purpose} onValueChange={(v) => setPurpose(v as VisitPurpose)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o objetivo" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(purposeLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* PPE Compliance Section - MANDATORY */}
              <div className={cn(
                "touch-card border-l-4",
                ppePhoto ? "border-l-success" : "border-l-destructive"
              )}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <HardHat className={cn("w-5 h-5", ppePhoto ? "text-success" : "text-destructive")} />
                    <span className="font-semibold">Verificação de EPI</span>
                  </div>
                  <span className={cn(
                    "text-xs font-bold px-2 py-1 rounded",
                    ppePhoto ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"
                  )}>
                    {ppePhoto ? "FOTO ✓" : "FOTO OBRIGATÓRIA"}
                  </span>
                </div>
                
                {/* PPE Checklist */}
                <div className="space-y-3 mb-4">
                  <p className="text-sm text-muted-foreground">Marque os EPIs em uso pela equipe:</p>
                  {ppeItems.map(({ key, label, icon: Icon }) => (
                    <div key={key} className="flex items-center gap-3">
                      <Checkbox
                        id={key}
                        checked={ppeChecklist[key]}
                        onCheckedChange={(checked) => handlePpeChecklistChange(key, checked as boolean)}
                      />
                      <Icon className="w-4 h-4 text-muted-foreground" />
                      <Label htmlFor={key} className="cursor-pointer">{label}</Label>
                    </div>
                  ))}
                  
                  {/* Safety Harness - conditional */}
                  <div className="pt-2 border-t border-border">
                    <div className="flex items-center gap-3 mb-2">
                      <Checkbox
                        id="harnessApplicable"
                        checked={ppeChecklist.harnessApplicable}
                        onCheckedChange={(checked) => handlePpeChecklistChange('harnessApplicable', checked as boolean)}
                      />
                      <Label htmlFor="harnessApplicable" className="cursor-pointer text-sm text-muted-foreground">
                        Trabalho em altura (cinto de segurança aplicável)
                      </Label>
                    </div>
                    {ppeChecklist.harnessApplicable && (
                      <div className="flex items-center gap-3 ml-6">
                        <Checkbox
                          id="safetyHarness"
                          checked={ppeChecklist.safetyHarness}
                          onCheckedChange={(checked) => handlePpeChecklistChange('safetyHarness', checked as boolean)}
                        />
                        <Shield className="w-4 h-4 text-muted-foreground" />
                        <Label htmlFor="safetyHarness" className="cursor-pointer">Cinto de Segurança em uso</Label>
                      </div>
                    )}
                  </div>
                </div>

                {/* PPE Photo */}
                <div className="space-y-3">
                  <p className="text-sm font-medium">Foto da equipe com EPI *</p>
                  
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
                    <div className="p-2 rounded bg-destructive/10 border border-destructive/20">
                      <p className="text-xs text-destructive flex items-center gap-1 font-medium">
                        <AlertTriangle className="w-3 h-3" />
                        ATENÇÃO: Foto de EPI é OBRIGATÓRIA
                      </p>
                      <p className="text-xs text-destructive/80 mt-1">
                        Sem foto, o status será automaticamente "Não Conforme" e um alerta será gerado.
                      </p>
                    </div>
                  )}
                </div>

                {/* PPE Classification */}
                {ppePhoto && (
                  <div className="space-y-2 mt-4 pt-4 border-t border-border">
                    <Label>Classificação de Conformidade *</Label>
                    <Select value={ppeCompliance} onValueChange={(v) => setPpeCompliance(v as PPECompliance)}>
                      <SelectTrigger className={cn(
                        ppeCompliance === 'compliant' && "border-success text-success",
                        ppeCompliance === 'non_compliant' && "border-destructive text-destructive"
                      )}>
                        <SelectValue placeholder="Selecione a classificação" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="compliant">
                          <span className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-success" />
                            Conforme
                          </span>
                        </SelectItem>
                        <SelectItem value="non_compliant">
                          <span className="flex items-center gap-2">
                            <XCircle className="w-4 h-4 text-destructive" />
                            Não Conforme
                          </span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              {/* Scaffold Onsite Validation - MANDATORY SECTION */}
              <div className={cn(
                "touch-card border-l-4",
                scaffoldCompliance === 'not_applicable' ? "border-l-muted-foreground" :
                scaffoldCompliance === 'non_compliant' ? "border-l-destructive" :
                scaffoldPhoto ? "border-l-success" : "border-l-warning"
              )}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Construction className={cn(
                      "w-5 h-5",
                      scaffoldCompliance === 'not_applicable' ? "text-muted-foreground" :
                      scaffoldCompliance === 'non_compliant' ? "text-destructive" :
                      scaffoldPhoto ? "text-success" : "text-warning"
                    )} />
                    <span className="font-semibold">Validação Presencial de Andaime</span>
                  </div>
                  {scaffoldCompliance && scaffoldCompliance !== 'not_applicable' && (
                    <span className={cn(
                      "text-xs font-bold px-2 py-1 rounded",
                      scaffoldCompliance === 'non_compliant' ? "bg-destructive text-destructive-foreground" :
                      scaffoldPhoto ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"
                    )}>
                      {scaffoldCompliance === 'non_compliant' ? "⚠️ NÃO CONFORME" : scaffoldPhoto ? "FOTO ✓" : "FOTO OBRIGATÓRIA"}
                    </span>
                  )}
                </div>

                {/* Onsite Validation Info Banner */}
                <div className="mb-4 p-2 rounded bg-info/10 border border-info/20">
                  <p className="text-xs text-info font-medium">
                    📍 Validação realizada presencialmente durante a visita do Supervisor.
                    Esta avaliação pode INVALIDAR aprovações visuais anteriores.
                  </p>
                </div>
                
                {/* Scaffold Applicability */}
                <div className="space-y-3 mb-4">
                  <Label>Classificação da Validação Presencial *</Label>
                  <Select value={scaffoldCompliance} onValueChange={(v) => setScaffoldCompliance(v as ScaffoldCompliance)}>
                    <SelectTrigger className={cn(
                      scaffoldCompliance === 'compliant' && "border-success text-success",
                      scaffoldCompliance === 'non_compliant' && "border-destructive text-destructive",
                      scaffoldCompliance === 'not_applicable' && "border-muted-foreground text-muted-foreground"
                    )}>
                      <SelectValue placeholder="Selecione a classificação" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="not_applicable">
                        <span className="flex items-center gap-2">
                          <span className="text-muted-foreground">—</span>
                          Não Aplicável (sem trabalho em altura)
                        </span>
                      </SelectItem>
                      <SelectItem value="compliant">
                        <span className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-success" />
                          Conforme
                        </span>
                      </SelectItem>
                      <SelectItem value="non_compliant">
                        <span className="flex items-center gap-2">
                          <XCircle className="w-4 h-4 text-destructive" />
                          Não Conforme (gera alerta crítico)
                        </span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Critical Override Warning when Non-Compliant */}
                {scaffoldCompliance === 'non_compliant' && (
                  <div className="mb-4 p-3 rounded-lg bg-destructive border border-destructive">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-5 h-5 text-destructive-foreground shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-destructive-foreground text-sm">
                          ⛔ ALERTA CRÍTICO DE SEGURANÇA
                        </p>
                        <p className="text-destructive-foreground/90 text-xs mt-1">
                          Esta classificação irá:
                        </p>
                        <ul className="text-destructive-foreground/90 text-xs mt-1 space-y-1 ml-2">
                          <li>• Gerar um alerta crítico de segurança</li>
                          <li>• INVALIDAR qualquer aprovação visual anterior do andaime</li>
                          <li>• Bloquear registros diários até nova validação aprovada</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
                {/* Show checklist and photo only if applicable */}
                {scaffoldCompliance && scaffoldCompliance !== 'not_applicable' && (
                  <>
                    {/* Scaffold Checklist */}
                    <div className="space-y-3 mb-4">
                      <p className="text-sm text-muted-foreground">Verifique os itens de segurança:</p>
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

                    {/* Scaffold Photo */}
                    <div className="space-y-3">
                      <p className="text-sm font-medium">Foto do andaime *</p>
                      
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
                            onClick={() => setScaffoldPhoto(null)}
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
                      
                      {!scaffoldPhoto && (
                        <div className="p-2 rounded bg-destructive/10 border border-destructive/20">
                          <p className="text-xs text-destructive flex items-center gap-1 font-medium">
                            <AlertTriangle className="w-3 h-3" />
                            ATENÇÃO: Foto do andaime é OBRIGATÓRIA
                          </p>
                          <p className="text-xs text-destructive/80 mt-1">
                            Sem foto, o status será automaticamente "Não Conforme" e um alerta será gerado.
                          </p>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Observations */}
              <div className="space-y-2">
                <Label>Observações *</Label>
                <Textarea
                  placeholder="Descreva suas observações sobre a obra, equipe e progresso..."
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  className="min-h-[100px]"
                />
              </div>

              {/* Issues */}
              <div className="space-y-2">
                <Label>Problemas Identificados (opcional)</Label>
                <Textarea
                  placeholder="Liste os problemas encontrados (um por linha)..."
                  value={issues}
                  onChange={(e) => setIssues(e.target.value)}
                  className="min-h-[80px]"
                />
              </div>

              {/* Recommendations */}
              <div className="space-y-2">
                <Label>Recomendações (opcional)</Label>
                <Textarea
                  placeholder="Liste suas recomendações (uma por linha)..."
                  value={recommendations}
                  onChange={(e) => setRecommendations(e.target.value)}
                  className="min-h-[80px]"
                />
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <Button 
                variant="accent" 
                className="w-full" 
                size="lg"
                disabled={
                  !purpose || 
                  !observations.trim() || 
                  (ppePhoto && !ppeCompliance) ||
                  !scaffoldCompliance
                }
                onClick={() => setStep('confirm')}
              >
                Revisar Visita
              </Button>
            </div>
          </div>
        )}

        {/* Step 5: Confirmation */}
        {step === 'confirm' && checkInData && selectedRDO && (
          <div className="flex-1 px-4 py-6 flex flex-col">
            <div className="text-center mb-6">
              <div className="w-16 h-16 rounded-full bg-info/10 flex items-center justify-center mx-auto mb-4">
                <ClipboardCheck className="w-8 h-8 text-info" />
              </div>
              <h2 className="text-xl font-bold text-foreground mb-2">Confirmar Visita</h2>
              <p className="text-muted-foreground">{selectedRDO.client}</p>
            </div>

            {/* Photo Preview */}
            <div className="touch-card mb-4 p-0 overflow-hidden">
              <img 
                src={checkInData.photo} 
                alt="Foto da visita"
                className="w-full aspect-video object-cover"
              />
            </div>

            {/* Presence Proof Summary */}
            <div className="touch-card mb-4 border-l-4 border-l-success">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle className="w-5 h-5 text-success" />
                <span className="font-semibold text-success">Comprovação de Presença</span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">📍 GPS</span>
                  <span className="font-mono text-xs">{checkInData.latitude.toFixed(6)}, {checkInData.longitude.toFixed(6)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">🕐 Data/Hora</span>
                  <span className="font-medium">{checkInData.timestamp.toLocaleString('pt-BR')}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">📷 Foto</span>
                  <span className="text-success font-medium">Capturada ✓</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">📏 Distância</span>
                  <span className="font-medium">{formatDistance(checkInData.distance)}</span>
                </div>
              </div>
            </div>

            {/* PPE Compliance Summary */}
            <div className={cn(
              "touch-card mb-4 border-l-4",
              getPpeStatus() === 'compliant' ? "border-l-success" : "border-l-destructive"
            )}>
              <div className="flex items-center gap-2 mb-3">
                <HardHat className={cn(
                  "w-5 h-5",
                  getPpeStatus() === 'compliant' ? "text-success" : "text-destructive"
                )} />
                <span className={cn(
                  "font-semibold",
                  getPpeStatus() === 'compliant' ? "text-success" : "text-destructive"
                )}>
                  EPI: {getPpeStatus() === 'compliant' ? 'Conforme' : 'Não Conforme'}
                </span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex flex-wrap gap-2">
                  {ppeChecklist.helmet && (
                    <span className="px-2 py-1 bg-success/10 text-success rounded text-xs">Capacete ✓</span>
                  )}
                  {ppeChecklist.safetyGlasses && (
                    <span className="px-2 py-1 bg-success/10 text-success rounded text-xs">Óculos ✓</span>
                  )}
                  {ppeChecklist.gloves && (
                    <span className="px-2 py-1 bg-success/10 text-success rounded text-xs">Luvas ✓</span>
                  )}
                  {ppeChecklist.harnessApplicable && ppeChecklist.safetyHarness && (
                    <span className="px-2 py-1 bg-success/10 text-success rounded text-xs">Cinto ✓</span>
                  )}
                  {ppeChecklist.harnessApplicable && !ppeChecklist.safetyHarness && (
                    <span className="px-2 py-1 bg-destructive/10 text-destructive rounded text-xs">Cinto ✗</span>
                  )}
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-muted-foreground">Foto EPI</span>
                  <span className={cn(
                    "font-medium",
                    ppePhoto ? "text-success" : "text-destructive"
                  )}>
                    {ppePhoto ? 'Capturada ✓' : 'Não capturada ✗'}
                  </span>
                </div>
              </div>
              {ppePhoto && (
                <div className="mt-3">
                  <img 
                    src={ppePhoto} 
                    alt="Foto EPI" 
                    className="w-full aspect-video object-cover rounded-lg"
                  />
                </div>
              )}
            </div>

            {/* Scaffold Compliance Summary */}
            <div className={cn(
              "touch-card mb-4 border-l-4",
              getScaffoldStatus() === 'compliant' ? "border-l-success" : 
              getScaffoldStatus() === 'not_applicable' ? "border-l-muted-foreground" : "border-l-destructive"
            )}>
              <div className="flex items-center gap-2 mb-3">
                <Construction className={cn(
                  "w-5 h-5",
                  getScaffoldStatus() === 'compliant' ? "text-success" : 
                  getScaffoldStatus() === 'not_applicable' ? "text-muted-foreground" : "text-destructive"
                )} />
                <span className={cn(
                  "font-semibold",
                  getScaffoldStatus() === 'compliant' ? "text-success" : 
                  getScaffoldStatus() === 'not_applicable' ? "text-muted-foreground" : "text-destructive"
                )}>
                  Andaimes: {getScaffoldStatus() === 'compliant' ? 'Conforme' : 
                    getScaffoldStatus() === 'not_applicable' ? 'Não Aplicável' : 'Não Conforme'}
                </span>
              </div>
              {scaffoldCompliance !== 'not_applicable' && (
                <div className="space-y-2 text-sm">
                  <div className="flex flex-wrap gap-2">
                    {scaffoldChecklist.properAssembly && (
                      <span className="px-2 py-1 bg-success/10 text-success rounded text-xs">Montagem ✓</span>
                    )}
                    {scaffoldChecklist.guardrails && (
                      <span className="px-2 py-1 bg-success/10 text-success rounded text-xs">Guarda-corpos ✓</span>
                    )}
                    {scaffoldChecklist.toeBoards && (
                      <span className="px-2 py-1 bg-success/10 text-success rounded text-xs">Rodapés ✓</span>
                    )}
                    {scaffoldChecklist.safeAccess && (
                      <span className="px-2 py-1 bg-success/10 text-success rounded text-xs">Acesso ✓</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-muted-foreground">Foto Andaime</span>
                    <span className={cn(
                      "font-medium",
                      scaffoldPhoto ? "text-success" : "text-destructive"
                    )}>
                      {scaffoldPhoto ? 'Capturada ✓' : 'Não capturada ✗'}
                    </span>
                  </div>
                  {scaffoldPhoto && (
                    <div className="mt-3">
                      <img 
                        src={scaffoldPhoto} 
                        alt="Foto Andaime" 
                        className="w-full aspect-video object-cover rounded-lg"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Visit Summary */}
            <div className="touch-card mb-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Supervisor</span>
                <span className="font-medium">{currentUser.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Objetivo</span>
                <span className="font-medium">{purposeLabels[purpose as VisitPurpose]}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Horário</span>
                <span className="font-medium">
                  {checkInData.timestamp.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Data</span>
                <span className="font-medium">
                  {checkInData.timestamp.toLocaleDateString('pt-BR')}
                </span>
              </div>
            </div>

            {/* Observations Preview */}
            <div className="touch-card mb-4">
              <p className="text-sm text-muted-foreground mb-1">Observações do Campo:</p>
              <p className="text-foreground">{observations}</p>
            </div>

            {/* Pending Alerts Warning */}
            {(getPpeStatus() === 'non_compliant' || getScaffoldStatus() === 'non_compliant') && (
              <div className="touch-card mb-4 border-l-4 border-l-destructive bg-destructive/5">
                <div className="flex items-center gap-2 mb-2">
                  <Bell className="w-5 h-5 text-destructive" />
                  <span className="font-semibold text-destructive">Alertas Pendentes</span>
                </div>
                <div className="space-y-1 text-sm">
                  {getPpeStatus() === 'non_compliant' && (
                    <p className="text-destructive">• EPI Não Conforme - Alerta será gerado</p>
                  )}
                  {getScaffoldStatus() === 'non_compliant' && (
                    <p className="text-destructive">• Andaime Não Conforme - Alerta será gerado</p>
                  )}
                </div>
              </div>
            )}

            {/* Overall Visit Status */}
            <div className="touch-card mb-4 border-l-4 border-l-primary">
              <div className="flex items-center gap-2 mb-3">
                <ClipboardCheck className="w-5 h-5 text-primary" />
                <span className="font-semibold">Status Final da Visita *</span>
              </div>
              
              <div className="space-y-3">
                <Select value={overallStatus} onValueChange={(v) => setOverallStatus(v as OverallVisitStatus)}>
                  <SelectTrigger className={cn(
                    overallStatus === 'compliant' && "border-success text-success",
                    overallStatus === 'with_remarks' && "border-warning text-warning",
                    overallStatus === 'non_compliant' && "border-destructive text-destructive"
                  )}>
                    <SelectValue placeholder="Selecione o status final" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="compliant">
                      <span className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-success" />
                        Conforme
                      </span>
                    </SelectItem>
                    <SelectItem value="with_remarks">
                      <span className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-warning" />
                        Com Ressalvas
                      </span>
                    </SelectItem>
                    <SelectItem value="non_compliant">
                      <span className="flex items-center gap-2">
                        <XCircle className="w-4 h-4 text-destructive" />
                        Não Conforme
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>

                {/* Optional Final Observations */}
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Observações Finais (opcional)</Label>
                  <Textarea
                    placeholder="Comentários adicionais sobre a visita..."
                    value={finalObservations}
                    onChange={(e) => setFinalObservations(e.target.value)}
                    className="min-h-[60px]"
                  />
                </div>
              </div>
            </div>

            {/* Supervisor Digital Signature */}
            <div className="touch-card mb-4 border-l-4 border-l-info">
              <div className="flex items-center gap-2 mb-3">
                <PenLine className="w-5 h-5 text-info" />
                <span className="font-semibold">Assinatura Digital *</span>
              </div>
              
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Nome Completo do Supervisor</Label>
                  <input
                    type="text"
                    value={supervisorSignature}
                    onChange={(e) => setSupervisorSignature(e.target.value)}
                    placeholder="Digite seu nome completo"
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground"
                  />
                </div>
                
                <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                  <Checkbox
                    id="signatureConfirm"
                    checked={signatureConfirmed}
                    onCheckedChange={(checked) => setSignatureConfirmed(checked as boolean)}
                  />
                  <Label htmlFor="signatureConfirm" className="cursor-pointer text-sm leading-relaxed">
                    Confirmo que todas as informações prestadas neste relatório são verdadeiras e 
                    assumo responsabilidade pela veracidade dos dados registrados.
                  </Label>
                </div>

                {supervisorSignature && signatureConfirmed && (
                  <div className="p-3 rounded-lg bg-success/10 border border-success/20">
                    <p className="text-sm text-success font-medium">
                      ✓ Assinado digitalmente por: {supervisorSignature}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date().toLocaleString('pt-BR')}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-auto space-y-3">
              <Button 
                variant="default" 
                className="w-full" 
                size="lg"
                disabled={!canFinalizeVisit()}
                onClick={handleConfirmVisit}
              >
                <CheckCircle className="w-5 h-5 mr-2" />
                Finalizar e Assinar Visita
              </Button>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => setStep('details')}
              >
                Editar Detalhes
              </Button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
