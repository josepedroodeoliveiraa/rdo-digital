import { AlertTriangle, Clock, XCircle, Check, Plus, Camera, Shield, FolderOpen, MapPin } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { mockAlerts, mockRDOs } from '@/data/mockData';
import { Alert, RDO } from '@/types';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const severityConfig: Record<Alert['severity'], { icon: typeof AlertTriangle; className: string; label: string }> = {
  warning: { icon: Clock, className: 'bg-warning/10 text-warning border-warning/20', label: 'Atenção' },
  error: { icon: AlertTriangle, className: 'bg-destructive/10 text-destructive border-destructive/20', label: 'Erro' },
  critical: { icon: XCircle, className: 'bg-destructive/10 text-destructive border-destructive/20', label: 'Crítico' },
};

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

// Get the action configuration for each alert type
function getAlertAction(alert: Alert, rdo: RDO | undefined): { 
  label: string; 
  icon: typeof Plus; 
  to: string; 
  variant: 'accent' | 'warning' | 'destructive' | 'outline';
} | null {
  if (!rdo || alert.acknowledged) return null;

  // Get the latest daily record ID if exists (for photo uploads)
  const latestRecord = rdo.dailyRecords[rdo.dailyRecords.length - 1];
  const recordParam = latestRecord ? `?recordId=${latestRecord.id}` : '';

  switch (alert.type) {
    case 'no_daily_record':
      return {
        label: 'Criar Registro Diário',
        icon: Plus,
        to: `/rdos/${rdo.id}/daily-record/new`,
        variant: 'accent',
      };
    case 'no_checkin':
      return {
        label: 'Fazer Check-in',
        icon: MapPin,
        to: `/checkin?rdoId=${rdo.id}`,
        variant: 'warning', // Warning variant for non-critical check-in
      };
    case 'no_epi_photos':
      return {
        label: 'Enviar Fotos de EPI',
        icon: Shield,
        to: `/rdos/${rdo.id}/photos/epi${recordParam}`,
        variant: 'warning',
      };
    case 'no_service_photos':
      return {
        label: 'Enviar Fotos do Serviço',
        icon: Camera,
        to: `/rdos/${rdo.id}/photos/service${recordParam}`,
        variant: 'warning',
      };
    case 'blocked':
      return {
        label: 'Ver Pendências',
        icon: FolderOpen,
        to: `/rdos/${rdo.id}`,
        variant: 'destructive',
      };
    case 'deadline_d7':
    case 'deadline_d3':
    case 'deadline_d1':
    case 'deadline_overdue':
    case 'deadline_escalated':
      return {
        label: 'Abrir Projeto',
        icon: FolderOpen,
        to: `/rdos/${rdo.id}`,
        variant: alert.type === 'deadline_overdue' || alert.type === 'deadline_escalated' ? 'destructive' : 'warning',
      };
    default:
      return null;
  }
}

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
            const action = getAlertAction(alert, rdo);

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
                      <Link 
                        to={`/rdos/${rdo.id}`}
                        className="text-sm text-accent hover:underline mt-1 inline-block"
                      >
                        {rdo.client} • {rdo.location.city}/{rdo.location.state}
                      </Link>
                    )}

                    {/* Action Button - Always visible for unacknowledged alerts */}
                    {action && (
                      <div className="mt-3">
                        <Link to={action.to}>
                          <Button 
                            variant={action.variant} 
                            size="sm" 
                            className="w-full sm:w-auto"
                          >
                            <action.icon className="w-4 h-4 mr-2" />
                            {action.label}
                          </Button>
                        </Link>
                      </div>
                    )}

                    <p className="text-xs text-muted-foreground mt-2">
                      {format(new Date(alert.createdAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                    </p>
                  </div>
                  {!alert.acknowledged && (
                    <Button variant="ghost" size="icon-sm" title="Marcar como lido">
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
