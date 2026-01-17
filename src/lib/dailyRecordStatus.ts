import { DailyRecord } from '@/types';
import { isToday, parseISO } from 'date-fns';

// Status hierarchy:
// - complete: All requirements met, finalized
// - warning: Non-critical issues (missing check-in)
// - incomplete: In progress, not finalized
// - blocked: Critical safety/compliance issues (missing EPI, service photos)
export type DailyRecordStatus = 'complete' | 'warning' | 'incomplete' | 'blocked';

export interface DailyRecordStatusInfo {
  status: DailyRecordStatus;
  missingItems: string[];
  warningItems: string[];  // Non-critical warnings
  criticalItems: string[]; // Critical/blocking issues
}

/**
 * Analyzes a Daily Record to determine its status.
 * 
 * Severity levels:
 * - WARNING (yellow): Missing check-in - important but not safety-critical
 * - BLOCKED (red): Missing EPI photos, service photos - safety/compliance critical
 * - COMPLETE (green): All requirements met
 * - INCOMPLETE (gray): In progress
 */
export function getDailyRecordStatus(record: DailyRecord): DailyRecordStatusInfo {
  const warningItems: string[] = [];
  const criticalItems: string[] = [];
  
  // Check for conditions
  const hasCheckIn = !!record.checkIn;
  const hasEpiPhotos = record.epiPhotos.length > 0;
  const hasServicePhotos = record.servicePhotos.length > 0;
  
  // Missing check-in is a WARNING (non-critical)
  if (!hasCheckIn) {
    warningItems.push('Registro diário criado sem check-in. O registro permanece bloqueado até regularização.');
  }
  
  // Missing EPI/Service photos are CRITICAL (safety/compliance)
  if (!hasEpiPhotos) {
    criticalItems.push('Fotos de EPI pendentes');
  }
  if (!hasServicePhotos) {
    criticalItems.push('Fotos do serviço pendentes');
  }
  
  const missingItems = [...warningItems, ...criticalItems];
  
  // If critical items exist, status is blocked (red)
  if (criticalItems.length > 0) {
    return {
      status: 'blocked',
      missingItems,
      warningItems,
      criticalItems
    };
  }
  
  // If only warnings exist, status is warning (yellow)
  if (warningItems.length > 0) {
    return {
      status: 'warning',
      missingItems,
      warningItems,
      criticalItems: []
    };
  }
  
  // If finalized with all requirements, it's complete
  if (record.isFinalized) {
    return {
      status: 'complete',
      missingItems: [],
      warningItems: [],
      criticalItems: []
    };
  }
  
  // Otherwise, it's incomplete (in progress)
  return {
    status: 'incomplete',
    missingItems: [],
    warningItems: [],
    criticalItems: []
  };
}

/**
 * Find today's daily record for a specific RDO
 * Returns records matching the current date
 */
export function findTodayRecord(records: DailyRecord[]): DailyRecord | undefined {
  return records.find(record => {
    // Handle both YYYY-MM-DD and ISO date formats
    const recordDate = record.date.split('T')[0];
    const today = new Date().toISOString().split('T')[0];
    return recordDate === today;
  });
}

/**
 * Filter records to show only today's logs by default
 * Used in the Daily Log list display
 */
export function filterTodayRecords(records: DailyRecord[]): DailyRecord[] {
  const today = new Date().toISOString().split('T')[0];
  return records.filter(record => {
    const recordDate = record.date.split('T')[0];
    return recordDate === today;
  });
}

/**
 * Validate that a date is not null or empty
 */
export function isValidDate(date: string | null | undefined): boolean {
  if (!date || date.trim() === '') return false;
  const parsed = new Date(date);
  return !isNaN(parsed.getTime());
}

/**
 * Get status styling based on daily record status
 */
export function getStatusStyles(status: DailyRecordStatus): {
  bgColor: string;
  textColor: string;
  borderColor: string;
  label: string;
} {
  switch (status) {
    case 'complete':
      return {
        bgColor: 'bg-success/10',
        textColor: 'text-success',
        borderColor: 'border-success',
        label: 'Completo'
      };
    case 'warning':
      return {
        bgColor: 'bg-warning/10',
        textColor: 'text-warning',
        borderColor: 'border-warning',
        label: 'Atenção'
      };
    case 'incomplete':
      return {
        bgColor: 'bg-muted/50',
        textColor: 'text-muted-foreground',
        borderColor: 'border-muted',
        label: 'Em Andamento'
      };
    case 'blocked':
      return {
        bgColor: 'bg-destructive/10',
        textColor: 'text-destructive',
        borderColor: 'border-destructive',
        label: 'Bloqueado'
      };
  }
}
