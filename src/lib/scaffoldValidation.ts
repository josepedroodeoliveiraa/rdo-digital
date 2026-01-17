import { RDO, ScaffoldValidation, ScaffoldValidationStatus } from '@/types';

export interface ScaffoldStatusDisplay {
  status: ScaffoldValidationStatus;
  label: string;
  color: 'pending' | 'warning' | 'success' | 'error';
  icon: 'clock' | 'eye' | 'check' | 'x';
  lastDate?: string;
  responsibleName?: string;
}

export function getScaffoldStatusDisplay(rdo: RDO): ScaffoldStatusDisplay | null {
  const validation = rdo.scaffoldValidation;
  
  if (!validation) {
    return null;
  }

  const baseInfo = {
    lastDate: validation.lastValidationDate,
    responsibleName: validation.lastValidatedByName,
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
    case 'visual_approved':
      return {
        ...baseInfo,
        status: 'visual_approved',
        label: 'Aprovado Visualmente',
        color: 'warning',
        icon: 'eye',
        lastDate: validation.visualApprovalDate,
        responsibleName: validation.visualApprovedBy,
      };
    case 'onsite_approved':
      return {
        ...baseInfo,
        status: 'onsite_approved',
        label: 'Aprovado Presencialmente',
        color: 'success',
        icon: 'check',
        lastDate: validation.onsiteValidationDate,
        responsibleName: validation.onsiteValidatedByName,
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
    case 'visual_approved':
      return 'text-warning bg-warning/10 border-warning/30';
    case 'onsite_approved':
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
    case 'visual_approved':
      return 'outline';
    case 'onsite_approved':
      return 'default';
    case 'rejected':
      return 'destructive';
    default:
      return 'secondary';
  }
}
