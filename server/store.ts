import fs from 'node:fs';
import path from 'node:path';
import type {
  AdminUser,
  AdminVaultEntry,
  AgendaItem,
  AnalyticsState,
  AspirasiItem,
  AuditLogEntry,
  EditorialBlock,
  KnowledgeRepository,
  Leader,
  MotivationSettings,
  Publication,
  SiteSettings,
  TickerItem,
} from '../src/types/wacana.ts';
import { createDefaultAnalyticsState } from '../src/lib/analytics-utils.ts';
import { createDefaultMotivationSettings } from '../src/lib/motivation-engine.ts';
import {
  DEFAULT_AGENDAS,
  DEFAULT_ASPIRASI,
  DEFAULT_BLOCKS,
  DEFAULT_LEADERS,
  DEFAULT_PUBLICATIONS,
  DEFAULT_REPOSITORIES,
  DEFAULT_SETTINGS,
  DEFAULT_TICKER,
} from './seed.ts';

export interface AdminAuthRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  passwordHash: string | null;
  tokenVersion: number;
  passwordUpdatedAt: string | null;
}

export interface WacanaStoreData {
  appliedMigrations?: string[];
  adminAuth: AdminAuthRecord;
  settings: SiteSettings;
  blocks: Record<string, EditorialBlock>;
  publications: Publication[];
  agendas: AgendaItem[];
  leaders: Leader[];
  ticker: TickerItem[];
  repositories: KnowledgeRepository[];
  aspirasi: AspirasiItem[];
  auditLogs: AuditLogEntry[];
  analytics: AnalyticsState;
  vault: AdminVaultEntry[];
  motivationSettings: MotivationSettings;
}

const DATA_DIR = process.env.WACANA_DATA_DIR
  ? path.resolve(process.env.WACANA_DATA_DIR)
  : path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'wacana-store.json');

function createInitialStore(): WacanaStoreData {
  return {
    appliedMigrations: ['bidang-komunikasi-v1', 'all-7-bidang-v2'],
    adminAuth: {
      id: 'admin-ketum-1',
      name: 'Ahmad Fauzan Ramadhan',
      email: 'ketum@wacana-patrol.id',
      role: 'PRIMARY_OWNER',
      passwordHash: null,
      tokenVersion: 1,
      passwordUpdatedAt: null,
    },
    settings: DEFAULT_SETTINGS,
    blocks: DEFAULT_BLOCKS,
    publications: DEFAULT_PUBLICATIONS,
    agendas: DEFAULT_AGENDAS,
    leaders: DEFAULT_LEADERS,
    ticker: DEFAULT_TICKER,
    repositories: DEFAULT_REPOSITORIES,
    aspirasi: DEFAULT_ASPIRASI,
    auditLogs: [
      {
        id: 'aud-init-1',
        actor: 'Sistem WACANA',
        action: 'SYSTEM_INIT',
        target: 'Keamanan Akun',
        detail: 'Kredensial bawaan lama dinonaktifkan; aktivasi kata sandi baru siap dilakukan.',
        createdAt: new Date().toISOString(),
      },
    ],
    analytics: createDefaultAnalyticsState(),
    vault: [],
    motivationSettings: createDefaultMotivationSettings(),
  };
}

let cachedStore: WacanaStoreData | null = null;

