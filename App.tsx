
import React, { useState, useEffect, useCallback } from 'react';
import { User, Section, Report, HistoryEntry } from './types.ts';
import { getReports, loginUser } from './services/storageService.ts';
import { Icons } from './constants.tsx';
import Layout from './components/Layout.tsx';
import ReportForm from './components/ReportForm.tsx';
import ReportCard from './components/ReportCard.tsx';
import Dashboard from './components/Dashboard.tsx';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [activeSection, setActiveSection] = useState<Section>(Section.DASHBOARD);
  const [reports, setReports] = useState<Report[]>([]);
  const [filteredReports, setFilteredReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [authData, setAuthData] = useState({ u: '', p: '' });
  const [authError, setAuthError] = useState('');

  const fetchReports = useCallback(async (showRefreshAnim: boolean = false) => {
    if (showRefreshAnim) setIsRefreshing(true);
    // Əgər ilk dəfədirsə loading göstər, yoxsa arxa planda yenilə (Sinxronizasiya)
    if (reports.length === 0) setLoading(true);
    
    try {
      const data = await getReports();
      // Yalnız dəyişiklik varsa state-i yenilə (Sonsuz loop-un qarşısını almaq üçün)
      if (JSON.stringify(data) !== JSON.stringify(reports)) {
        setReports(data);
        setFilteredReports(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      if (showRefreshAnim) setTimeout(() => setIsRefreshing(false), 500);
    }
  }, [reports]);

  // AVTOMATİK SİNXRONİZASİYA (Hər 30 saniyədən bir)
  useEffect(() => {
    if (user) {
      fetchReports();
      const syncInterval = setInterval(() => {
        fetchReports(false);
      }, 30000); 
      return () => clearInterval(syncInterval);
    }
  }, [user, fetchReports]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const res = await loginUser(authData.u, authData.p);
    if (res.success && res.data) {
      setUser(res.data);
    } else {
      setAuthError(res.msg || 'İstifadəçi adı və ya şifrə yanlışdır.');
    }
  };

  const handleUserUpdate = (updatedUser: User) => {
    setUser(updatedUser);
  };

  const handleExportExcel = () => {
    if (reports.length === 0) return alert("Hesabat siyahısı boşdur.");

    const headers = ["ID", "İnşa edən", "Ərazi", "Sahə", "Status", "Tarix", "Qeyd", "Koordinat", "Mənbə"];
    const rows = reports.map(r => [
      r.id,
      r.insaEden,
      r.erazi,
      r.sahe,
      r.status,
      r.tarih,
      (r.qeyd || '').replace(/[\n\r]/g, ' '),
      r.koordinat,
      r.menbe
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(val => `"${val}"`).join(','))
    ].join('\n');

    const BOM = "\ufeff";
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const today = new Date().toLocaleDateString('az-AZ').replace(/\./g, '_');
    
    link.setAttribute("href", url);
    link.setAttribute("download", `monitorinq_hesabat_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden bg-[#0a0f1a]">
        <div 
          className="absolute inset-0 z-0 bg-cover bg-center animate-slow-zoom opacity-40 grayscale"
          style={{ 
            backgroundImage: "url('https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=2069&auto=format&fit=crop')",
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900/60 to-slate-900/30 backdrop-blur-[1px]"></div>
        </div>

        <div className="w-full max-w-[420px] relative z-10 bg-white/[0.02] backdrop-blur-2xl rounded-[3rem] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.8)] border border-white/10 p-10 md:p-14 animate-in fade-in zoom-in duration-700">
          <div className="text-center mb-10">
            <div className="inline-flex p-4 bg-white/5 rounded-2xl mb-6 border border-white/10 text-white">
              <Icons.Layout />
            </div>
            <h1 className="text-4xl font-black text-white tracking-tighter uppercase">
              Monitorinq
            </h1>
            <p className="text-white/20 font-black text-[9px] uppercase tracking-[0.5em] mt-4">
              Real-Vaxt Bulud Sinxronizasiyası
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <input
              type="text"
              placeholder="İstifadəçi adı"
              className="w-full px-7 py-5 rounded-2xl bg-white/5 border border-white/10 text-white placeholder:text-white/20 focus:bg-white/10 outline-none transition-all font-bold text-sm"
              value={authData.u}
              onChange={(e) => setAuthData({ ...authData, u: e.target.value })}
            />
            <input
              type="password"
              placeholder="Şifrə"
              className="w-full px-7 py-5 rounded-2xl bg-white/5 border border-white/10 text-white placeholder:text-white/20 focus:bg-white/10 outline-none transition-all font-bold text-sm"
              value={authData.p}
              onChange={(e) => setAuthData({ ...authData, p: e.target.value })}
            />
            
            {authError && (
              <div className="text-red-400 text-[10px] font-black text-center bg-red-500/10 py-3 rounded-2xl border border-red-500/20 animate-shake uppercase">
                {authError}
              </div>
            )}
            
            <button className="w-full py-5 rounded-2xl bg-white/10 backdrop-blur-md text-white font-black text-xs uppercase tracking-[0.3em] border border-white/20 hover:bg-white/20 hover:border-white/40 transition-all active:scale-95 shadow-2xl">
              Daxil ol
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <Layout 
      user={user} 
      activeSection={activeSection} 
      setSection={setActiveSection} 
      onLogout={() => setUser(null)}
      onUserUpdate={handleUserUpdate}
    >
      {activeSection === Section.DASHBOARD && (
        <Dashboard reports={reports} onRefresh={() => fetchReports(true)} currentUser={user} />
      )}
      {activeSection === Section.NEW_MONITORING && (
        <ReportForm user={user} onSuccess={() => {
          fetchReports();
          setActiveSection(Section.LIST);
        }} />
      )}
      {activeSection === Section.LIST && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h2 className="text-2xl font-black text-white tracking-tight uppercase">Cari Monitorinqlər</h2>
            <div className="flex items-center gap-3">
              <button 
                onClick={handleExportExcel} 
                className="flex items-center gap-2 px-5 py-3 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-500/20"
              >
                <Icons.FileSpreadsheet /> Excel Yüklə
              </button>
              <button 
                onClick={() => fetchReports(true)} 
                disabled={isRefreshing}
                className={`flex items-center gap-2 px-5 py-3 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black text-white uppercase tracking-widest hover:bg-white/10 transition-all ${isRefreshing ? 'opacity-50' : ''}`}
              >
                <span className={isRefreshing ? 'animate-spin inline-block' : ''}>🔄</span>
                {isRefreshing ? 'Yenilənir...' : 'Yenilə'}
              </button>
            </div>
          </div>
          {loading && !isRefreshing ? (
             <div className="flex flex-col items-center justify-center py-20 gap-4">
                <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent animate-spin rounded-full"></div>
                <p className="text-[10px] font-black text-sky-400 uppercase tracking-widest">Məlumatlar Yüklənir...</p>
             </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredReports.map(report => (
                <ReportCard key={report.id} report={report} userRole={user.role} onRefresh={() => fetchReports(false)} />
              ))}
              {filteredReports.length === 0 && !loading && (
                <div className="col-span-full py-20 text-center glass rounded-[2.5rem] border-white/5">
                  <p className="text-slate-500 font-bold">Heç bir qeyd tapılmadı.</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Layout>
  );
};

export default App;
