

export interface HistoryEntry {
  tarix: string;
  qeyd: string;
  status: string;
  media?: string[];
  documents?: string[];
}

export interface Report {
  id: string;
  insaEden: string;
  erazi: string;
  sahe: string;
  koordinat: string;
  media: string[];
  documents: string[];
  menbe: string;
  qeyd: string;
  status: string;
  tarih: string;
  history: HistoryEntry[];
  createdBy: string;
  // Fix: Added created_at to support Supabase synchronization state detection in the UI
  created_at?: string;
}

export type Role = 'admin' | 'user';

export interface User {
  username: string;
  role: Role;
  profilePicture?: string;
}

export interface StoredUser extends User {
  password: string;
}

export enum Section {
  NEW_MONITORING = 'new_monitoring',
  LIST = 'list',
  SEARCH = 'search',
  AI_SUMMARY = 'ai_summary',
  DASHBOARD = 'dashboard',
  ACTIONS_LOG = 'actions_log'
}
