
import { createClient } from '@supabase/supabase-js';
import { Report, User, Role, HistoryEntry, StoredUser } from "../types.ts";

// QEYD: Bütün cihazların eyni məlumatı görməsi üçün bu URL və KEY hamıda eyni olmalıdır.
const DEFAULT_URL = 'https://edsoadrsrnrasnavlgxx.supabase.co';
const DEFAULT_KEY = 'sb_publishable_XSV9X9E9Hu7fvDmYJEK_eg_-XE_d5nG';

const getPersistedUrl = () => {
  const url = localStorage.getItem('agcabedi_supabase_url');
  return (url && url !== 'undefined' && url !== 'null') ? url : DEFAULT_URL;
};

const getPersistedKey = () => {
  const key = localStorage.getItem('agcabedi_supabase_key');
  return (key && key !== 'undefined' && key !== 'null') ? key : DEFAULT_KEY;
};

let currentUrl = getPersistedUrl();
let currentKey = getPersistedKey();

const createSupabaseClient = (url: string, key: string) => {
  return createClient(url.trim(), key.trim());
};

let supabase = createSupabaseClient(currentUrl, currentKey);

const USERS_KEY = 'agcabedi_users';
const REPORTS_KEY = 'agcabedi_reports';
const BACKUP_KEY = 'agcabedi_reports_emergency_backup';

let isCloudConnected = false;

const DEFAULT_USERS: StoredUser[] = [
  { username: 'admin', password: 'password123', role: 'admin' },
  { username: 'musfiq', password: '123456', role: 'user' }
];

export const updateCloudSettings = (url: string, key: string) => {
  let cleanUrl = url.trim();
  if (cleanUrl.endsWith('/')) cleanUrl = cleanUrl.slice(0, -1);
  localStorage.setItem('agcabedi_supabase_url', cleanUrl);
  localStorage.setItem('agcabedi_supabase_key', key.trim());
  currentUrl = cleanUrl;
  currentKey = key.trim();
  supabase = createSupabaseClient(currentUrl, currentKey);
};

export const getReports = async (): Promise<Report[]> => {
  try {
    const { data, error } = await supabase.from('reports').select('*').order('created_at', { ascending: false });
    
    if (!error && data) {
      isCloudConnected = true;
      localStorage.setItem(REPORTS_KEY, JSON.stringify(data));
      localStorage.setItem(BACKUP_KEY, JSON.stringify(data));
      return data;
    } else {
      isCloudConnected = false;
    }
  } catch (e) { 
    isCloudConnected = false; 
  }
  
  // İnternet yoxdursa lokaldan oxu
  return JSON.parse(localStorage.getItem(REPORTS_KEY) || '[]');
};

export const saveReport = async (report: Omit<Report, 'id' | 'tarih' | 'status' | 'history' | 'documents'>): Promise<Report> => {
  const reportId = 'rep_' + Date.now() + Math.random().toString(36).substr(2, 5);
  const newReport: Report = {
    ...report,
    id: reportId,
    tarih: new Date().toLocaleDateString('az-AZ'),
    status: 'Yeni aşkar edilmiş',
    documents: [],
    history: [{
      tarix: new Date().toLocaleDateString('az-AZ'),
      qeyd: 'İlkin monitorinq qeydə alındı.',
      status: 'Yeni aşkar edilmiş',
      media: report.media
    }]
  };
  
  // 1. Lokala yaz
  const localReports = JSON.parse(localStorage.getItem(REPORTS_KEY) || '[]');
  localReports.unshift(newReport);
  localStorage.setItem(REPORTS_KEY, JSON.stringify(localReports));

  // 2. Buluda göndər (Bütün cihazların görməsi üçün)
  try {
    await supabase.from('reports').insert([{ 
      ...newReport, 
      created_at: new Date().toISOString() 
    }]);
  } catch (e) {
    console.error("Cloud save failed, stored locally.");
  }
  
  return newReport;
};

export const uploadMedia = async (file: File, folder: string = 'monitoring'): Promise<string> => {
  try {
    const fileName = `${Date.now()}_${Math.random().toString(36).substr(2, 5)}.jpg`;
    const filePath = `${folder}/${fileName}`;
    const { error } = await supabase.storage.from('monitoring').upload(filePath, file);
    if (!error) return supabase.storage.from('monitoring').getPublicUrl(filePath).data.publicUrl;
  } catch (e) {}
  
  // Offline halda base64
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });
};

export const updateReport = async (id: string, updates: Partial<Report>): Promise<void> => {
  const reports = JSON.parse(localStorage.getItem(REPORTS_KEY) || '[]');
  const index = reports.findIndex((r: any) => r.id === id);
  if (index !== -1) {
    reports[index] = { ...reports[index], ...updates };
    localStorage.setItem(REPORTS_KEY, JSON.stringify(reports));
    try { await supabase.from('reports').update(updates).eq('id', id); } catch (e) {}
  }
};

