import { User, RDO, WorkType } from '@/types';

/**
 * Permission helper functions for role-based access control.
 * 
 * PERMISSION RULES:
 * 
 * Team Leaders:
 * - Can create Daily Logs for their assigned projects (own_team)
 * - Can create Requests from Daily Logs
 * - Cannot validate/finalize projects
 * 
 * Supervisors:
 * - Can VIEW all Daily Logs
 * - Can CREATE Daily Logs ONLY for third-party (outsourced) projects
 * - CANNOT create Daily Logs for internal team (own_team) projects
 * - Act through alerts and final project validation
 * 
 * Managers:
 * - Full access to all operations
 * - Can validate and approve projects
 */

export interface PermissionResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Check if user can create a Daily Log for a specific RDO
 */
export function canCreateDailyLog(user: User, rdo: RDO): PermissionResult {
  // Project must be in execution or pending status
  if (rdo.status !== 'execution' && rdo.status !== 'pending') {
    return {
      allowed: false,
      reason: 'Registros diários só podem ser criados para obras em execução ou com pendências.'
    };
  }

  // Role-based permissions
  switch (user.role) {
    case 'leader':
      // Leaders can create for any project they have access to
      return { allowed: true };

    case 'supervisor':
      // Supervisors can ONLY create for third-party (outsourced) projects
      if (rdo.workType === 'outsourced') {
        return { allowed: true };
      }
      return {
        allowed: false,
        reason: 'Supervisores só podem criar registros diários para obras terceirizadas. Para obras com equipe própria, o Líder de Equipe é responsável pelos registros.'
      };

    case 'manager':
      // Managers have full access
      return { allowed: true };

    case 'third_party':
      // Third party can create for outsourced projects
      if (rdo.workType === 'outsourced') {
        return { allowed: true };
      }
      return {
        allowed: false,
        reason: 'Acesso restrito.'
      };

    default:
      return {
        allowed: false,
        reason: 'Permissão não definida para este perfil.'
      };
  }
}

/**
 * Check if user can view Daily Logs
 */
export function canViewDailyLogs(user: User, _rdo: RDO): PermissionResult {
  // All authenticated roles can view Daily Logs
  return { allowed: true };
}

/**
 * Check if user can validate/finalize a project
 */
export function canValidateProject(user: User, _rdo: RDO): PermissionResult {
  if (user.role === 'supervisor' || user.role === 'manager') {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: 'Apenas supervisores e gerentes podem validar projetos.'
  };
}

/**
 * Check if user can validate scaffold (edit scaffold validation status)
 * Only Supervisors and Managers can validate scaffolds
 */
export function canValidateScaffold(user: User, _rdo: RDO): PermissionResult {
  if (user.role === 'supervisor' || user.role === 'manager') {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: 'Apenas supervisores podem validar andaimes.'
  };
}

/**
 * Get label for work type
 */
export function getWorkTypeLabel(workType: WorkType): string {
  return workType === 'own_team' ? 'Equipe Própria' : 'Terceirizada';
}

/**
 * Get description for role
 */
export function getRoleLabel(role: User['role']): string {
  const labels: Record<User['role'], string> = {
    leader: 'Líder de Equipe',
    supervisor: 'Supervisor',
    manager: 'Gerente',
    third_party: 'Terceirizado'
  };
  return labels[role];
}
