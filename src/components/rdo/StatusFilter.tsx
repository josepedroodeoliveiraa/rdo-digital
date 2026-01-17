import { PipelineStatus } from '@/types';
import { pipelineLabels, pipelineColors, mockRDOs } from '@/data/mockData';
import { cn } from '@/lib/utils';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { AlertTriangle } from 'lucide-react';
import { countProjectsAtRisk } from '@/lib/riskAnalysis';

const allStatuses: (PipelineStatus | 'all' | 'at_risk')[] = [
  'all',
  'at_risk',
  'planning',
  'production',
  'transit',
  'execution',
  'pending',
  'finishing',
  'completed',
];

interface StatusFilterProps {
  value: PipelineStatus | 'all' | 'at_risk';
  onChange: (status: PipelineStatus | 'all' | 'at_risk') => void;
}

export function StatusFilter({ value, onChange }: StatusFilterProps) {
  const atRiskCount = countProjectsAtRisk(mockRDOs);

  return (
    <ScrollArea className="w-full whitespace-nowrap">
      <div className="flex gap-2 px-4 py-3">
        {allStatuses.map((status) => {
          const isActive = value === status;
          const isAtRisk = status === 'at_risk';
          const label = status === 'all' 
            ? 'Todas' 
            : status === 'at_risk' 
              ? `Em Risco (${atRiskCount})`
              : pipelineLabels[status];
          
          return (
            <button
              key={status}
              onClick={() => onChange(status)}
              className={cn(
                "inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap",
                isActive && !isAtRisk && "bg-primary text-primary-foreground shadow-sm",
                isActive && isAtRisk && "bg-destructive text-destructive-foreground shadow-sm",
                !isActive && isAtRisk && atRiskCount > 0 && "bg-destructive/10 text-destructive hover:bg-destructive/20 border border-destructive/30",
                !isActive && !isAtRisk && "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              )}
            >
              {isAtRisk && <AlertTriangle className="w-3.5 h-3.5" />}
              {status !== 'all' && status !== 'at_risk' && (
                <div className={cn("w-2 h-2 rounded-full", pipelineColors[status])} />
              )}
              {label}
            </button>
          );
        })}
      </div>
      <ScrollBar orientation="horizontal" className="invisible" />
    </ScrollArea>
  );
}
