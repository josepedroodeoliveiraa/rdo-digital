import { DailyRecord } from '@/types';
import { isToday, parseISO } from 'date-fns';

// Status hierarchy:
// - complete: All mandatory requirements met (EPI photos, service photos, description)
// - incomplete: In progress, missing mandatory items
// Note: Missing check-in is informational only, never blocks
export type DailyRecordStatus = 'complete' | 'incomplete';

export interface DailyRecordStatusInfo {
  status: DailyRecordStatus;
  missingItems: string[];
  infoItems: string[];  // Informational notes (e.g., missing check-in)
}

/**
 * Analyzes a Daily Record to determine its status.
 * 
 * Business rules:
 * - Missing check-in is INFORMATIONAL only - never blocks the record
 * - Supervisor administrative records never require check-in
 * - Blocking applies only to mandatory items: EPI photos, service photos, description
 */
export function getDailyRecordStatus(record: DailyRecord): DailyRecordStatusInfo {
  const missingItems: string[] = [];
  const infoItems: string[] = [];
  
  // Check for conditions
  const hasCheckIn = !!record.checkIn;
  const hasEpiPhotos = record.epiPhotos.length > 0;
  const hasServicePhotos = record.servicePhotos.length > 0;
  const hasServiceDescription = !!record.servicesDescription && record.servicesDescription.trim().length > 0;
  
  // Missing check-in is INFORMATIONAL only - does NOT block
  if (!hasCheckIn) {
    infoItems.push('Sem check-in registrado');
  }
  
  // Mandatory items - these determine completion status
  if (!hasEpiPhotos) {
    missingItems.push('Fotos de EPI pendentes');
  }
  if (!hasServicePhotos) {
    missingItems.push('Fotos do serviço pendentes');
  }
  if (!hasServiceDescription) {
    missingItems.push('Descrição do serviço pendente');
  }
  
  // Status based on mandatory items only
  if (missingItems.length === 0) {
    return {
      status: 'complete',
      missingItems: [],
      infoItems
    };
  }
  
  // Missing mandatory items = incomplete (not blocked)
  return {
    status: 'incomplete',
    missingItems,
    infoItems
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
 * Simplified: only complete or incomplete states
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
    default:
      return {
        bgColor: 'bg-muted/50',
        textColor: 'text-muted-foreground',
        borderColor: 'border-muted',
        label: 'Em Andamento'
      };
  }
}
