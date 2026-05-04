import { createContext, useContext, useState, type ReactNode } from 'react';

// ─── Role IDs ──────────────────────────────────────────────────────────────────
export type RoleId =
  | 'sales_manager'
  | 'service_manager'
  | 'branch_director'
  | 'supervisor'
  | 'assistant_director'
  | 'department_director'
  | 'ceo';

// ─── Permission shape ──────────────────────────────────────────────────────────
export interface RoleConfig {
  id: RoleId;
  label: string;
  shortLabel: string;
  initials: string;
  avatarBg: string;
  // Data scope
  scope: 'own' | 'branch' | 'region' | 'department' | 'company';
  // Core permissions
  canImportExport: boolean;
  canChangeButton: boolean;
  canReassign: boolean;
  reassignScope: 'none' | 'branch' | 'dep_sm_cm' | 'department' | 'company';
  showResponsibleColumn: boolean;
  canFilterByOwner: boolean;
  canGroupByOwner: boolean;
  showViewMyOnly: boolean;
  canAddComments: boolean;
  canSetTaskResult: boolean;
  canEditDictionaries: boolean;
  showAnalytics: boolean;
  requiresVerification: boolean;
  // ── Enhanced org-level filtering ─────────────────────────────────────────
  filterByFunnelSubstep: boolean;  // Can filter/sort/group by funnel substep
  filterByBranch: boolean;         // Can filter/sort/group by branch
  filterByRegion: boolean;         // Can filter/sort/group by region
  filterByManagerSM: boolean;      // Can filter/sort/group by Sales Mgr & SM
  filterByDir: boolean;            // Can filter/sort/group by Director (CEO)
  // ── Additional table columns ──────────────────────────────────────────────
  showFunnelSubstepCol: boolean;   // Dedicated substep column
  showRespRoleCol: boolean;        // "Роль ответственного" column
  showManagerSMCols: boolean;      // "Менеджер продаж" + "Менеджер сервиса" columns
  showBranchRegionCols: boolean;   // "Филиал" + "Регион" columns
  showDirCol: boolean;             // "Директор" column
  // ── Dashboard ─────────────────────────────────────────────────────────────
  dashboardVariant:
    | 'sales_manager'
    | 'service_manager'
    | 'branch_director'
    | 'supervisor'
    | 'assistant_director'
    | 'department_director'
    | 'ceo';
}

