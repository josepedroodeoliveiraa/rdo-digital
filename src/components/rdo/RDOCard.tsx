import { MapPin, Calendar, Users, ChevronRight, AlertTriangle, Clock, Shield, Camera, Construction, CheckCircle, Eye, X } from 'lucide-react';
import { RDO } from '@/types';
import { pipelineLabels, pipelineColors, mockAlerts } from '@/data/mockData';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { analyzeRDORisks, getHighestSeverity, RiskType } from '@/lib/riskAnalysis';
import { getScaffoldStatusDisplay } from '@/lib/scaffoldValidation';

interface RDOCardProps {
  rdo: RDO;
}

const riskIcons: Partial<Record<RiskType, typeof Clock>> = {
  no_daily_record_today: Clock,
  no_epi_photos: Shield,
  no_service_photos: Camera,
  deadline_overdue: AlertTriangle,
  deadline_d1: AlertTriangle,
  deadline_d3: AlertTriangle,
  deadline_d7: AlertTriangle,
};

const scaffoldIcons = {
  clock: Clock,
  eye: Eye,
  check: CheckCircle,
  x: X,
};

export function RDOCard({ rdo }: RDOCardProps) {
  const alerts = mockAlerts.filter(a => a.rdoId === rdo.id && !a.acknowledged);
  const risks = analyzeRDORisks(rdo);
  const highestSeverity = getHighestSeverity(risks);
  const hasRisks = risks.length > 0;
  const workTypeLabel = rdo.workType === 'own_team' ? 'Equipe Própria' : 'Terceirizada';
  const scaffoldStatus = getScaffoldStatusDisplay(rdo);

  return (
    <Link
      to={`/rdos/${rdo.id}`}
      className={cn(
        "touch-card flex items-start gap-3 relative",
        hasRisks && highestSeverity === 'critical' && "border-l-4 border-l-destructive",
        hasRisks && highestSeverity === 'error' && "border-l-4 border-l-destructive/80",
        hasRisks && highestSeverity === 'warning' && "border-l-4 border-l-warning",
        !hasRisks && alerts.length > 0 && "border-l-4 border-l-muted"
      )}
    >
      {/* Risk indicator in corner */}
      {hasRisks && (
        <div className={cn(
          "absolute top-2 right-2 flex items-center gap-1",
          highestSeverity === 'critical' && "text-destructive",
          highestSeverity === 'error' && "text-destructive/90",
          highestSeverity === 'warning' && "text-warning"
        )}>
          <AlertTriangle className="w-4 h-4 alert-pulse" />
          <span className="text-xs font-semibold">{risks.length}</span>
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
        
        {/* Risk badges */}
        {hasRisks && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {risks.slice(0, 3).map((risk) => {
              const Icon = riskIcons[risk.type] || AlertTriangle;
              return (
                <span 
                  key={risk.type}
                  className={cn(
                    "inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium",
                    risk.severity === 'critical' && "bg-destructive/10 text-destructive",
                    risk.severity === 'error' && "bg-destructive/10 text-destructive/90",
                    risk.severity === 'warning' && "bg-warning/10 text-warning"
                  )}
                >
                  <Icon className="w-3 h-3" />
                  {risk.label}
                </span>
              );
            })}
            {risks.length > 3 && (
              <span className="text-[10px] text-muted-foreground px-2 py-0.5">
                +{risks.length - 3}
              </span>
            )}
          </div>
        )}
        
        {/* Scaffold Validation Status */}
        {scaffoldStatus && (
          <div className={cn(
            "flex items-center gap-2 px-2 py-1.5 rounded-md border mb-2",
            scaffoldStatus.color === 'pending' && "bg-muted/50 border-muted text-muted-foreground",
            scaffoldStatus.color === 'warning' && "bg-warning/10 border-warning/30 text-warning",
            scaffoldStatus.color === 'success' && "bg-success/10 border-success/30 text-success",
            scaffoldStatus.color === 'error' && "bg-destructive/10 border-destructive/30 text-destructive"
          )}>
            <Construction className="w-3.5 h-3.5 shrink-0" />
            {(() => {
              const Icon = scaffoldIcons[scaffoldStatus.icon];
              return <Icon className="w-3 h-3 shrink-0" />;
            })()}
            <div className="flex-1 min-w-0">
              <span className="text-xs font-medium">{scaffoldStatus.label}</span>
              {scaffoldStatus.responsibleName && scaffoldStatus.lastDate && (
                <span className="text-[10px] opacity-75 ml-1">
                  • {format(new Date(scaffoldStatus.lastDate), "dd/MM", { locale: ptBR })} por {scaffoldStatus.responsibleName.split(' ')[0]}
                </span>
              )}
            </div>
          </div>
        )}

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
