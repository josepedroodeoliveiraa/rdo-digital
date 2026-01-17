import { mockRDOs, pipelineLabels, pipelineColors } from '@/data/mockData';
import { PipelineStatus } from '@/types';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';

const pipelineOrder: PipelineStatus[] = [
  'planning',
  'production',
  'transit',
  'execution',
  'pending',
  'finishing',
  'completed',
];

export function PipelineOverview() {
  const countByStatus = pipelineOrder.reduce((acc, status) => {
    acc[status] = mockRDOs.filter(rdo => rdo.status === status).length;
    return acc;
  }, {} as Record<PipelineStatus, number>);

  return (
    <section className="px-4 py-4">
      <h2 className="section-title mb-3">Pipeline de Obras</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {pipelineOrder.map((status) => (
          <Link
            key={status}
            to={`/rdos?status=${status}`}
            className="touch-card flex flex-col items-center justify-center text-center hover:border-accent transition-colors"
          >
            <div className={cn("pipeline-dot mb-2", pipelineColors[status])} />
            <span className="text-2xl font-bold text-foreground">{countByStatus[status]}</span>
            <span className="text-xs text-muted-foreground leading-tight mt-1">
              {pipelineLabels[status]}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