// ─── Roles registry ────────────────────────────────────────────────────────────
export const ROLES: Record<RoleId, RoleConfig> = {
  sales_manager: {
    id: 'sales_manager',
    label: 'Менеджер по продажам',
    shortLabel: 'Менеджер',
    initials: 'МП',
    avatarBg: '#2563EB',
    scope: 'own',
    canImportExport: false,
    canChangeButton: false,
    canReassign: false,
    reassignScope: 'none',
    showResponsibleColumn: false,
    canFilterByOwner: false,
    canGroupByOwner: false,
    showViewMyOnly: false,
    canAddComments: true,
    canSetTaskResult: true,
    canEditDictionaries: false,
    showAnalytics: false,
    requiresVerification: false,
    filterByFunnelSubstep: true,
    filterByBranch: false,
    filterByRegion: false,
    filterByManagerSM: false,
    filterByDir: false,
    showFunnelSubstepCol: false,
    showRespRoleCol: false,
    showManagerSMCols: false,
    showBranchRegionCols: false,
    showDirCol: false,
    dashboardVariant: 'sales_manager',
  },
  service_manager: {
    id: 'service_manager',
    label: 'Менеджер по сервису',
    shortLabel: 'Сервис',
    initials: 'МС',
    avatarBg: '#0891B2',
    scope: 'own',
    canImportExport: false,
    canChangeButton: false,
    canReassign: false,
    reassignScope: 'none',
    showResponsibleColumn: false,
    canFilterByOwner: false,
    canGroupByOwner: false,
    showViewMyOnly: false,
    canAddComments: true,
    canSetTaskResult: true,
    canEditDictionaries: false,
    showAnalytics: false,
    requiresVerification: false,
    filterByFunnelSubstep: true,
    filterByBranch: false,
    filterByRegion: false,
    filterByManagerSM: false,
    filterByDir: false,
    showFunnelSubstepCol: false,
    showRespRoleCol: false,
    showManagerSMCols: false,
    showBranchRegionCols: false,
    showDirCol: false,
    dashboardVariant: 'service_manager',
  },
  supervisor: {
    id: 'supervisor',
    label: 'Куратор',
    shortLabel: 'Куратор',
    initials: 'КУ',
    avatarBg: '#7C3AED',
    scope: 'branch',
    canImportExport: false,
    canChangeButton: false,
    canReassign: true,
    reassignScope: 'dep_sm_cm',
    showResponsibleColumn: true,
    canFilterByOwner: true,
    canGroupByOwner: true,
    showViewMyOnly: true,
    canAddComments: true,
    canSetTaskResult: true,
    canEditDictionaries: false,
    showAnalytics: false,
    requiresVerification: true,
    filterByFunnelSubstep: true,
    filterByBranch: false,
    filterByRegion: false,
    filterByManagerSM: false,
    filterByDir: false,
    showFunnelSubstepCol: true,
    showRespRoleCol: false,
    showManagerSMCols: false,
    showBranchRegionCols: false,
    showDirCol: false,
    dashboardVariant: 'supervisor',
  },
  branch_director: {
    id: 'branch_director',
    label: 'Директор филиала',
    shortLabel: 'Дир. филиала',
    initials: 'ДФ',
    avatarBg: '#16A34A',
    scope: 'branch',
    canImportExport: true,
    canChangeButton: true,
    canReassign: true,
    reassignScope: 'branch',
    showResponsibleColumn: true,
    canFilterByOwner: true,
    canGroupByOwner: true,
    showViewMyOnly: false,
    canAddComments: true,
    canSetTaskResult: true,
    canEditDictionaries: false,
    showAnalytics: true,
    requiresVerification: true,
    filterByFunnelSubstep: true,
    filterByBranch: false,
    filterByRegion: false,
    filterByManagerSM: true,
    filterByDir: false,
    showFunnelSubstepCol: true,
    showRespRoleCol: true,
    showManagerSMCols: true,
    showBranchRegionCols: false,
    showDirCol: false,
    dashboardVariant: 'branch_director',
  },
  assistant_director: {
    id: 'assistant_director',
    label: 'Заместитель директора',
    shortLabel: 'Зам. директора',
    initials: 'ЗД',
    avatarBg: '#D97706',
    scope: 'department',
    canImportExport: true,
    canChangeButton: true,
    canReassign: true,
    reassignScope: 'department',
    showResponsibleColumn: true,
    canFilterByOwner: true,
    canGroupByOwner: true,
    showViewMyOnly: false,
    canAddComments: true,
    canSetTaskResult: true,
    canEditDictionaries: true,
    showAnalytics: true,
    requiresVerification: false,
    filterByFunnelSubstep: true,
    filterByBranch: true,
    filterByRegion: true,
    filterByManagerSM: true,
    filterByDir: false,
    showFunnelSubstepCol: true,
    showRespRoleCol: true,
    showManagerSMCols: true,
    showBranchRegionCols: true,
    showDirCol: false,
    dashboardVariant: 'assistant_director',
  },
  department_director: {
    id: 'department_director',
    label: 'Директор отдела',
    shortLabel: 'Дир. отдела',
    initials: 'ДО',
    avatarBg: '#0F172A',
    scope: 'department',
    canImportExport: true,
    canChangeButton: true,
    canReassign: true,
    reassignScope: 'department',
    showResponsibleColumn: true,
    canFilterByOwner: true,
    canGroupByOwner: true,
    showViewMyOnly: false,
    canAddComments: true,
    canSetTaskResult: true,
    canEditDictionaries: true,
    showAnalytics: true,
    requiresVerification: false,
    filterByFunnelSubstep: true,
    filterByBranch: true,
    filterByRegion: true,
    filterByManagerSM: true,
    filterByDir: false,
    showFunnelSubstepCol: true,
    showRespRoleCol: true,
    showManagerSMCols: true,
    showBranchRegionCols: true,
    showDirCol: false,
    dashboardVariant: 'department_director',
  },
  ceo: {
    id: 'ceo',
    label: 'Генеральный директор',
    shortLabel: 'ГД / CEO',
    initials: 'ГД',
    avatarBg: '#DC2626',
    scope: 'company',
    canImportExport: true,
    canChangeButton: true,
    canReassign: true,
    reassignScope: 'company',
    showResponsibleColumn: true,
    canFilterByOwner: true,
    canGroupByOwner: true,
    showViewMyOnly: false,
    canAddComments: true,
    canSetTaskResult: true,
    canEditDictionaries: true,
    showAnalytics: true,
    requiresVerification: false,
    filterByFunnelSubstep: true,
    filterByBranch: true,
    filterByRegion: true,
    filterByManagerSM: true,
    filterByDir: true,
    showFunnelSubstepCol: true,
    showRespRoleCol: true,
    showManagerSMCols: true,
    showBranchRegionCols: true,
    showDirCol: true,
    dashboardVariant: 'ceo',
  },
};

export const ROLE_ORDER: RoleId[] = [
  'sales_manager', 'service_manager', 'supervisor',
  'branch_director', 'assistant_director', 'department_director', 'ceo',
];

// ─── Context ────────────────────────────────────────���──────────────────────────
interface RoleCtx {
  role: RoleConfig;
  setRole: (id: RoleId) => void;
}

// Provide a safe default so that HMR context-mismatch never throws
const DEFAULT_CTX: RoleCtx = {
  role: ROLES.sales_manager,
  setRole: () => {},
};

const Ctx = createContext<RoleCtx>(DEFAULT_CTX);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [roleId, setRoleId] = useState<RoleId>('sales_manager');
  return (
    <Ctx.Provider value={{ role: ROLES[roleId], setRole: setRoleId }}>
      {children}
    </Ctx.Provider>
  );
}

export function useRole(): RoleCtx {
  return useContext(Ctx);
}