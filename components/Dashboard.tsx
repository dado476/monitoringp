
import React, { useState, useEffect } from 'react';
import { Report, StoredUser, User, Role } from '../types';
import { Icons } from '../constants';
import { 
  getUsers, 
  saveUser, 
  deleteUser, 
  checkSupabaseConnection, 
  updateCloudSettings, 
  getCurrentConfig, 
  listStorageFiles,
  deleteStorageFile,
  recoverDeletedReports,
  importJSONData
} from '../services/storageService';
import { sendTelegramNotification } from '../services/notificationService';

interface DashboardProps {
  reports: Report[];
  onRefresh: () => void;
  currentUser: User;
}

const Dashboard: React.FC<DashboardProps> = ({ reports, onRefresh, currentUser }) => {
  const [users, setUsers] = useState<StoredUser[]>([]);
  const [newUser, setNewUser] = useState({ username: '', password: '', role: 'user' as Role });
  const [editUser, setEditUser] = useState<StoredUser | null>(null);
  const [diagStatus, setDiagStatus] = useState<{checking: boolean, result?: string, success?: boolean}>({checking: false});
  const [serverFiles, setServerFiles] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'config' | 'users' | 'storage' | 'notifications' | 'deployment' | 'system'>('deployment');
  const [importJson, setImportJson] = useState('');
  
  const currentConfig = getCurrentConfig();
  const [config, setConfig] = useState({ url: currentConfig.url, key: currentConfig.key });

  const [tgConfig, setTgConfig] = useState({
    token: localStorage.getItem('agcabedi_tg_token') || '8252224838:AAHr5O4iPpdUzTXXWdqO9A5BCaXN06n4bJw',
    chatId: localStorage.getItem('agcabedi_tg_chatid') || '-1003618869895'
  });
  const [tgStatus, setTgStatus] = useState<{ loading: boolean, message: string, success?: boolean } | null>(null);

  useEffect(() => {
    loadUsers();
    runDiagnostics();
    if (currentUser.role === 'admin') loadFiles();
  }, []);

  const loadUsers = async () => { try { const u = await getUsers(); setUsers(u); } catch {} };
  const loadFiles = async () => { const files = await listStorageFiles(); setServerFiles(files); };

  const handleFileDelete = async (fullPath: string) => {
    if (window.confirm("Silinsin?")) {
      const success = await deleteStorageFile(fullPath);
      if (success) loadFiles();
    }
  };

  const handleDownloadBackup = () => {
    if (reports.length === 0) return alert("Yedəklənəcək məlumat yoxdur.");
    const dataStr = JSON.stringify(reports, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `monitor_yedek_${new Date().getTime()}.json`;
    link.click();
  };

  const runDiagnostics = async () => {
    setDiagStatus({ checking: true });
    const res = await checkSupabaseConnection();
    setDiagStatus({ checking: false, success: res.success, result: res.success ? "Canlı Bulud Bağlantısı Aktivdir!" : res.error });
  };

  const handleTestAndSaveTgConfig = async () => {
    localStorage.setItem('agcabedi_tg_token', tgConfig.token.trim());
    localStorage.setItem('agcabedi_tg_chatid', tgConfig.chatId.trim());
    setTgStatus({ loading: true, message: "Yoxlanılır..." });
    const result = await sendTelegramNotification(undefined, true);
    setTgStatus({ loading: false, message: result.message, success: result.success });
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-20">
      {/* STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass p-6 rounded-[2rem] border-white/5 shadow-xl">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Cəmi Hesabat</p>
          <h4 className="text-3xl font-black text-white">{reports.length}</h4>
        </div>
        <div className="glass p-6 rounded-[2rem] border-sky-500/10 shadow-xl">
          <p className="text-[10px] font-black text-sky-400 uppercase tracking-widest mb-1">Sinxronizasiya</p>
          <h4 className="text-sm font-black text-emerald-500">AKTİV (BULUD)</h4>
        </div>
      </div>

      {currentUser.role === 'admin' && (
        <div className="glass border-white/5 rounded-[2.5rem] overflow-hidden shadow-2xl">
          <div className="flex border-b border-white/5 bg-black/20 overflow-x-auto whitespace-nowrap scrollbar-hide">
            {[
              {id:'deployment', label:'🚀 APK VƏ YAYIM'},
              {id:'users', label:'İSTİFADƏÇİLƏR'},
              {id:'notifications', label:'TELEGRAM'},
              {id:'storage', label:'MEDİA ANBARI'},
              {id:'config', label:'BAZA AYARI'},
              {id:'system', label:'⚙️ SİSTEM'},
            ].map((tab) => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`px-8 py-5 text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === tab.id ? 'bg-sky-500/10 text-sky-400 border-b-2 border-sky-400' : 'text-slate-500 hover:text-slate-300'}`}>
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-8 md:p-10">
            {activeTab === 'deployment' && (
              <div className="space-y-10 animate-in fade-in">
                {/* APK BÖLMƏSİ */}
                <div className="bg-gradient-to-br from-indigo-950 to-slate-900 p-8 rounded-[2rem] border border-white/10">
                  <h4 className="text-xl font-black text-white mb-4 uppercase">📱 ANDROID APK YARATMAQ</h4>
                  <p className="text-xs text-slate-400 mb-6 leading-relaxed">Proqramı həqiqi Android paketi (.apk) kimi istifadəçilərə paylamaq üçün:</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <p className="text-[10px] font-black text-sky-400 uppercase tracking-widest">Yol 1: Peşəkar (Android Studio ilə)</p>
                      <div className="bg-black/40 rounded-xl p-4 font-mono text-[10px] text-slate-300 space-y-2">
                        <p>npm run build</p>
                        <p>npx cap sync</p>
                        <p>npx cap open android</p>
                      </div>
                      <p className="text-[9px] text-slate-500 italic">Bu yol ilə siz özəl ikonlu APK yarada bilərsiniz.</p>
                    </div>
                    
                    <div className="space-y-4">
                      <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Yol 2: Sürətli (Web-to-APK)</p>
                      <p className="text-[11px] text-slate-300">GitHub Pages linkinizi yaratdıqdan sonra <b>pwabuilder.com</b> saytına daxil olub linki yapışdırın. Sayt sizin üçün bir neçə saniyəyə hazır APK faylı hazırlayacaq.</p>
                      <a href="https://www.pwabuilder.com" target="_blank" className="inline-block px-4 py-2 bg-emerald-600 rounded-lg text-[9px] font-black uppercase">SAYTA KEÇİD ET</a>
                    </div>
                  </div>
                </div>

                {/* GITHUB PAGES BÖLMƏSİ */}
                <div className="bg-black/20 p-8 rounded-[2rem] border border-white/5">
                  <h4 className="text-xl font-black text-white mb-4 uppercase">🌐 GİTHUB CANLI LİNK</h4>
                  <p className="text-xs text-slate-400 mb-6 leading-relaxed">Kodu GitHub-a yükləyin və hamı üçün eyni bazaya bağlı canlı linki aktivləşdirin:</p>
                  <div className="bg-black/40 rounded-xl p-6 font-mono text-[11px] text-sky-400 border border-white/5 space-y-1">
                    <p>git init</p>
                    <p>git add .</p>
                    <p>git commit -m "Deployment v1.0"</p>
                    <p>git branch -M main</p>
                    <p>git remote add origin https://github.com/ISTIFADECI/REPO.git</p>
                    <p>git push -u origin main</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'users' && (
              <div className="space-y-6">
                 {/* İstifadəçi əlavə etmə formu eyni qalır */}
                 <div className="p-6 bg-white/5 rounded-2xl border border-white/5">
                    <h5 className="text-[10px] font-black text-sky-400 uppercase mb-4">Yeni Əməkdaş Əlavə Et</h5>
                    <div className="grid grid-cols-2 gap-4">
                       <input type="text" placeholder="Ad" className="p-4 rounded-xl bg-black/40 border border-white/10 text-white text-sm" value={newUser.username} onChange={e => setNewUser({...newUser, username: e.target.value})} />
                       <input type="password" placeholder="Şifrə" className="p-4 rounded-xl bg-black/40 border border-white/10 text-white text-sm" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} />
                    </div>
                    <button onClick={async () => {
                      if(newUser.username && newUser.password) {
                        await saveUser({...newUser, profilePicture: ''});
                        setNewUser({username: '', password: '', role: 'user'});
                        loadUsers();
                      }
                    }} className="w-full mt-4 py-4 bg-sky-600 rounded-xl font-black text-xs">ƏLAVƏ ET</button>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {users.map(u => (
                      <div key={u.username} className="p-4 bg-white/5 border border-white/5 rounded-2xl flex justify-between items-center">
                        <span className="font-bold text-white">{u.username} <span className="text-[10px] text-slate-500">({u.role})</span></span>
                        {currentUser.username !== u.username && (
                          <button onClick={() => deleteUser(u.username).then(loadUsers)} className="text-red-500"><Icons.Trash /></button>
                        )}
                      </div>
                    ))}
                 </div>
              </div>
            )}

            {activeTab === 'system' && (
              <div className="space-y-6">
                <div className="p-6 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl flex items-center justify-between">
                   <div>
                      <h4 className="font-black text-emerald-400 uppercase text-sm">Bulud Sinxronizasiyası</h4>
                      <p className="text-[11px] text-slate-400">{diagStatus.result}</p>
                   </div>
                   <button onClick={runDiagnostics} className="px-4 py-2 bg-emerald-600 rounded-lg text-[10px] font-black">YOXLA</button>
                </div>
                <button onClick={handleDownloadBackup} className="w-full py-4 bg-sky-600 rounded-2xl font-black text-xs">BÜTÜN BAZANI JSON OLARAQ ENDİR</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
