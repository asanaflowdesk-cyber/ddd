/**
 * Org-hierarchy data for mock managers.
 * Used by Tasks, Counterparties, Calendar and Dashboard views.
 */

export const MY_MANAGER = 'Иванов А.';
/** Demo current user for the service_manager role (paired SM for Иванов А.) */
export const MY_SM = 'Сидоров К.';

/** Returns the "current user" manager name for the given role ID. */
export function getMyUserForRole(roleId: string): string {
  return roleId === 'service_manager' ? MY_SM : MY_MANAGER;
}

export interface MgrOrgInfo {
  branch:   string;
  region:   string;
  respRole: 'Менеджер продаж' | 'Менеджер сервиса';
  pairedSM?:  string;   // SM partner (for sales managers)
  pairedMgr?: string;   // Sales-manager partner (for SMs)
  director:   string;
}

export const MGR_ORG: Record<string, MgrOrgInfo> = {
  'Иванов А.':  { branch: 'Алматы — центр', region: 'Алматы', respRole: 'Менеджер продаж',  pairedSM:  'Сидоров К.', director: 'Нурланов К.' },
  'Петрова М.': { branch: 'Алматы — центр', region: 'Алматы', respRole: 'Менеджер продаж',  pairedSM:  'Жуков Д.',   director: 'Нурланов К.' },
  'Сидоров К.': { branch: 'Алматы — центр', region: 'Алматы', respRole: 'Менеджер сервиса', pairedMgr: 'Иванов А.',  director: 'Нурланов К.' },
  'Жуков Д.':   { branch: 'Алматы — юг',    region: 'Алматы', respRole: 'Менеджер сервиса', pairedMgr: 'Петрова М.', director: 'Байтас О.'  },
  'Ким А.':     { branch: 'Алматы — запад',  region: 'Алматы', respRole: 'Менеджер продаж',  pairedSM:  'Жуков Д.',   director: 'Байтас О.'  },
};

/** Returns the Service-Manager name for a given responsible person. */
export function getSmFor(manager: string): string {
  const info = MGR_ORG[manager];
  if (!info) return '—';
  if (info.respRole === 'Менеджер сервиса') return manager;
  return info.pairedSM ?? '—';
}

/** Returns the Sales-Manager name for a given responsible person. */
export function getSalesMgrFor(manager: string): string {
  const info = MGR_ORG[manager];
  if (!info) return '—';
  if (info.respRole === 'Менеджер продаж') return manager;
  return info.pairedMgr ?? '—';
}

// ── Static options for FilterToolbar ──────────────────────────────────────────
export const SUBSTEP_FILTER_OPTIONS: { value: string; label: string }[] = [];
// Populated at runtime from FUNNEL_STEP_ORDER in each page component.

export const BRANCH_OPTIONS = [
  { value: 'Алматы — центр', label: 'Алматы — центр' },
  { value: 'Алматы — юг',    label: 'Алматы — юг'    },
  { value: 'Алматы — запад', label: 'Алматы — запад'  },
];

export const REGION_OPTIONS = [
  { value: 'Алматы', label: 'Алматы' },
  { value: 'Астана',  label: 'Астана'  },
  { value: 'Шымкент', label: 'Шымкент' },
];

export const SM_OPTIONS = [
  { value: 'Сидоров К.', label: 'Сидоров К.' },
  { value: 'Жуков Д.',   label: 'Жуков Д.'   },
];

export const SALES_MGR_OPTIONS = [
  { value: 'Иванов А.',  label: 'Иванов А.'  },
  { value: 'Петрова М.', label: 'Петрова М.' },
  { value: 'Ким А.',     label: 'Ким А.'     },
];

export const DIR_OPTIONS = [
  { value: 'Нурланов К.', label: 'Нурланов К.' },
  { value: 'Байтас О.',   label: 'Байтас О.'   },
];
