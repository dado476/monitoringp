
import React, { useState, useEffect } from 'react';
import { Section, User } from '../types';
import { Icons } from '../constants';
import { getCloudStatus, checkSupabaseConnection, updateUserProfile, uploadMedia } from '../services/storageService';

interface LayoutProps {
  children: React.ReactNode;
  activeSection: Section;
  setSection: (section: Section) => void;
  user: User;
  onLogout: () => void;
  onUserUpdate: (updatedUser: User) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, activeSection, setSection, user, onLogout, onUserUpdate }) => {
  const [isOnline, setIsOnline] = useState(getCloudStatus());
  const [showSettings, setShowSettings] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passData, setPassData] = useState({ newPass: '', confirmPass: '' });

  useEffect(() => {
    const check = async () => {
      const res = await checkSupabaseConnection();
      setIsOnline(res.success);
    };
    check();
    const interval = setInterval(check, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleProfilePicChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setLoading(true);
      try {
        const url = await uploadMedia(e.target.files[0], 'profiles');
        await updateUserProfile(user.username, { profilePicture: url });
        onUserUpdate({ ...user, profilePicture: url });
        alert("Profil şəkli yeniləndi!");
      } catch (err) {
        alert("Şəkil yüklənərkən xəta!");
      } finally {
        setLoading(false);
      }
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passData.newPass !== passData.confirmPass) return alert("Şifrələr uyğun deyil!");
    if (passData.newPass.length < 4) return alert("Şifrə ən azı 4 simvol olmalıdır!");
    
    setLoading(true);
    try {
      await updateUserProfile(user.username, { password: passData.newPass });
      alert("Şifrə uğurla dəyişdirildi!");
      setPassData({ newPass: '', confirmPass: '' });
      setShowSettings(false);
    } catch (err) {
      alert("Xəta baş verdi!");
    } finally {
      setLoading(false);
    }
  };

  const menuItems = [
    { id: Section.DASHBOARD, label: 'Panel', icon: <Icons.Layout /> },
    { id: Section.NEW_MONITORING, label: 'Yeni Monitorinq', icon: <Icons.Plus /> },
    { id: Section.LIST, label: 'Monitorinqlər', icon: <Icons.List /> },
    { id: Section.ACTIONS_LOG, label: 'Tədbir və Sənəd', icon: <Icons.Download /> },
    { id: Section.SEARCH, label: 'Axtarış', icon: <Icons.Search /> },
    { id: Section.AI_SUMMARY, label: 'AI Analiz', icon: <Icons.Sparkles /> },
  ];

  return (
    <div className="flex h-screen w-full overflow-hidden flex-col md:flex-row bg-[#020617]">
      {/* SIDEBAR */}
      <aside className="hidden md:flex w-72 bg-gradient-to-b from-[#0f172a] to-[#020617] text-white flex-col z-20 border-r border-white/5 shadow-2xl">
        <div className="p-8 border-b border-white/5">
          <div className="flex items-center gap-3">
             <div className="w-8 h-8 rounded-lg bg-sky-500 shadow-[0_0_15px_rgba(14,165,233,0.5)] flex items-center justify-center">
                <Icons.Sparkles />
             </div>
             <span className="text-white font-black text-xl tracking-tighter uppercase block">PRO MONITOR</span>
          </div>
          <p className="text-[8px] font-black text-sky-400/50 uppercase tracking-[0.4em] mt-2 ml-1">Ağcabədi Rayonu</p>
        </div>
        
        <nav className="flex-1 py-8 px-4 space-y-2 overflow-y-auto">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setSection(item.id)}
              className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all duration-300 border ${
                activeSection === item.id 
                  ? 'bg-sky-500/10 text-sky-400 border-sky-500/30 shadow-[inset_0_0_15px_rgba(14,165,233,0.1)]' 
                  : 'text-slate-500 border-transparent hover:bg-white/5 hover:text-slate-300'
              }`}
            >
              <div className={activeSection === item.id ? 'text-sky-400' : 'opacity-40'}>
                {item.icon}
              </div>
              <span className="font-bold text-sm tracking-tight">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-6 border-t border-white/5">
          <button onClick={onLogout} className="w-full py-4 rounded-2xl bg-white/5 text-slate-500 hover:bg-red-500/10 hover:text-red-400 text-[10px] font-black uppercase tracking-widest transition-all border border-white/5">
            Sistemdən Çıxış
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-[#020617]">
        {/* Header */}
        <header className="h-20 glass px-8 flex items-center justify-between shrink-0 z-10">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-black text-white uppercase tracking-tight">
              {menuItems.find(m => m.id === activeSection)?.label}
            </h2>
            <div className={`h-2 w-2 rounded-full ${isOnline ? 'bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.8)]' : 'bg-red-500'} animate-pulse`}></div>
          </div>

          <div 
            onClick={() => setShowSettings(true)}
            className="flex items-center gap-4 cursor-pointer hover:opacity-80 transition-all p-2 rounded-2xl hover:bg-white/5"
          >
             <div className="flex flex-col items-end mr-2">
                <span className="text-[10px] font-black text-white uppercase tracking-wider">{user.username}</span>
                <span className="text-[8px] font-bold text-sky-400 uppercase tracking-widest">{user.role}</span>
             </div>
             <div className="w-10 h-10 rounded-2xl bg-sky-500/20 shadow-xl flex items-center justify-center overflow-hidden border border-sky-500/30">
                {user.profilePicture ? (
                  <img src={user.profilePicture} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-sky-400 font-black text-xs">{user.username[0].toUpperCase()}</span>
                )}
             </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 md:p-10 pb-24 md:pb-10 custom-scrollbar relative">
          <div className="absolute top-0 right-0 w-96 h-96 bg-sky-600/10 blur-[120px] rounded-full -mr-48 -mt-48 pointer-events-none"></div>
          <div className="max-w-7xl mx-auto relative z-10">
            {children}
          </div>
        </div>

        {/* Mobile Nav */}
        <nav className="md:hidden fixed bottom-6 left-6 right-6 bg-[#0f172a]/90 backdrop-blur-xl border border-white/10 px-4 py-4 flex justify-around items-center z-30 rounded-[2rem] shadow-2xl">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setSection(item.id)}
              className={`p-2 rounded-xl transition-all ${
                activeSection === item.id 
                  ? 'text-sky-400 scale-110' 
                  : 'text-slate-500'
              }`}
            >
              {item.icon}
            </button>
          ))}
        </nav>
      </div>

      {/* PROFIL SETTINGS MODAL */}
      {showSettings && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-dragon-deep/80 backdrop-blur-md animate-in fade-in">
          <div className="glass w-full max-w-md rounded-[3rem] overflow-hidden border-white/10 shadow-[0_50px_100px_rgba(0,0,0,0.8)] relative">
            <button 
              onClick={() => setShowSettings(false)}
              className="absolute top-6 right-6 w-10 h-10 flex items-center justify-center bg-white/5 rounded-full text-slate-400 hover:text-white transition-all"
            >
              ✕
            </button>

            <div className="p-10">
              <div className="text-center mb-10">
                <div className="relative inline-block group mb-6">
                  <div className="w-24 h-24 rounded-[2rem] bg-sky-500/20 border-2 border-sky-500/30 overflow-hidden shadow-2xl mx-auto">
                    {user.profilePicture ? (
                      <img src={user.profilePicture} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-sky-400 text-2xl font-black">{user.username[0].toUpperCase()}</div>
                    )}
                  </div>
                  <label className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 rounded-[2rem] cursor-pointer transition-all">
                    <Icons.Upload />
                    <input type="file" className="hidden" accept="image/*" onChange={handleProfilePicChange} />
                  </label>
                  {loading && <div className="absolute inset-0 bg-black/40 rounded-[2rem] flex items-center justify-center"><div className="w-5 h-5 border-2 border-sky-500 border-t-transparent animate-spin rounded-full"></div></div>}
                </div>
                <h3 className="text-xl font-black text-white uppercase tracking-tight">{user.username}</h3>
                <p className="text-[10px] font-bold text-sky-400 uppercase tracking-widest mt-1">Profil Tənzimləmələri</p>
              </div>

              <form onSubmit={handlePasswordChange} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Yeni Şifrə</label>
                  <input 
                    type="password" 
                    className="w-full p-4 rounded-2xl bg-black/30 border border-white/5 text-white text-sm font-bold outline-none focus:border-sky-500/50"
                    placeholder="••••••••"
                    value={passData.newPass}
                    onChange={e => setPassData({...passData, newPass: e.target.value})}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">Şifrəni Təsdiqlə</label>
                  <input 
                    type="password" 
                    className="w-full p-4 rounded-2xl bg-black/30 border border-white/5 text-white text-sm font-bold outline-none focus:border-sky-500/50"
                    placeholder="••••••••"
                    value={passData.confirmPass}
                    onChange={e => setPassData({...passData, confirmPass: e.target.value})}
                  />
                </div>
                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full py-5 bg-sky-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-sky-500/20 hover:bg-sky-500 transition-all active:scale-95 disabled:opacity-50"
                >
                  {loading ? 'YÜKLƏNİR...' : 'YENİLƏMƏNİ SAXLA'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;
