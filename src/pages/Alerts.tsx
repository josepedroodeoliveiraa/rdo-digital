import { AlertTriangle, Clock, XCircle, Check, Plus } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { mockAlerts, mockRDOs } from '@/data/mockData';
import { Alert } from '@/types';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const severityConfig: Record<Alert['severity'], { icon: typeof AlertTriangle; className: string; label: string }> = {
  warning: { icon: Clock, className: 'bg-warning/10 text-warning border-warning/20', label: 'Atenção' },
  error: { icon: AlertTriangle, className: 'bg-destructive/10 text-destructive border-destructive/20', label: 'Erro' },
  critical: { icon: XCircle, className: 'bg-destructive/10 text-destructive border-destructive/20', label: 'Crítico' },
};

// Alert types that can trigger daily record creation
const dailyRecordAlerts: Alert['type'][] = ['no_daily_record', 'no_checkin', 'no_epi_photos', 'no_service_photos'];

const alertTypeLabels: Record<Alert['type'], string> = {
  no_daily_record: 'Sem Registro Diário',
  no_checkin: 'Sem Check-in',
  no_epi_photos: 'Sem Fotos de EPI',
  no_service_photos: 'Sem Fotos do Serviço',
  blocked: 'Obra Bloqueada',
  deadline_d7: 'Prazo D-7',
  deadline_d3: 'Prazo D-3',
  deadline_d1: 'Prazo D-1',
  deadline_overdue: 'Prazo Vencido',
  deadline_escalated: 'Escalonado para Gestor',
};

export default function Alerts() {
  const sortedAlerts = [...mockAlerts].sort((a, b) => {
    const severityOrder = { critical: 0, error: 1, warning: 2 };
    if (a.acknowledged !== b.acknowledged) return a.acknowledged ? 1 : -1;
    return severityOrder[a.severity] - severityOrder[b.severity];
  });

  const unacknowledgedCount = sortedAlerts.filter(a => !a.acknowledged).length;

  return (
    <AppLayout title="Alertas">
      <div className="animate-fade-in">
        {/* Summary */}
        <div className="px-4 py-4 bg-card border-b border-border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold text-foreground">{unacknowledgedCount}</p>
              <p className="text-sm text-muted-foreground">alertas pendentes</p>
            </div>
            {unacknowledgedCount > 0 && (
              <Button variant="outline" size="sm">
                <Check className="w-4 h-4 mr-2" />
                Marcar todos como lidos
              </Button>
            )}
          </div>
        </div>

        {/* Alert List */}
        <div className="px-4 py-4 space-y-3">
          {sortedAlerts.map((alert) => {
            const rdo = mockRDOs.find(r => r.id === alert.rdoId);
            const config = severityConfig[alert.severity];
            const Icon = config.icon;

            return (
              <div
                key={alert.id}
                className={cn(
                  "touch-card border-l-4",
                  config.className,
                  alert.acknowledged && "opacity-60"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-xs font-semibold uppercase">
                        {config.label}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {alertTypeLabels[alert.type]}
                      </span>
                    </div>
                    <p className="font-medium text-foreground">{alert.message}</p>
                    {rdo && (
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <Link 
                          to={`/rdos/${rdo.id}`}
                          className="text-sm text-accent hover:underline"
                        >
                          {rdo.client}
                        </Link>
                        {dailyRecordAlerts.includes(alert.type) && !alert.acknowledged && (
                          <Link to={`/rdos/${rdo.id}/daily-record/new`}>
                            <Button variant="accent" size="sm" className="h-6 text-xs">
                              <Plus className="w-3 h-3 mr-1" />
                              Criar Registro
                            </Button>
                          </Link>
                        )}
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground mt-2">
                      {format(new Date(alert.createdAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                    </p>
                  </div>
                  {!alert.acknowledged && (
                    <Button variant="ghost" size="icon-sm">
                      <Check className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}

          {sortedAlerts.length === 0 && (
            <div className="text-center py-12">
              <Check className="w-16 h-16 mx-auto mb-4 text-success" />
              <p className="text-lg font-semibold text-foreground">Tudo em dia!</p>
              <p className="text-muted-foreground">Nenhum alerta no momento</p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
