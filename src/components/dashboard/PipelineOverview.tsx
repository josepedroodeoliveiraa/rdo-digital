import { mockRDOs, pipelineLabels, pipelineColors } from '@/data/mockData';
import { PipelineStatus } from '@/types';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { analyzeRDORisks, countProjectsAtRisk, getHighestSeverity } from '@/lib/riskAnalysis';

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

  // Calculate risk counts per status
  const riskCountByStatus = pipelineOrder.reduce((acc, status) => {
    const rdosInStatus = mockRDOs.filter(rdo => rdo.status === status);
    acc[status] = countProjectsAtRisk(rdosInStatus);
    return acc;
  }, {} as Record<PipelineStatus, number>);

  // Get highest severity per status
  const severityByStatus = pipelineOrder.reduce((acc, status) => {
    const rdosInStatus = mockRDOs.filter(rdo => rdo.status === status);
    const allRisks = rdosInStatus.flatMap(rdo => analyzeRDORisks(rdo));
    acc[status] = getHighestSeverity(allRisks);
    return acc;
  }, {} as Record<PipelineStatus, 'warning' | 'error' | 'critical' | null>);

  const totalAtRisk = countProjectsAtRisk(mockRDOs);

  return (
    <section className="px-4 py-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="section-title">Pipeline de Obras</h2>
        {totalAtRisk > 0 && (
          <Link 
            to="/rdos?filter=at_risk"
            className="flex items-center gap-1.5 text-sm font-medium text-destructive hover:underline"
          >
            <AlertTriangle className="w-4 h-4" />
            {totalAtRisk} em risco
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {pipelineOrder.map((status) => {
          const riskCount = riskCountByStatus[status];
          const severity = severityByStatus[status];
          const hasRisk = riskCount > 0;

          return (
            <Link
              key={status}
              to={`/rdos?status=${status}`}
              className={cn(
                "touch-card flex flex-col items-center justify-center text-center hover:border-accent transition-colors relative",
                hasRisk && severity === 'critical' && "border-destructive border-2",
                hasRisk && severity === 'error' && "border-destructive/70 border-2",
                hasRisk && severity === 'warning' && "border-warning border-2"
              )}
            >
              {/* Risk Badge */}
              {hasRisk && (
                <div className={cn(
                  "absolute -top-2 -right-2 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white",
                  severity === 'critical' && "bg-destructive",
                  severity === 'error' && "bg-destructive/90",
                  severity === 'warning' && "bg-warning"
                )}>
                  {riskCount}
                </div>
              )}

              <div className={cn("pipeline-dot mb-2", pipelineColors[status])} />
              <span className="text-2xl font-bold text-foreground">{countByStatus[status]}</span>
              <span className="text-xs text-muted-foreground leading-tight mt-1">
                {pipelineLabels[status]}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
