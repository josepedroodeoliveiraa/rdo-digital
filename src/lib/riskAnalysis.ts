import { RDO } from '@/types';
import { differenceInDays, isToday, parseISO, startOfDay } from 'date-fns';

export type RiskType = 
  | 'no_daily_record_today'
  | 'no_epi_photos'
  | 'no_service_photos'
  | 'deadline_d7'
  | 'deadline_d3'
  | 'deadline_d1'
  | 'deadline_overdue';

export interface RiskIndicator {
  type: RiskType;
  label: string;
  severity: 'warning' | 'error' | 'critical';
}

const riskLabels: Record<RiskType, string> = {
  no_daily_record_today: 'Sem registro hoje',
  no_epi_photos: 'Sem fotos EPI',
  no_service_photos: 'Sem fotos serviço',
  deadline_d7: 'Prazo D-7',
  deadline_d3: 'Prazo D-3',
  deadline_d1: 'Prazo D-1',
  deadline_overdue: 'Prazo vencido',
};

const riskSeverity: Record<RiskType, RiskIndicator['severity']> = {
  no_daily_record_today: 'warning',
  no_epi_photos: 'error',
  no_service_photos: 'error',
  deadline_d7: 'warning',
  deadline_d3: 'warning',
  deadline_d1: 'error',
  deadline_overdue: 'critical',
};

export function analyzeRDORisks(rdo: RDO): RiskIndicator[] {
  const risks: RiskIndicator[] = [];
  const today = startOfDay(new Date());
  
  // Only analyze active projects (execution or pending)
  if (rdo.status !== 'execution' && rdo.status !== 'pending') {
    return risks;
  }

  // Check for missing daily record today
  const hasTodayRecord = rdo.dailyRecords.some(record => 
    isToday(parseISO(record.date))
  );
  if (!hasTodayRecord) {
    risks.push({
      type: 'no_daily_record_today',
      label: riskLabels.no_daily_record_today,
      severity: riskSeverity.no_daily_record_today,
    });
  }

  // Check for missing EPI photos in today's record
  const todayRecord = rdo.dailyRecords.find(record => isToday(parseISO(record.date)));
  if (todayRecord) {
    if (todayRecord.epiPhotos.length === 0) {
      risks.push({
        type: 'no_epi_photos',
        label: riskLabels.no_epi_photos,
        severity: riskSeverity.no_epi_photos,
      });
    }
    if (todayRecord.servicePhotos.length === 0) {
      risks.push({
        type: 'no_service_photos',
        label: riskLabels.no_service_photos,
        severity: riskSeverity.no_service_photos,
      });
    }
  }

  // Check deadline proximity
  const endDate = parseISO(rdo.endDate);
  const daysUntilDeadline = differenceInDays(endDate, today);

  if (daysUntilDeadline < 0) {
    risks.push({
      type: 'deadline_overdue',
      label: riskLabels.deadline_overdue,
      severity: riskSeverity.deadline_overdue,
    });
  } else if (daysUntilDeadline <= 1) {
    risks.push({
      type: 'deadline_d1',
      label: riskLabels.deadline_d1,
      severity: riskSeverity.deadline_d1,
    });
  } else if (daysUntilDeadline <= 3) {
    risks.push({
      type: 'deadline_d3',
      label: riskLabels.deadline_d3,
      severity: riskSeverity.deadline_d3,
    });
  } else if (daysUntilDeadline <= 7) {
    risks.push({
      type: 'deadline_d7',
      label: riskLabels.deadline_d7,
      severity: riskSeverity.deadline_d7,
    });
  }

  return risks;
}

export function hasAnyRisk(rdo: RDO): boolean {
  return analyzeRDORisks(rdo).length > 0;
}

export function getHighestSeverity(risks: RiskIndicator[]): RiskIndicator['severity'] | null {
  if (risks.length === 0) return null;
  
  if (risks.some(r => r.severity === 'critical')) return 'critical';
  if (risks.some(r => r.severity === 'error')) return 'error';
  if (risks.some(r => r.severity === 'warning')) return 'warning';
  
  return null;
}

export function countProjectsAtRisk(rdos: RDO[]): number {
  return rdos.filter(rdo => hasAnyRisk(rdo)).length;
}