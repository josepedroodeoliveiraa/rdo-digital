import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, Package, Wrench, Camera, Plus } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { mockRDOs } from '@/data/mockData';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useAuth } from '@/contexts/AuthContext';

export default function RequestNew() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const rdoId = searchParams.get('rdoId');
  const dailyRecordId = searchParams.get('dailyRecordId');
  
  const rdo = mockRDOs.find(r => r.id === rdoId);
  const dailyRecord = rdo?.dailyRecords.find(dr => dr.id === dailyRecordId);
  
  const isLeader = user?.role === 'leader';
  
  // Form state
  const [type, setType] = useState<'material' | 'tool'>('material');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState<string>('');
  const [urgency, setUrgency] = useState<string>('');
  const [impact, setImpact] = useState<string[]>([]);

  // Leaders must have Daily Log context
  if (isLeader && (!rdo || !dailyRecord)) {
    return (
      <AppLayout title="Nova Requisição">
        <div className="animate-fade-in px-4 py-8">
          <div className="touch-card text-center py-8 border-warning border-2">
            <AlertTriangle className="w-16 h-16 mx-auto mb-4 text-warning" />
            <h2 className="text-xl font-bold text-foreground mb-2">
              Contexto obrigatório
            </h2>
            <p className="text-muted-foreground mb-6">
              Requisições devem ser criadas a partir de um Registro Diário.
              Isso garante rastreabilidade e vinculação correta ao projeto.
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Here we would submit the request
    console.log({
      rdoId,
      dailyRecordId,
      type,
      description,
      quantity: parseInt(quantity),
      reason,
      urgency,
      impact
    });
    // Navigate back to daily record or requests list
    if (dailyRecord) {
      navigate(`/rdos/${rdoId}/daily-record/${dailyRecordId}`);
    } else {
      navigate('/requests');
    }
  };

  const toggleImpact = (value: string) => {
    setImpact(prev => 
      prev.includes(value) 
        ? prev.filter(i => i !== value)
        : [...prev, value]
    );
  };

  return (
    <AppLayout title="Nova Requisição">
      <div className="animate-fade-in">
        {/* Context Header */}
        {rdo && dailyRecord && (
          <div className="px-4 py-3 bg-accent/10 border-b border-accent/20">
            <Link 
              to={`/rdos/${rdo.id}/daily-record/${dailyRecord.id}`} 
              className="flex items-center gap-2 text-accent text-sm mb-1"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar ao Registro Diário
            </Link>
            <p className="font-bold text-foreground">{rdo.client}</p>
            <p className="text-sm text-muted-foreground">
              Registro: {format(new Date(dailyRecord.date), "dd/MM/yyyy", { locale: ptBR })}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="px-4 py-4 space-y-6">
          {/* Type Selection */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Tipo de Requisição</Label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setType('material')}
                className={cn(
                  "touch-card flex flex-col items-center gap-2 py-4 transition-all",
                  type === 'material' 
                    ? "border-accent border-2 bg-accent/5" 
                    : "border-border"
                )}
              >
                <Package className={cn(
                  "w-8 h-8",
                  type === 'material' ? "text-accent" : "text-muted-foreground"
                )} />
                <span className={cn(
                  "font-medium",
                  type === 'material' ? "text-accent" : "text-muted-foreground"
                )}>
                  Material
                </span>
              </button>
              <button
                type="button"
                onClick={() => setType('tool')}
                className={cn(
                  "touch-card flex flex-col items-center gap-2 py-4 transition-all",
                  type === 'tool' 
                    ? "border-accent border-2 bg-accent/5" 
                    : "border-border"
                )}
              >
                <Wrench className={cn(
                  "w-8 h-8",
                  type === 'tool' ? "text-accent" : "text-muted-foreground"
                )} />
                <span className={cn(
                  "font-medium",
                  type === 'tool' ? "text-accent" : "text-muted-foreground"
                )}>
                  Ferramenta
                </span>
              </button>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Descrição *</Label>
            <Textarea
              id="description"
              placeholder="Descreva o material ou ferramenta necessário..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="min-h-[100px]"
            />
          </div>

          {/* Quantity */}
          <div className="space-y-2">
            <Label htmlFor="quantity">Quantidade *</Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
            />
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label>Motivo *</Label>
            <Select value={reason} onValueChange={setReason} required>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o motivo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="missing">Faltante</SelectItem>
                <SelectItem value="lost">Perdido</SelectItem>
                <SelectItem value="damaged">Danificado</SelectItem>
                <SelectItem value="technical_adjustment">Ajuste Técnico</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Urgency */}
          <div className="space-y-3">
            <Label>Urgência *</Label>
            <RadioGroup value={urgency} onValueChange={setUrgency} className="space-y-2">
              <div className="flex items-center space-x-3 p-3 rounded-lg border border-border">
                <RadioGroupItem value="low" id="low" />
                <Label htmlFor="low" className="flex-1 cursor-pointer">
                  <span className="font-medium">Baixa</span>
                  <p className="text-sm text-muted-foreground">Pode aguardar até 5 dias úteis</p>
                </Label>
              </div>
              <div className="flex items-center space-x-3 p-3 rounded-lg border border-border">
                <RadioGroupItem value="medium" id="medium" />
                <Label htmlFor="medium" className="flex-1 cursor-pointer">
                  <span className="font-medium">Média</span>
                  <p className="text-sm text-muted-foreground">Necessário em até 3 dias úteis</p>
                </Label>
              </div>
              <div className="flex items-center space-x-3 p-3 rounded-lg border border-warning/50 bg-warning/5">
                <RadioGroupItem value="high" id="high" />
                <Label htmlFor="high" className="flex-1 cursor-pointer">
                  <span className="font-medium text-warning">Alta</span>
                  <p className="text-sm text-muted-foreground">Necessário em 24h</p>
                </Label>
              </div>
              <div className="flex items-center space-x-3 p-3 rounded-lg border border-destructive/50 bg-destructive/5">
                <RadioGroupItem value="critical" id="critical" />
                <Label htmlFor="critical" className="flex-1 cursor-pointer">
                  <span className="font-medium text-destructive">Crítica</span>
                  <p className="text-sm text-muted-foreground">Obra parada - Ação imediata</p>
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Impact */}
          <div className="space-y-3">
            <Label>Impacto (opcional)</Label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => toggleImpact('deadline')}
                className={cn(
                  "flex-1 py-3 px-4 rounded-lg border text-sm font-medium transition-all",
                  impact.includes('deadline')
                    ? "border-warning bg-warning/10 text-warning"
                    : "border-border text-muted-foreground"
                )}
              >
                Impacta Prazo
              </button>
              <button
                type="button"
                onClick={() => toggleImpact('cost')}
                className={cn(
                  "flex-1 py-3 px-4 rounded-lg border text-sm font-medium transition-all",
                  impact.includes('cost')
                    ? "border-destructive bg-destructive/10 text-destructive"
                    : "border-border text-muted-foreground"
                )}
              >
                Impacta Custo
              </button>
            </div>
          </div>

          {/* Photo Upload Placeholder */}
          <div className="space-y-2">
            <Label>Fotos (opcional)</Label>
            <button
              type="button"
              className="w-full py-8 border-2 border-dashed border-border rounded-lg flex flex-col items-center gap-2 text-muted-foreground hover:border-accent hover:text-accent transition-colors"
            >
              <Camera className="w-8 h-8" />
              <span className="text-sm">Adicionar fotos</span>
            </button>
          </div>

          {/* Submit */}
          <div className="pt-4 space-y-3">
            <Button 
              type="submit" 
              variant="accent" 
              className="w-full"
              disabled={!description || !reason || !urgency}
            >
              <Plus className="w-4 h-4 mr-2" />
              Criar Requisição
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              className="w-full"
              onClick={() => navigate(-1)}
            >
              Cancelar
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
