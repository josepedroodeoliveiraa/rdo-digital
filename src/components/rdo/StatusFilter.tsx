import { PipelineStatus } from '@/types';
import { pipelineLabels, pipelineColors } from '@/data/mockData';
import { cn } from '@/lib/utils';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

const allStatuses: (PipelineStatus | 'all')[] = [
  'all',
  'planning',
  'production',
  'transit',
  'execution',
  'pending',
  'finishing',
  'completed',
];

interface StatusFilterProps {
  value: PipelineStatus | 'all';
  onChange: (status: PipelineStatus | 'all') => void;
}

export function StatusFilter({ value, onChange }: StatusFilterProps) {
  return (
    <ScrollArea className="w-full whitespace-nowrap">
      <div className="flex gap-2 px-4 py-3">
        {allStatuses.map((status) => {
          const isActive = value === status;
          const label = status === 'all' ? 'Todas' : pipelineLabels[status];
          
          return (
            <button
              key={status}
              onClick={() => onChange(status)}
              className={cn(
                "inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap",
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              )}
            >
              {status !== 'all' && (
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
