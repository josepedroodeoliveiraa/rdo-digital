import { MapPin, Calendar, ChevronRight } from 'lucide-react';
import { mockRDOs, pipelineLabels, pipelineColors } from '@/data/mockData';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function RecentRDOs() {
  const activeRDOs = mockRDOs
    .filter(rdo => rdo.status !== 'completed')
    .slice(0, 4);

  return (
    <section className="px-4 py-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="section-title">Obras Ativas</h2>
        <Link to="/rdos" className="text-sm text-accent font-medium">
          Ver todas
        </Link>
      </div>
      <div className="space-y-3">
        {activeRDOs.map((rdo) => (
          <Link
            key={rdo.id}
            to={`/rdos/${rdo.id}`}
            className="touch-card flex items-center gap-4"
          >
            <div className={cn("w-2 h-full min-h-[60px] rounded-full", pipelineColors[rdo.status])} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className={cn(
                  "status-badge text-white",
                  pipelineColors[rdo.status]
                )}>
                  {pipelineLabels[rdo.status]}
                </span>
              </div>
              <h3 className="font-semibold text-foreground truncate">{rdo.client}</h3>
              <div className="flex items-center gap-4 mt-1.5 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {rdo.location.city}/{rdo.location.state}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {format(new Date(rdo.endDate), "dd MMM", { locale: ptBR })}
                </span>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </Link>
        ))}
      </div>
    </section>
  );
}
