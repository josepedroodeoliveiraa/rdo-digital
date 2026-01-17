import { useState } from 'react';
import { CheckCircle, AlertTriangle, XCircle, FileCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import { RDOValidationStatus } from '@/types';

interface ProjectValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (status: RDOValidationStatus, comment: string) => void;
  projectName: string;
  dailyRecordsCount: number;
}

export function ProjectValidationModal({
  isOpen,
  onClose,
  onSubmit,
  projectName,
  dailyRecordsCount
}: ProjectValidationModalProps) {
  const [status, setStatus] = useState<RDOValidationStatus | ''>('');
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (!status) {
      setError('Selecione um status de validação');
      return;
    }
    if (!comment.trim()) {
      setError('O comentário final é obrigatório');
      return;
    }
    if (comment.trim().length < 10) {
      setError('O comentário deve ter pelo menos 10 caracteres');
      return;
    }
    setError('');
    onSubmit(status, comment.trim());
  };

  const statusOptions = [
    {
      value: 'approved' as RDOValidationStatus,
      label: 'Aprovada',
      description: 'Projeto concluído conforme especificações',
      icon: CheckCircle,
      className: 'border-success/50 bg-success/5 data-[state=checked]:border-success data-[state=checked]:bg-success/10',
      iconClassName: 'text-success'
    },
    {
      value: 'approved_with_remarks' as RDOValidationStatus,
      label: 'Aprovada com Ressalvas',
      description: 'Projeto concluído com observações ou pendências menores',
      icon: AlertTriangle,
      className: 'border-warning/50 bg-warning/5 data-[state=checked]:border-warning data-[state=checked]:bg-warning/10',
      iconClassName: 'text-warning'
    },
    {
      value: 'rejected' as RDOValidationStatus,
      label: 'Reprovada',
      description: 'Projeto não atende às especificações ou requer correções',
      icon: XCircle,
      className: 'border-destructive/50 bg-destructive/5 data-[state=checked]:border-destructive data-[state=checked]:bg-destructive/10',
      iconClassName: 'text-destructive'
    }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-background rounded-2xl max-w-md w-full shadow-xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
              <FileCheck className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h2 className="font-bold text-foreground">Validação Final</h2>
              <p className="text-sm text-muted-foreground">Finalizar projeto</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} className="rounded-full w-8 h-8 p-0">
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-6">
          {/* Project Info */}
          <div className="bg-muted/50 rounded-lg p-3">
            <p className="font-semibold text-foreground">{projectName}</p>
            <p className="text-sm text-muted-foreground mt-1">
              {dailyRecordsCount} registro(s) diário(s)
            </p>
          </div>

          {/* Warning */}
          <div className="bg-warning/10 border border-warning/20 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-warning">Ação irreversível</p>
                <p className="text-muted-foreground mt-1">
                  Após a validação, todos os registros diários serão bloqueados e não poderão ser alterados.
                </p>
              </div>
            </div>
          </div>

          {/* Status Selection */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Status da Validação *</Label>
            <RadioGroup 
              value={status} 
              onValueChange={(value) => setStatus(value as RDOValidationStatus)}
              className="space-y-2"
            >
              {statusOptions.map((option) => (
                <div key={option.value} className={cn(
                  "flex items-start space-x-3 p-3 rounded-lg border-2 transition-all cursor-pointer",
                  option.className
                )}>
                  <RadioGroupItem value={option.value} id={option.value} className="mt-1" />
                  <Label htmlFor={option.value} className="flex-1 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <option.icon className={cn("w-4 h-4", option.iconClassName)} />
                      <span className="font-semibold">{option.label}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{option.description}</p>
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Comment */}
          <div className="space-y-2">
            <Label htmlFor="comment" className="text-base font-semibold">
              Comentário Final *
            </Label>
            <Textarea
              id="comment"
              placeholder="Descreva as observações finais sobre o projeto, qualidade do trabalho, pendências resolvidas, etc..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="min-h-[120px]"
            />
            <p className="text-xs text-muted-foreground">
              Mínimo de 10 caracteres. Este comentário ficará registrado permanentemente.
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
              <p className="text-sm text-destructive font-medium">{error}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border space-y-3">
          <Button 
            variant="accent" 
            className="w-full"
            onClick={handleSubmit}
            disabled={!status || !comment.trim()}
          >
            <FileCheck className="w-4 h-4 mr-2" />
            Confirmar Validação
          </Button>
          <Button 
            variant="outline" 
            className="w-full"
            onClick={onClose}
          >
            Cancelar
          </Button>
        </div>
      </div>
    </div>
  );
}
