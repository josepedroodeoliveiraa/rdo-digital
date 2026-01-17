import { useParams, useNavigate, Link, Navigate } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, MapPin, Clock, Calendar } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { mockRDOs } from '@/data/mockData';
import { format, isToday, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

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

  // Check if project allows daily records
  const canCreateRecord = rdo.status === 'execution' || rdo.status === 'pending';

  if (!canCreateRecord) {
    return (
      <AppLayout title="Registro Diário">
        <div className="animate-fade-in px-4 py-8">
          <div className="touch-card text-center py-8 border-warning border-2">
            <AlertTriangle className="w-16 h-16 mx-auto mb-4 text-warning" />
            <h2 className="text-xl font-bold text-foreground mb-2">
              Obra não permite registros
            </h2>
            <p className="text-muted-foreground mb-2">
              <strong>{rdo.client}</strong>
            </p>
            <p className="text-muted-foreground mb-6">
              Registros diários só podem ser criados para obras em execução ou com pendências.
            </p>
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

          {/* Check-in Required First */}
          <div className="touch-card border-accent border-2">
            <h3 className="font-semibold text-foreground mb-3">1. Check-in Obrigatório</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Antes de criar o registro diário, é necessário realizar o check-in no local da obra.
            </p>
            <Link to={`/checkin?rdoId=${rdo.id}`}>
              <Button variant="accent" className="w-full">
                <MapPin className="w-4 h-4 mr-2" />
                Realizar Check-in
              </Button>
            </Link>
          </div>

          {/* Info about required items */}
          <div className="touch-card bg-muted/30">
            <h4 className="font-semibold text-foreground mb-2">Itens Obrigatórios</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-accent" />
                Check-in com GPS e foto
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-accent" />
                Fotos de EPI da equipe
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-accent" />
                Fotos do serviço executado
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-accent" />
                Descrição dos serviços
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-accent" />
                Assinatura digital
              </li>
            </ul>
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