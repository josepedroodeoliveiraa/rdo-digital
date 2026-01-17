import { AlertTriangle, Clock, XCircle } from 'lucide-react';
import { mockAlerts, mockRDOs } from '@/data/mockData';
import { Alert } from '@/types';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';

const severityConfig: Record<Alert['severity'], { icon: typeof AlertTriangle; className: string }> = {
  warning: { icon: Clock, className: 'bg-warning/10 text-warning border-warning/20' },
  error: { icon: AlertTriangle, className: 'bg-destructive/10 text-destructive border-destructive/20' },
  critical: { icon: XCircle, className: 'bg-destructive/10 text-destructive border-destructive/20' },
};

export function AlertsPreview() {
  const unacknowledgedAlerts = mockAlerts.filter(a => !a.acknowledged).slice(0, 3);

  if (unacknowledgedAlerts.length === 0) {
    return null;
  }

  return (
    <section className="px-4 py-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="section-title">Alertas Ativos</h2>
        <Link to="/alerts" className="text-sm text-accent font-medium">
          Ver todos
        </Link>
      </div>
      <div className="space-y-2">
        {unacknowledgedAlerts.map((alert) => {
          const rdo = mockRDOs.find(r => r.id === alert.rdoId);
          const config = severityConfig[alert.severity];
          const Icon = config.icon;

          return (
            <Link
              key={alert.id}
              to={`/rdos/${alert.rdoId}`}
              className={cn(
                "touch-card flex items-start gap-3 border-l-4",
                config.className
              )}
            >
              <div className="mt-0.5">
                <Icon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground text-sm">{alert.message}</p>
                {rdo && (
                  <p className="text-xs text-muted-foreground mt-1 truncate">
                    {rdo.client}
                  </p>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
