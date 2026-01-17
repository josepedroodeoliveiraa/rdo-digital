import { MapPin, Calendar, Users, ChevronRight, AlertTriangle } from 'lucide-react';
import { RDO } from '@/types';
import { pipelineLabels, pipelineColors, mockAlerts } from '@/data/mockData';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface RDOCardProps {
  rdo: RDO;
}

export function RDOCard({ rdo }: RDOCardProps) {
  const alerts = mockAlerts.filter(a => a.rdoId === rdo.id && !a.acknowledged);
  const hasAlerts = alerts.length > 0;
  const workTypeLabel = rdo.workType === 'own_team' ? 'Equipe Própria' : 'Terceirizada';

  return (
    <Link
      to={`/rdos/${rdo.id}`}
      className={cn(
        "touch-card flex items-start gap-3 relative",
        hasAlerts && "border-l-4 border-l-warning"
      )}
    >
      {hasAlerts && (
        <div className="absolute top-3 right-3">
          <AlertTriangle className="w-5 h-5 text-warning alert-pulse" />
        </div>
      )}
      
      <div className={cn("w-2 self-stretch rounded-full", pipelineColors[rdo.status])} />
      
      <div className="flex-1 min-w-0 pr-8">
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <span className={cn(
            "status-badge text-white",
            pipelineColors[rdo.status]
          )}>
            {pipelineLabels[rdo.status]}
          </span>
          <span className="status-badge bg-secondary text-secondary-foreground">
            {workTypeLabel}
          </span>
        </div>
        
        <h3 className="font-semibold text-foreground mb-1">{rdo.client}</h3>
        <p className="text-sm text-muted-foreground mb-2 line-clamp-1">{rdo.contractObject}</p>
        
        <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
          <span className="flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5" />
            {rdo.location.city}/{rdo.location.state}
          </span>
          <span className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            {format(new Date(rdo.startDate), "dd/MM", { locale: ptBR })} - {format(new Date(rdo.endDate), "dd/MM", { locale: ptBR })}
          </span>
          <span className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {rdo.dailyRecords.length} registros
          </span>
        </div>
      </div>
      
      <ChevronRight className="w-5 h-5 text-muted-foreground self-center" />
    </Link>
  );
}
