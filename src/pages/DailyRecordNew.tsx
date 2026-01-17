import { useParams, useNavigate, Link, Navigate } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, Clock, Lock, Users, HardHat, FileText, PenLine, Camera } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { mockRDOs, currentUser } from '@/data/mockData';
import { format, isToday, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { canCreateDailyLog, getWorkTypeLabel, getRoleLabel } from '@/lib/permissions';

export default function DailyRecordNew() {
  const { id } = useParams();
  const navigate = useNavigate();
  const rdo = mockRDOs.find(r => r.id === id);
  
  // Check if a daily record already exists for today
  const todayRecord = rdo?.dailyRecords.find(record => isToday(parseISO(record.date)));
  
  // If today's record exists, redirect to it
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

  return (
    <AppLayout title="Novo Registro Diário">
      <div className="animate-fade-in">
        {/* Project Context Header */}
        <div className="px-4 py-3 bg-accent/10 border-b border-accent/20">
          <p className="text-xs text-accent font-semibold uppercase">Obra</p>
          <p className="font-bold text-foreground">{rdo.client}</p>
          <p className="text-sm text-muted-foreground">
            {rdo.location.city}/{rdo.location.state}
          </p>
        </div>

        <div className="px-4 py-4 space-y-4">
          {/* Today's Date */}
          <div className="touch-card">
            <div className="flex items-center gap-3">
              <Clock className="w-6 h-6 text-accent" />
              <div>
                <p className="text-sm text-muted-foreground">Data do Registro</p>
                <p className="font-semibold text-foreground capitalize">{today}</p>
              </div>
            </div>
          </div>

          {/* Daily Log Focus Areas */}
          <div className="touch-card border-accent border-2">
            <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
              <FileText className="w-5 h-5 text-accent" />
              Estrutura do Registro Diário
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              O registro diário foca na documentação da execução, segurança e serviços realizados.
            </p>
            
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 rounded-lg bg-warning/10 border border-warning/20">
                <HardHat className="w-5 h-5 text-warning shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-foreground text-sm">Evidência de Segurança (EPI)</p>
                  <p className="text-xs text-muted-foreground">Fotos obrigatórias da equipe com EPI</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3 p-3 rounded-lg bg-info/10 border border-info/20">
                <Camera className="w-5 h-5 text-info shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-foreground text-sm">Fotos do Serviço</p>
                  <p className="text-xs text-muted-foreground">Documentação visual da execução</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 border border-border">
                <FileText className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-foreground text-sm">Descrição dos Serviços</p>
                  <p className="text-xs text-muted-foreground">Detalhamento das atividades executadas</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3 p-3 rounded-lg bg-primary/10 border border-primary/20">
                <PenLine className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-foreground text-sm">Assinatura Digital</p>
                  <p className="text-xs text-muted-foreground">Assinatura obrigatória do responsável</p>
                </div>
              </div>
            </div>

            <Button variant="accent" className="w-full mt-4">
              <FileText className="w-4 h-4 mr-2" />
              Iniciar Registro Diário
            </Button>
          </div>

          {/* Back Button */}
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
    </AppLayout>
  );
}