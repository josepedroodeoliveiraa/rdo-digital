import { RDO, ScaffoldValidation, ScaffoldValidationStatus } from '@/types';

export interface ScaffoldStatusDisplay {
  status: ScaffoldValidationStatus;
  label: string;
  color: 'pending' | 'warning' | 'success' | 'error';
  icon: 'clock' | 'check' | 'x';
  lastDate?: string;
  lastTime?: string;
  responsibleName?: string;
}

export function getScaffoldStatusDisplay(rdo: RDO): ScaffoldStatusDisplay | null {
  const validation = rdo.scaffoldValidation;
  
  if (!validation) {
    return null;
  }

  const baseInfo = {
    lastDate: validation.lastValidationDate,
    lastTime: validation.lastValidationTime,
    responsibleName: validation.responsibleName,
  };

  switch (validation.status) {
    case 'pending':
      return {
        ...baseInfo,
        status: 'pending',
        label: 'Pendente',
        color: 'pending',
        icon: 'clock',
      };
    case 'approved':
      return {
        ...baseInfo,
        status: 'approved',
        label: 'Aprovado',
        color: 'success',
        icon: 'check',
      };
    case 'rejected':
      return {
        ...baseInfo,
        status: 'rejected',
        label: 'Rejeitado',
        color: 'error',
        icon: 'x',
      };
    default:
      return null;
  }
}

export function getScaffoldStatusColor(status: ScaffoldValidationStatus): string {
  switch (status) {
    case 'pending':
      return 'text-muted-foreground bg-muted/50 border-muted';
    case 'approved':
      return 'text-success bg-success/10 border-success/30';
    case 'rejected':
      return 'text-destructive bg-destructive/10 border-destructive/30';
    default:
      return 'text-muted-foreground bg-muted/50';
  }
}

export function getScaffoldBadgeVariant(status: ScaffoldValidationStatus): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (status) {
    case 'pending':
      return 'secondary';
    case 'approved':
      return 'default';
    case 'rejected':
      return 'destructive';
    default:
      return 'secondary';
  }
}

/**
 * Check if scaffold status blocks work at height
 */
export function isScaffoldBlocking(status: ScaffoldValidationStatus | undefined): boolean {
  if (!status) return true; // No validation = pending = blocked
  return status === 'pending' || status === 'rejected';
}
