
import React, { useState, useEffect } from 'react';
import { LOCATIONS, SOURCES, Icons } from '../constants';
import { saveReport, uploadMedia } from '../services/storageService';
import { sendTelegramNotification } from '../services/notificationService';
import { User } from '../types';

interface ReportFormProps {
  user: User;
  onSuccess: () => void;
}

const ReportForm: React.FC<ReportFormProps> = ({ user, onSuccess }) => {
  useEffect(() => {
    // Yalnız əgər localStorage-da yoxdursa default dəyərləri yazırıq.
    if (!localStorage.getItem('agcabedi_tg_token')) {
      localStorage.setItem('agcabedi_tg_token', '8252224838:AAHr5O4iPpdUzTXXWdqO9A5BCaXN06n4bJw');
    }
    if (!localStorage.getItem('agcabedi_tg_chatid')) {
      localStorage.setItem('agcabedi_tg_chatid', '-1003618869895');
    }
  }, []);

  const [formData, setFormData] = useState({
    insaEden: '', erazi: '', kuce: '', saheVal: '', saheUnit: 'kv/m', koordinat: '', menbe: '', qeyd: '',
  });
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isSuccess, setIsSuccess] = useState(false);

  const getGPS = () => {
    navigator.geolocation.getCurrentPosition(
      (pos) => setFormData({ ...formData, koordinat: `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}` }),
      () => alert("GPS icazəsi alınmadı.")
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.insaEden || !formData.erazi || files.length === 0) return alert("Zəruri sahələri doldurun və şəkil seçin!");

    setLoading(true);
    setUploadProgress(5);

    try {
      const mediaUrls = [];
      for(let i=0; i<files.length; i++) {
        const url = await uploadMedia(files[i]);
        mediaUrls.push(url);
        setUploadProgress(Math.round(5 + ((i + 1) / files.length) * 85));
      }

      const report = await saveReport({
        insaEden: formData.insaEden,
        erazi: formData.erazi + (formData.kuce ? ` (${formData.kuce})` : ''),
        sahe: formData.saheVal ? `${formData.saheVal} ${formData.saheUnit}` : 'Məlum deyil',
        koordinat: formData.koordinat,
        media: mediaUrls,
        menbe: formData.menbe,
        qeyd: formData.qeyd,
        createdBy: user.username
      });

      sendTelegramNotification(report).catch(() => {});
      setIsSuccess(true);
      setTimeout(() => onSuccess(), 2000);
    } catch (err: any) {
      alert(`Xəta: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="max-w-2xl mx-auto glass rounded-[3rem] p-16 text-center animate-in zoom-in border-sky-500/20 shadow-[0_0_50px_rgba(14,165,233,0.1)]">
        <div className="w-20 h-20 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_0_20px_rgba(16,185,129,0.5)]">
          <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <h2 className="text-2xl font-black text-white mb-2 uppercase">QEYDƏ ALINDI</h2>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto glass rounded-[2.5rem] border-white/5 shadow-2xl overflow-hidden mb-10">
      <div className="p-8 bg-sky-500/5 border-b border-white/5 relative">
        <h3 className="font-black text-white text-xl tracking-tight uppercase">Yeni Monitorinq Qeydi</h3>
        {loading && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/5 overflow-hidden">
             <div className="bg-sky-500 h-full transition-all duration-300" style={{width: `${uploadProgress}%`}}></div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-8 space-y-6">
        <div className="space-y-1.5">
          <label className="text-[10px] font-black text-sky-400 uppercase ml-2 tracking-widest">İnşa edən (ASA)</label>
          <input type="text" className="w-full px-6 py-4 rounded-2xl bg-black/30 border border-white/5 focus:border-sky-500 text-white outline-none font-bold" value={formData.insaEden} onChange={(e) => setFormData({ ...formData, insaEden: e.target.value })} required />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
             <label className="text-[10px] font-black text-sky-400 uppercase ml-2 tracking-widest">Ərazi</label>
             <select className="w-full px-6 py-4 rounded-2xl bg-black/30 border border-white/5 text-white outline-none font-bold" value={formData.erazi} onChange={(e) => setFormData({ ...formData, erazi: e.target.value })} required>
                <option value="">Seçin</option>
                {LOCATIONS.map(loc => <option key={loc} value={loc} className="bg-[#0f172a]">{loc}</option>)}
             </select>
          </div>
          <div className="space-y-1.5">
             <label className="text-[10px] font-black text-sky-400 uppercase ml-2 tracking-widest">Küçə / Məhəllə</label>
             <input type="text" className="w-full px-6 py-4 rounded-2xl bg-black/30 border border-white/5 text-white outline-none font-bold" value={formData.kuce} onChange={(e) => setFormData({ ...formData, kuce: e.target.value })} />
          </div>
        </div>

        {/* Sahə və GPS bölməsi asimmetrik grid ilə: Sahə daha qısa (2/5), GPS daha uzun (3/5) */}
        <div className="grid grid-cols-5 gap-4">
          <div className="space-y-1.5 col-span-2">
            <label className="text-[10px] font-black text-sky-400 uppercase ml-2 tracking-widest">Sahə</label>
            <div className="flex gap-2">
              <input type="number" className="flex-1 px-4 py-4 rounded-2xl bg-black/30 border border-white/5 text-white outline-none font-bold min-w-0" value={formData.saheVal} onChange={(e) => setFormData({ ...formData, saheVal: e.target.value })} />
              <select className="w-20 px-2 py-4 rounded-2xl bg-black/30 text-white font-black text-[10px]" value={formData.saheUnit} onChange={(e) => setFormData({ ...formData, saheUnit: e.target.value })}>
                <option value="kv/m" className="bg-[#0f172a]">kv/m</option>
                <option value="ha" className="bg-[#0f172a]">ha</option>
              </select>
            </div>
          </div>
          <div className="space-y-1.5 col-span-3">
            <label className="text-[10px] font-black text-sky-400 uppercase ml-2 tracking-widest">GPS Koordinat</label>
            <div className="flex gap-2">
              <input type="text" className="flex-1 px-4 py-4 rounded-2xl bg-black/30 border border-white/5 text-white outline-none font-bold text-[10px]" value={formData.koordinat} readOnly />
              <button type="button" onClick={getGPS} className="p-4 bg-sky-600 text-white rounded-2xl shadow-lg hover:bg-sky-500 active:scale-95 transition-all"><Icons.MapPin /></button>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
           <label className="text-[10px] font-black text-sky-400 uppercase ml-2 tracking-widest">Şəkillər *</label>
           <div className="relative group border-2 border-dashed border-white/10 rounded-[2rem] p-10 text-center hover:bg-sky-500/5 hover:border-sky-500/30 transition-all">
            <input type="file" multiple accept="image/*" onChange={(e) => e.target.files && setFiles(Array.from(e.target.files))} className="absolute inset-0 opacity-0 cursor-pointer" />
            <div className="flex flex-col items-center">
              <Icons.Upload />
              <span className="mt-2 font-black text-slate-400">{files.length > 0 ? `${files.length} Şəkil seçildi` : 'Şəkilləri yüklə'}</span>
            </div>
          </div>
        </div>

        <button type="submit" disabled={loading} className="w-full py-5 rounded-2xl bg-sky-600 text-white font-black text-lg shadow-xl shadow-sky-500/20 hover:bg-sky-500 active:scale-[0.98] transition-all">
          {loading ? 'YADDA SAXLANILIR...' : 'MONİTORİNQİ TƏSDİQLƏ'}
        </button>
      </form>
    </div>
  );
};

export default ReportForm;
