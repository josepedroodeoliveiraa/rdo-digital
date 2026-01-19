import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  MapPin, Camera, CheckCircle, XCircle, Loader2, 
  RefreshCw, Navigation, AlertTriangle, ChevronDown, Eye,
  Lock, Shield
} from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { useGeolocation, calculateDistance, formatDistance } from '@/hooks/useGeolocation';
import { useCamera } from '@/hooks/useCamera';
import { mockRDOs } from '@/data/mockData';
import { RDO } from '@/types';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';

const VALID_RADIUS_METERS = 100; // 100 meters radius

export default function CheckIn() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  
  // Check if user is supervisor
  const isSupervisor = user?.role === 'supervisor' || user?.role === 'manager';
  
  const [selectedRDO, setSelectedRDO] = useState<RDO | null>(null);
  const [showRDOSelector, setShowRDOSelector] = useState(false);
  const [step, setStep] = useState<'select' | 'location' | 'photo' | 'confirm'>('select');
  const [checkInData, setCheckInData] = useState<{
    latitude: number;
    longitude: number;
    distance: number;
    photo: string;
    timestamp: Date;
  } | null>(null);

  const { 
    latitude, longitude, accuracy, error: geoError, loading: geoLoading, refresh: refreshLocation 
  } = useGeolocation();
  
  const { 
    photo, error: cameraError, isCapturing, startCamera, capturePhoto, stopCamera, clearPhoto 
  } = useCamera();

  // Filter active RDOs
  const activeRDOs = mockRDOs.filter(rdo => 
    rdo.status === 'execution' || rdo.status === 'pending'
  );

  // Calculate distance when location is available
  const distance = selectedRDO && latitude && longitude
    ? calculateDistance(
        latitude, 
        longitude, 
        selectedRDO.location.latitude, 
        selectedRDO.location.longitude
      )
    : null;

  const isWithinRadius = distance !== null && distance <= VALID_RADIUS_METERS;

  // Start camera when entering photo step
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
    setShowRDOSelector(false);
    setStep('location');
    refreshLocation();
  };

  const handleCapturePhoto = () => {
    const capturedPhoto = capturePhoto();
    if (capturedPhoto && latitude && longitude && distance !== null) {
      setCheckInData({
        latitude,
        longitude,
        distance,
        photo: capturedPhoto,
        timestamp: new Date(),
      });
      stopCamera();
      setStep('confirm');
    }
  };

  const handleConfirmCheckIn = () => {
    // Here you would save the check-in to the database
    console.log('Check-in confirmed:', {
      rdoId: selectedRDO?.id,
      ...checkInData,
    });
    navigate(`/rdos/${selectedRDO?.id}`);
  };

  const handleRetakePhoto = () => {
    clearPhoto();
    setStep('photo');
  };

  return (
    <AppLayout title="Check-in">
      <div className="animate-fade-in min-h-[calc(100vh-180px)] flex flex-col">
        
        {/* Supervisor MUST use Site Visit - Full page redirect */}
        {isSupervisor && (
          <div className="flex-1 px-4 py-8 flex flex-col">
            <div className="text-center mb-6">
              <div className="w-20 h-20 rounded-full bg-info/10 flex items-center justify-center mx-auto mb-4">
                <Shield className="w-10 h-10 text-info" />
              </div>
              <h2 className="text-xl font-bold text-foreground mb-2">Check-in de Supervisor</h2>
              <p className="text-muted-foreground">
                Como Supervisor, seu check-in é vinculado a uma Visita à Obra
              </p>
            </div>

            <div className="touch-card border-l-4 border-l-info mb-6">
              <div className="flex items-start gap-3">
                <Eye className="w-5 h-5 text-info shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-foreground mb-2">Regras de Check-in do Supervisor</p>
                  <ul className="text-sm text-muted-foreground space-y-2">
                    <li className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-success shrink-0 mt-0.5" />
                      <span>Check-in obrigatório no local (GPS validado)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-success shrink-0 mt-0.5" />
                      <span>Cada check-in gera automaticamente um Relatório de Visita</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-success shrink-0 mt-0.5" />
                      <span>Registro separado do Diário de Obra da equipe</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-success shrink-0 mt-0.5" />
                      <span>Verificação obrigatória de EPI e Andaimes</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="touch-card bg-muted/30 mb-6">
              <div className="flex items-start gap-3">
                <Lock className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-foreground mb-1">Check-in Regular Bloqueado</p>
                  <p className="text-sm text-muted-foreground">
                    Supervisores não podem realizar check-in sem criar um Relatório de Visita. 
                    Esta regra garante rastreabilidade e conformidade das visitas.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-auto space-y-3">
              <Link to="/site-visit" className="block">
                <Button variant="default" className="w-full" size="lg">
                  <Eye className="w-5 h-5 mr-2" />
                  Iniciar Visita à Obra
                </Button>
              </Link>
              <Link to="/" className="block">
                <Button variant="outline" className="w-full">
                  Voltar ao Início
                </Button>
              </Link>
            </div>
          </div>
        )}
        
        {/* Regular Team Member Check-in Flow */}
        {!isSupervisor && step === 'select' && (
          <div className="flex-1 px-4 py-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-4">
                <MapPin className="w-8 h-8 text-accent" />
              </div>
              <h2 className="text-xl font-bold text-foreground mb-2">Check-in na Obra</h2>
              <p className="text-muted-foreground">
                Selecione a obra para registrar sua presença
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

        {/* Step 2: Location Validation - Team members only */}
        {!isSupervisor && step === 'location' && selectedRDO && (
          <div className="flex-1 px-4 py-6 flex flex-col">
            <div className="text-center mb-6">
              <h2 className="text-lg font-bold text-foreground mb-1">{selectedRDO.client}</h2>
              <p className="text-sm text-muted-foreground">{selectedRDO.location.address}</p>
            </div>

            {/* Location Status Card */}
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
                  <Loader2 className="w-6 h-6 animate-spin text-accent" />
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
                    <Navigation className="w-5 h-5 text-accent" />
                    <div>
                      <p className="text-sm text-muted-foreground">Coordenadas</p>
                      <p className="font-mono text-sm">
                        {latitude.toFixed(6)}, {longitude.toFixed(6)}
                      </p>
                    </div>
                  </div>

                  {accuracy && (
                    <div className="flex items-center gap-3">
                      <MapPin className="w-5 h-5 text-accent" />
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

            {/* Action Button */}
            <div className="mt-auto space-y-3">
              {!isWithinRadius && latitude && longitude && (
                <p className="text-center text-sm text-muted-foreground">
                  Você precisa estar dentro de {formatDistance(VALID_RADIUS_METERS)} da obra para fazer check-in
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

        {/* Step 3: Photo Capture - Team members only */}
        {!isSupervisor && step === 'photo' && (
          <div className="flex-1 flex flex-col bg-black">
            <div className="relative flex-1">
              <video 
                ref={videoRef}
                autoPlay 
                playsInline 
                muted
                className="w-full h-full object-cover"
              />
              
              {/* Camera overlay */}
              <div className="absolute inset-0 pointer-events-none">
                {/* Timestamp preview */}
                <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-sm p-3">
                  {new Date().toLocaleString('pt-BR')}
                </div>
                
                {/* Guide frame */}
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

            {/* Capture Button */}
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
                  className="w-20 h-20 rounded-full bg-white flex items-center justify-center disabled:opacity-50"
                >
                  <div className="w-16 h-16 rounded-full border-4 border-black" />
                </button>
                
                <div className="w-12" /> {/* Spacer */}
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Confirmation - Team members only */}
        {!isSupervisor && step === 'confirm' && checkInData && selectedRDO && (
          <div className="flex-1 px-4 py-6 flex flex-col">
            <div className="text-center mb-6">
              <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-success" />
              </div>
              <h2 className="text-xl font-bold text-foreground mb-2">Confirmar Check-in</h2>
              <p className="text-muted-foreground">{selectedRDO.client}</p>
            </div>

            {/* Photo Preview */}
            <div className="touch-card mb-4 p-0 overflow-hidden">
              <img 
                src={checkInData.photo} 
                alt="Foto do check-in"
                className="w-full aspect-video object-cover"
              />
            </div>

            {/* Check-in Details */}
            <div className="touch-card mb-6 space-y-3">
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
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Distância da obra</span>
                <span className="font-medium text-success">
                  {formatDistance(checkInData.distance)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Coordenadas</span>
                <span className="font-mono text-sm">
                  {checkInData.latitude.toFixed(4)}, {checkInData.longitude.toFixed(4)}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-auto space-y-3">
              <Button 
                variant="accent" 
                className="w-full" 
                size="lg"
                onClick={handleConfirmCheckIn}
              >
                <CheckCircle className="w-5 h-5 mr-2" />
                Confirmar Check-in
              </Button>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={handleRetakePhoto}
              >
                <Camera className="w-5 h-5 mr-2" />
                Tirar Nova Foto
              </Button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
