import { DEFAULT_CONSTRAINTS, DEFAULT_SUPPLY_ROWS } from './default-data';
import type { StoredChunk } from './rag';
import type {
  AuditLogEntry,
  OptimizationConstraints,
  PolicyDocumentSummary,
  SupplyRow,
  UserProfile,
  UserRole,
} from './types';

interface InternalAuditLog {
  id: string;
  timestamp: string;
  user: string;
  role: UserRole;
  executiveAction: string;
  operationsAction: string;
}

interface WorkspaceStore {
  rows: SupplyRow[];
  constraints: OptimizationConstraints;
  documents: PolicyDocumentSummary[];
  chunks: StoredChunk[];
  auditLogs: InternalAuditLog[];
}

const globalStore = globalThis as typeof globalThis & {
  __edssWorkspaceStore?: WorkspaceStore;
};

export function getWorkspaceStore(): WorkspaceStore {
  if (!globalStore.__edssWorkspaceStore) {
    globalStore.__edssWorkspaceStore = {
      rows: DEFAULT_SUPPLY_ROWS.map((r) => ({ ...r })),
      constraints: { ...DEFAULT_CONSTRAINTS },
      documents: [],
      chunks: [],
      auditLogs: [],
    };
  }
  return globalStore.__edssWorkspaceStore;
}

function formatTimestamp(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function appendAuditLog(
  user: UserProfile,
  executiveAction: string,
  operationsAction?: string
): void {
  const store = getWorkspaceStore();
  store.auditLogs.unshift({
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: formatTimestamp(new Date()),
    user: user.name,
    role: user.role,
    executiveAction,
    operationsAction: operationsAction ?? executiveAction,
  });
  if (store.auditLogs.length > 200) {
    store.auditLogs.length = 200;
  }
}

export function getAuditLogsForRole(role: UserRole): AuditLogEntry[] {
  const store = getWorkspaceStore();
  return store.auditLogs.map((item) => ({
    id: item.id,
    timestamp: item.timestamp,
    user: item.user,
    role: item.role,
    action: role === 'EXECUTIVE' ? item.executiveAction : item.operationsAction,
  }));
}