function applyMigrations(store: WacanaStoreData): boolean {
  let changed = false;
  const applied = new Set(store.appliedMigrations || []);

  if (!applied.has('bidang-komunikasi-v1')) {
    const existingPubIds = new Set(store.publications.map((p) => p.id));
    for (const seedPub of DEFAULT_PUBLICATIONS) {
      if (seedPub.category === 'Komunikasi' && !existingPubIds.has(seedPub.id)) {
        store.publications.push(seedPub);
      }
    }

    const existingLeaderIds = new Set(store.leaders.map((l) => l.id));
    for (const seedLeader of DEFAULT_LEADERS) {
      if (seedLeader.id === 'ld-7' && !existingLeaderIds.has(seedLeader.id)) {
        store.leaders.push(seedLeader);
      }
    }

    const existingTickerIds = new Set(store.ticker.map((t) => t.id));
    for (const seedTicker of DEFAULT_TICKER) {
      if (seedTicker.id === 'tk-7' && !existingTickerIds.has(seedTicker.id)) {
        store.ticker.push(seedTicker);
      }
    }

    const repo3 = store.repositories.find((r) => r.id === 'repo-3');
    const seedRepo3 = DEFAULT_REPOSITORIES.find((r) => r.id === 'repo-3');
    if (repo3 && seedRepo3) {
      const existingEntryIds = new Set(repo3.entries.map((e) => e.id));
      for (const seedEntry of seedRepo3.entries) {
        if (!existingEntryIds.has(seedEntry.id)) {
          repo3.entries.push(seedEntry);
          repo3.totalEntries = seedRepo3.totalEntries;
          repo3.updatedLabel = seedRepo3.updatedLabel;
        }
      }
    }

    applied.add('bidang-komunikasi-v1');
    store.appliedMigrations = Array.from(applied);
    changed = true;
  }

  if (!applied.has('all-7-bidang-v2')) {
    const existingPubIds = new Set(store.publications.map((p) => p.id));
    for (const seedPub of DEFAULT_PUBLICATIONS) {
      if (seedPub.id === 'pub-9' && !existingPubIds.has(seedPub.id)) {
        store.publications.push(seedPub);
      }
    }

    const existingAgendaIds = new Set(store.agendas.map((a) => a.id));
    for (const seedAgenda of DEFAULT_AGENDAS) {
      if (seedAgenda.id === 'ag-5' && !existingAgendaIds.has(seedAgenda.id)) {
        store.agendas.push(seedAgenda);
      }
    }

    const repo3 = store.repositories.find((r) => r.id === 'repo-3');
    const seedRepo3 = DEFAULT_REPOSITORIES.find((r) => r.id === 'repo-3');
    if (repo3 && seedRepo3) {
      const existingEntryIds = new Set(repo3.entries.map((e) => e.id));
      for (const seedEntry of seedRepo3.entries) {
        if (!existingEntryIds.has(seedEntry.id)) {
          repo3.entries.push(seedEntry);
          repo3.totalEntries = seedRepo3.totalEntries;
          repo3.updatedLabel = seedRepo3.updatedLabel;
        }
      }
    }

    applied.add('all-7-bidang-v2');
    store.appliedMigrations = Array.from(applied);
    changed = true;
  }

  return changed;
}

export function getStore(): WacanaStoreData {
  if (cachedStore) return cachedStore;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<WacanaStoreData>;
      const initial = createInitialStore();
      cachedStore = {
        ...initial,
        ...parsed,
        appliedMigrations: parsed.appliedMigrations ?? [],
        adminAuth: { ...initial.adminAuth, ...(parsed.adminAuth || {}) },
        settings: { ...initial.settings, ...(parsed.settings || {}) },
        blocks: { ...initial.blocks, ...(parsed.blocks || {}) },
        publications: parsed.publications ?? initial.publications,
        agendas: parsed.agendas ?? initial.agendas,
        leaders: parsed.leaders ?? initial.leaders,
        ticker: parsed.ticker ?? initial.ticker,
        repositories: parsed.repositories ?? initial.repositories,
        aspirasi: parsed.aspirasi ?? initial.aspirasi,
        auditLogs: parsed.auditLogs ?? initial.auditLogs,
        analytics: parsed.analytics ?? initial.analytics,
        vault: Array.isArray(parsed.vault) ? parsed.vault : initial.vault,
        motivationSettings: parsed.motivationSettings
          ? {
              ...initial.motivationSettings,
              ...parsed.motivationSettings,
              customByCategory: {
                ...(parsed.motivationSettings.customByCategory || {}),
              },
            }
          : initial.motivationSettings,
      };
      if (applyMigrations(cachedStore)) {
        saveStore(cachedStore);
      }
      return cachedStore;
    } catch {
      cachedStore = createInitialStore();
      saveStore(cachedStore);
      return cachedStore;
    }
  }
  cachedStore = createInitialStore();
  saveStore(cachedStore);
  return cachedStore;
}

export function saveStore(store: WacanaStoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  cachedStore = store;
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

export function appendAudit(
  store: WacanaStoreData,
  actor: string,
  action: string,
  target: string,
  detail: string
): void {
  const entry: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    actor,
    action,
    target,
    detail,
    createdAt: new Date().toISOString(),
  };
  store.auditLogs = [entry, ...store.auditLogs].slice(0, 200);
}

export function toPublicAdmin(record: AdminAuthRecord): AdminUser {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    role: record.role,
  };
}
