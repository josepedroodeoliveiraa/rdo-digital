import { useState, useRef } from 'react';
import { 
  Construction, Camera, CheckCircle, XCircle, AlertTriangle, 
  ImagePlus, Trash2, Shield, X, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { ScaffoldValidationStatus } from '@/types';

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

interface ScaffoldValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    status: ScaffoldValidationStatus;
    photo: string;
    checklist: ScaffoldChecklist;
    rejectionReason?: string;
  }) => void;
  currentStatus?: ScaffoldValidationStatus;
  supervisorName: string;
}

export function ScaffoldValidationModal({
  isOpen,
  onClose,
  onSubmit,
  currentStatus,
  supervisorName,
}: ScaffoldValidationModalProps) {
  const [photo, setPhoto] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [checklist, setChecklist] = useState<ScaffoldChecklist>({
    structureAssembled: false,
    guardrails: false,
    toeBoards: false,
    safeAccess: false,
  });
  const [approval, setApproval] = useState<'approved' | 'rejected' | 'pending'>('pending');
  const [rejectionReason, setRejectionReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  if (!isOpen) return null;

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setShowCamera(true);
    } catch (error) {
      console.error('Error accessing camera:', error);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setShowCamera(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(0, canvas.height - 40, canvas.width, 40);
        ctx.fillStyle = 'white';
        ctx.font = '14px sans-serif';
        ctx.fillText(`Andaime - ${new Date().toLocaleString('pt-BR')}`, 10, canvas.height - 15);
        const photoData = canvas.toDataURL('image/jpeg', 0.8);
        setPhoto(photoData);
        stopCamera();
      }
    }
  };

  const handleChecklistChange = (key: keyof ScaffoldChecklist, value: boolean) => {
    setChecklist(prev => ({ ...prev, [key]: value }));
  };

  const allChecklistComplete = Object.values(checklist).every(Boolean);

  const canSubmit = () => {
    if (!photo) return false;
    if (approval === 'pending') return false;
    if (approval === 'rejected' && !rejectionReason.trim()) return false;
    return true;
  };

  const handleSubmit = () => {
    if (!canSubmit() || !photo) return;
    
    setIsSubmitting(true);
    
    const status: ScaffoldValidationStatus = approval === 'approved' 
      ? 'onsite_approved' 
      : 'rejected';
    
    onSubmit({
      status,
      photo,
      checklist,
      rejectionReason: approval === 'rejected' ? rejectionReason : undefined,
    });
    
    setIsSubmitting(false);
    onClose();
  };

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={handleClose}
      />
      
      {/* Modal */}
      <div className="relative w-full max-w-lg mx-4 max-h-[90vh] bg-background rounded-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 border-b border-border flex items-center justify-between bg-muted/30">
          <div className="flex items-center gap-2">
            <Construction className="w-5 h-5 text-info" />
            <h2 className="font-bold text-lg text-foreground">Validação de Andaime</h2>
          </div>
          <Button variant="ghost" size="icon" onClick={handleClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>
        
        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Info Banner */}
          <div className="p-3 rounded-lg bg-info/10 border border-info/20">
            <div className="flex items-start gap-2">
              <Shield className="w-5 h-5 text-info shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-info">Validação de Supervisor</p>
                <p className="text-muted-foreground text-xs mt-1">
                  A validação do andaime é obrigatória para registrar trabalho em altura. 
                  Esta aprovação será vinculada ao seu nome.
                </p>
              </div>
            </div>
          </div>

          {/* Photo Section */}
          <div className={cn(
            "touch-card border-l-4",
            photo ? "border-l-success" : "border-l-destructive"
          )}>
            <div className="flex items-center justify-between mb-3">
              <span className="font-semibold">Foto do Andaime *</span>
              <span className={cn(
                "text-xs font-bold px-2 py-1 rounded",
                photo ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"
              )}>
                {photo ? "FOTO ✓" : "OBRIGATÓRIA"}
              </span>
            </div>

            {showCamera ? (
              <div className="relative rounded-lg overflow-hidden bg-black">
                <video 
                  ref={videoRef}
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
                    onClick={stopCamera}
                  >
                    <XCircle className="w-6 h-6" />
                  </Button>
                  <Button 
                    variant="accent"
                    onClick={capturePhoto}
                    className="px-6"
                  >
                    <Camera className="w-5 h-5 mr-2" />
                    Capturar
                  </Button>
                </div>
              </div>
            ) : photo ? (
              <div className="relative">
                <img 
                  src={photo} 
                  alt="Foto Andaime" 
                  className="w-full aspect-video object-cover rounded-lg"
                />
                <Button
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2"
                  onClick={() => setPhoto(null)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <Button 
                variant="outline" 
                className="w-full"
                onClick={startCamera}
              >
                <ImagePlus className="w-5 h-5 mr-2" />
                Tirar foto do andaime
              </Button>
            )}
          </div>

          {/* Checklist */}
          <div className="touch-card">
            <div className="flex items-center justify-between mb-3">
              <p className="font-semibold">Checklist de Segurança</p>
              {allChecklistComplete && (
                <span className="text-xs bg-success/20 text-success px-2 py-0.5 rounded font-medium">
                  COMPLETO ✓
                </span>
              )}
            </div>
            <div className="space-y-3">
              {scaffoldItems.map(({ key, label }) => (
                <div key={key} className="flex items-center gap-3">
                  <Checkbox
                    id={`scaffold-${key}`}
                    checked={checklist[key]}
                    onCheckedChange={(checked) => handleChecklistChange(key, checked as boolean)}
                  />
                  <Label htmlFor={`scaffold-${key}`} className="cursor-pointer text-sm">{label}</Label>
                </div>
              ))}
            </div>
          </div>

          {/* Approval Section */}
          {photo && (
            <div className="touch-card border-2 border-primary">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="w-5 h-5 text-primary" />
                <span className="font-semibold">Decisão do Supervisor</span>
              </div>
              
              <div className="flex gap-3 mb-3">
                <Button
                  variant={approval === 'approved' ? "default" : "outline"}
                  className={cn("flex-1", approval === 'approved' && "bg-success hover:bg-success/90")}
                  onClick={() => setApproval('approved')}
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Aprovar
                </Button>
                <Button
                  variant={approval === 'rejected' ? "destructive" : "outline"}
                  className="flex-1"
                  onClick={() => setApproval('rejected')}
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Rejeitar
                </Button>
              </div>

              {approval === 'rejected' && (
                <div className="space-y-2">
                  <Label>Motivo da Rejeição *</Label>
                  <Textarea
                    placeholder="Descreva o motivo da rejeição (ex: guarda-corpo não instalado)..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="min-h-[80px]"
                  />
                </div>
              )}

              {approval === 'approved' && (
                <div className="p-3 rounded-lg bg-success/10 border border-success/20">
                  <p className="text-sm text-success font-medium flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    Aprovado por: {supervisorName}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date().toLocaleString('pt-BR')}
                  </p>
                  {!allChecklistComplete && (
                    <div className="mt-2 p-2 rounded bg-warning/10 border border-warning/20">
                      <p className="text-xs text-warning font-medium flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        Atenção: checklist incompleto
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        
        {/* Footer */}
        <div className="px-4 py-3 border-t border-border bg-muted/30 space-y-2">
          <Button 
            variant="default" 
            className="w-full" 
            size="lg"
            disabled={!canSubmit() || isSubmitting}
            onClick={handleSubmit}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Salvando...
              </>
            ) : (
              <>
                <CheckCircle className="w-5 h-5 mr-2" />
                Confirmar Validação
              </>
            )}
          </Button>
          <Button 
            variant="outline" 
            className="w-full"
            onClick={handleClose}
          >
            Cancelar
          </Button>
        </div>
      </div>
    </div>
  );
}
