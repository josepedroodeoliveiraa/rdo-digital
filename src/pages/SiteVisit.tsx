import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  MapPin, Camera, CheckCircle, XCircle, Loader2, 
  RefreshCw, Navigation, AlertTriangle, ClipboardCheck, Eye
} from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGeolocation, calculateDistance, formatDistance } from '@/hooks/useGeolocation';
import { useCamera } from '@/hooks/useCamera';
import { mockRDOs, currentUser } from '@/data/mockData';
import { RDO } from '@/types';
import { cn } from '@/lib/utils';

const VALID_RADIUS_METERS = 100;

type VisitPurpose = 'routine' | 'inspection' | 'issue_resolution' | 'client_meeting' | 'other';

const purposeLabels: Record<VisitPurpose, string> = {
  routine: 'Visita de Rotina',
  inspection: 'Inspeção de Qualidade',
  issue_resolution: 'Resolução de Problemas',
  client_meeting: 'Reunião com Cliente',
  other: 'Outro',
};

export default function SiteVisit() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rdoIdParam = searchParams.get('rdoId');
  const videoRef = useRef<HTMLVideoElement>(null);
  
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

  const handleConfirmVisit = () => {
    console.log('Site visit confirmed:', {
      rdoId: selectedRDO?.id,
      supervisorId: currentUser.id,
      supervisorName: currentUser.name,
      purpose,
      observations,
      issues: issues.split('\n').filter(i => i.trim()),
      recommendations: recommendations.split('\n').filter(r => r.trim()),
      ...checkInData,
    });
    navigate(`/rdos/${selectedRDO?.id}`);
  };

  return (
    <AppLayout title="Visita à Obra">
      <div className="animate-fade-in min-h-[calc(100vh-180px)] flex flex-col">
        
        {/* Info Banner */}
        <div className="px-4 py-3 bg-info/10 border-b border-info/20">
          <div className="flex items-start gap-2">
            <Eye className="w-5 h-5 text-info shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-info">Visita de Supervisor</p>
              <p className="text-muted-foreground">
                Check-in com GPS + foto = comprovação automática de presença
              </p>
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

            <h2 className="text-lg font-bold text-foreground mb-4">Relatório da Visita</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Sua presença foi comprovada. Complete o relatório abaixo.
            </p>

            <div className="space-y-4 flex-1">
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
                disabled={!purpose || !observations.trim()}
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
              <p className="text-sm text-muted-foreground mb-1">Observações:</p>
              <p className="text-foreground">{observations}</p>
            </div>

            <div className="mt-auto space-y-3">
              <Button 
                variant="accent" 
                className="w-full" 
                size="lg"
                onClick={handleConfirmVisit}
              >
                <CheckCircle className="w-5 h-5 mr-2" />
                Confirmar Visita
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