export const deleteReport = async (id: string): Promise<void> => {
  const reports = JSON.parse(localStorage.getItem(REPORTS_KEY) || '[]');
  const filtered = reports.filter((r: any) => r.id !== id);
  localStorage.setItem(REPORTS_KEY, JSON.stringify(filtered));
  try { await supabase.from('reports').delete().eq('id', id); } catch (e) {}
};

export const addFollowUp = async (id: string, entry: { qeyd: string, status: string, media?: string[] }): Promise<void> => {
  const reports = JSON.parse(localStorage.getItem(REPORTS_KEY) || '[]');
  const index = reports.findIndex((r: any) => r.id === id);
  if (index !== -1) {
    const newHistoryEntry = { tarix: new Date().toLocaleDateString('az-AZ'), ...entry };
    reports[index].history.push(newHistoryEntry);
    reports[index].status = entry.status;
    if (entry.media) {
      if (!reports[index].media) reports[index].media = [];
      reports[index].media.push(...entry.media);
    }
    localStorage.setItem(REPORTS_KEY, JSON.stringify(reports));
    try {
      await supabase.from('reports').update({ 
        status: entry.status, 
        history: reports[index].history,
        media: reports[index].media 
      }).eq('id', id);
    } catch (e) {}
  }
};

export const getUsers = async (): Promise<StoredUser[]> => {
  try {
    const { data, error } = await supabase.from('users').select('*');
    if (!error && data && data.length > 0) {
      localStorage.setItem(USERS_KEY, JSON.stringify(data));
      return data;
    }
  } catch (e) {}
  return JSON.parse(localStorage.getItem(USERS_KEY) || JSON.stringify(DEFAULT_USERS));
};

export const saveUser = async (user: StoredUser): Promise<void> => {
  try { 
    await supabase.from('users').upsert([user]); 
    const users = await getUsers(); // Yenilənmiş siyahını çək
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch (e) {}
};

export const deleteUser = async (username: string): Promise<void> => {
  try { 
    await supabase.from('users').delete().eq('username', username); 
    const users = await getUsers();
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch (e) {}
};

export const loginUser = async (user: string, pass: string): Promise<{ success: boolean; data?: User; msg?: string }> => {
  // Əvvəlcə buluddan yoxla (Sinxronizasiya üçün vacibdir)
  try {
    const { data, error } = await supabase.from('users')
      .select('*')
      .eq('username', user)
      .eq('password', pass)
      .single();
    
    if (data && !error) {
      return { success: true, data: { username: data.username, role: data.role, profilePicture: data.profilePicture } };
    }
  } catch (e) {}

  // Buludda yoxdursa və ya internet yoxdursa lokaldan yoxla
  const localUsers = await getUsers();
  const found = localUsers.find(u => u.username.toLowerCase() === user.toLowerCase() && u.password === pass);
  if (found) return { success: true, data: { username: found.username, role: found.role, profilePicture: found.profilePicture } };
  
  return { success: false, msg: 'Giriş məlumatları yanlışdır.' };
};

export const updateUserProfile = async (username: string, updates: Partial<StoredUser>): Promise<void> => {
  try { await supabase.from('users').update(updates).eq('username', username); } catch (e) {}
  const users = await getUsers();
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

export const checkSupabaseConnection = async () => {
  try {
    const { error } = await supabase.from('reports').select('id').limit(1);
    isCloudConnected = !error;
    return { success: !error, error: error?.message };
  } catch (e) { isCloudConnected = false; return { success: false }; }
};

export const listStorageFiles = async () => {
  try {
    const { data } = await supabase.storage.from('monitoring').list('monitoring');
    return (data || []).map(f => ({
      name: f.name,
      fullPath: `monitoring/${f.name}`,
      url: supabase.storage.from('monitoring').getPublicUrl(`monitoring/${f.name}`).data.publicUrl
    }));
  } catch (e) { return []; }
};

export const deleteStorageFile = async (path: string) => {
  try { const { error } = await supabase.storage.from('monitoring').remove([path]); return !error; } catch (e) { return false; }
};

export const recoverDeletedReports = async (): Promise<{count: number, message: string}> => {
  const reports = await getReports(); // Buluddan ən sonuncuları gətir
  return { count: reports.length, message: "Baza ilə tam sinxronizasiya edildi." };
};

export const importJSONData = (jsonStr: string): { success: boolean, count: number } => {
  try {
    const parsed = JSON.parse(jsonStr);
    const data = Array.isArray(parsed) ? parsed : [parsed];
    const validData = data.filter(d => d.insaEden || d.erazi);
    if (validData.length === 0) return { success: false, count: 0 };
    
    localStorage.setItem(REPORTS_KEY, JSON.stringify(validData));
    return { success: true, count: validData.length };
  } catch (e) { return { success: false, count: 0 }; }
};

export const getCloudStatus = () => isCloudConnected;
export const getCurrentConfig = () => ({ url: currentUrl, key: currentKey });
