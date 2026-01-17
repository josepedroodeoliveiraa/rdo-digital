import { DailyRecord } from '@/types';
import { isToday, parseISO } from 'date-fns';

export type DailyRecordStatus = 'complete' | 'incomplete' | 'blocked';

export interface DailyRecordStatusInfo {
  status: DailyRecordStatus;
  missingItems: string[];
}

/**
 * Analyzes a Daily Record to determine its status.
 * 
 * - Blocked: Missing check-in, EPI photos, or service photos
 * - Complete: Finalized and all requirements met
 * - Incomplete: In progress, not yet finalized
 */
export function getDailyRecordStatus(record: DailyRecord): DailyRecordStatusInfo {
  const missingItems: string[] = [];
  
  // Check for blocking conditions
  const hasCheckIn = !!record.checkIn;
  const hasEpiPhotos = record.epiPhotos.length > 0;
  const hasServicePhotos = record.servicePhotos.length > 0;
  
  if (!hasCheckIn) {
    missingItems.push('Check-in não realizado');
  }
  if (!hasEpiPhotos) {
    missingItems.push('Fotos de EPI pendentes');
  }
  if (!hasServicePhotos) {
    missingItems.push('Fotos do serviço pendentes');
  }
  
  // If any blocking condition, status is blocked
  if (missingItems.length > 0) {
    return {
      status: 'blocked',
      missingItems
    };
  }
  
  // If finalized with all requirements, it's complete
  if (record.isFinalized) {
    return {
      status: 'complete',
      missingItems: []
    };
  }
  
  // Otherwise, it's incomplete (in progress)
  return {
    status: 'incomplete',
    missingItems: []
  };
}

/**
 * Find today's daily record for a specific RDO
 */
export function findTodayRecord(records: DailyRecord[]): DailyRecord | undefined {
  return records.find(record => isToday(parseISO(record.date)));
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
    case 'incomplete':
      return {
        bgColor: 'bg-warning/10',
        textColor: 'text-warning',
        borderColor: 'border-warning',
        label: 'Incompleto'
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
