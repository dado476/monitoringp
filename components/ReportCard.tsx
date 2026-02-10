
import React, { useState } from 'react';
import { Report, Role } from '../types';
import { STATUS_OPTIONS, Icons, LOCATIONS, SOURCES } from '../constants';
import { addFollowUp, uploadMedia, deleteReport, updateReport, getCloudStatus } from '../services/storageService';
import { getWhatsAppShareLink } from '../services/notificationService';

interface ReportCardProps {
  report: Report;
  userRole: Role;
  onRefresh: () => void;
}

const ReportCard: React.FC<ReportCardProps> = ({ report, userRole, onRefresh }) => {
  const [showFollowUp, setShowFollowUp] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [editData, setEditData] = useState({ 
    insaEden: report.insaEden, 
    erazi: report.erazi, 
    sahe: report.sahe, 
    qeyd: report.qeyd,
    menbe: report.menbe || '',
    koordinat: report.koordinat || '',
    media: [...(report.media || [])]
  });
  
  const [followUpNote, setFollowUpNote] = useState('');
  const [followUpStatus, setFollowUpStatus] = useState(report.status);
  const [followUpMedia, setFollowUpMedia] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'media' | 'edit-media') => {
    if (e.target.files) {
      const files = Array.from(e.target.files) as File[];
      setLoading(true);
      try {
        const urls = await Promise.all(files.map(file => uploadMedia(file)));
        if (type === 'media') setFollowUpMedia(prev => [...prev, ...urls]);
        else if (type === 'edit-media') setEditData(prev => ({ ...prev, media: [...prev.media, ...urls] }));
      } finally { setLoading(false); }
    }
  };

  const removeEditImage = (index: number) => {
    setEditData(prev => ({ ...prev, media: prev.media.filter((_, i) => i !== index) }));
  };

  const handleFollowUpSubmit = async () => {
    if (!followUpNote) return alert("Qeyd mütləqdir!");
    setLoading(true);
    try {
      await addFollowUp(report.id, { qeyd: followUpNote, status: followUpStatus, media: followUpMedia });
      setShowFollowUp(false);
      onRefresh();
    } finally { setLoading(false); }
  };

  const handleDelete = async () => {
    if (window.confirm("Bu monitorinq silinsin?")) {
      await deleteReport(report.id);
      onRefresh();
    }
  };

  const handleSaveEdit = async () => {
    setLoading(true);
    try {
      await updateReport(report.id, editData);
      setIsEditing(false);
      onRefresh();
    } finally { setLoading(false); }
  };

  const openInGoogleMaps = () => {
    if (report.koordinat) window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(report.koordinat)}`, '_blank');
  };

  const shareOnWhatsApp = () => {
    window.open(getWhatsAppShareLink(report), '_blank');
  };

  const renderImage = (imgUrl: string, isBig: boolean = false) => {
    if (!imgUrl || imgUrl === 'LOCAL_PURGED') {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-dragon-navy/50 text-slate-600 p-4">
          <Icons.Trash />
          <span className="text-[8px] font-black uppercase mt-2">Şəkil təmizlənib</span>
        </div>
      );
    }
    return (
      <img 
        src={imgUrl} 
        className={`${isBig ? 'max-h-[90vh] max-w-[95vw] object-contain rounded-lg shadow-2xl animate-in zoom-in' : 'w-full h-full object-cover transition-transform duration-500 hover:scale-105'}`}
        onClick={(e) => { if (!isBig) { e.stopPropagation(); setSelectedImage(imgUrl); } }} 
      />
    );
  };

  return (
    <>
      <div className="bg-[#0f172a] rounded-[2.5rem] border border-white/5 shadow-xl overflow-hidden flex flex-col group hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-500 relative">
        
        {/* Offline Badge */}
        {!report.created_at && (
            <div className="absolute top-4 left-4 z-10 px-3 py-1 bg-amber-500/20 text-amber-500 border border-amber-500/30 rounded-full text-[8px] font-black uppercase tracking-widest backdrop-blur-md">
                Yalnız Yerli (Sinxron deyil)
            </div>
        )}

        {userRole === 'admin' && !isEditing && (
          <div className="absolute top-4 right-4 z-10 flex gap-2">
            <button onClick={() => setIsEditing(true)} className="p-2.5 bg-[#1e293b]/90 backdrop-blur shadow-lg rounded-xl text-sky-400 hover:bg-sky-500 hover:text-white transition-all border border-white/5"><Icons.Edit /></button>
            <button onClick={handleDelete} className="p-2.5 bg-[#1e293b]/90 backdrop-blur shadow-lg rounded-xl text-red-500 hover:bg-red-500 hover:text-white transition-all border border-white/5"><Icons.Trash /></button>
          </div>
        )}

        <div className={`grid ${isEditing ? 'grid-cols-3' : 'grid-cols-2'} gap-0.5 bg-black/20 aspect-video relative overflow-hidden`}>
          {isEditing ? (
            <>
              {editData.media.map((img, i) => (
                <div key={i} className="relative aspect-square overflow-hidden bg-dragon-navy">
                  {renderImage(img)}
                  <button onClick={() => removeEditImage(i)} className="absolute top-1 right-1 p-1.5 bg-red-600/80 text-white rounded-lg"><Icons.Trash /></button>
                </div>
              ))}
              <div className="relative aspect-square bg-sky-500/5 flex items-center justify-center border-2 border-dashed border-sky-500/20">
                <input type="file" multiple accept="image/*" onChange={e => handleFileChange(e, 'edit-media')} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                <Icons.Plus />
              </div>
            </>
          ) : (
            (report.media && report.media.length > 0 ? report.media.slice(0, 4) : ['']).map((img, i) => (
              <div key={i} className="relative overflow-hidden cursor-pointer h-full bg-[#1e293b] flex items-center justify-center">
                 {renderImage(img)}
                 {i === 3 && report.media.length > 4 && (
                   <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white font-black text-xs">+{report.media.length - 4}</div>
                 )}
              </div>
            ))
          )}
        </div>

        <div className="p-6 md:p-8 flex flex-col flex-1">
          {isEditing ? (
            <div className="space-y-4">
              <input className="w-full px-4 py-3 rounded-xl bg-black/20 border border-white/10 font-bold text-sm text-white outline-none" value={editData.insaEden} onChange={e => setEditData({...editData, insaEden: e.target.value})} />
              <div className="grid grid-cols-2 gap-3">
                <select className="w-full px-4 py-3 rounded-xl bg-black/20 border border-white/10 font-bold text-sm text-white" value={editData.erazi} onChange={e => setEditData({...editData, erazi: e.target.value})}>
                  {LOCATIONS.map(loc => <option key={loc} value={loc}>{loc}</option>)}
                </select>
                <input className="w-full px-4 py-3 rounded-xl bg-black/20 border border-white/10 font-bold text-sm text-white" value={editData.sahe} onChange={e => setEditData({...editData, sahe: e.target.value})} />
              </div>
              <button onClick={handleSaveEdit} disabled={loading} className="w-full py-4 bg-sky-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-sky-500/20">DƏYİŞİKLİYİ SAXLA</button>
            </div>
          ) : (
            <>
              <div className="flex justify-between items-start mb-4">
                <span className={`text-[9px] font-black px-3 py-1.5 rounded-xl uppercase tracking-widest ${report.status.includes('Qanunsuz') ? 'bg-red-500/10 text-red-400' : 'bg-sky-500/10 text-sky-400'}`}>{report.status}</span>
                <button onClick={shareOnWhatsApp} className="p-2 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center gap-1.5 px-3">
                  <span className="text-[8px] font-black uppercase">WhatsApp</span>
                </button>
              </div>

              <h3 className="font-black text-white text-xl mb-4 leading-tight">{report.insaEden}</h3>
              
              <div className="grid grid-cols-1 gap-3 mb-6">
                <button onClick={openInGoogleMaps} className="flex items-center gap-3 p-3 bg-black/20 rounded-2xl border border-white/5 hover:border-sky-500/30 transition-all text-left">
                  <div className="p-2 bg-sky-500/10 rounded-xl text-sky-400"><Icons.MapPin /></div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[8px] font-black text-slate-500 uppercase">Ərazi</span>
                    <span className="text-[11px] font-bold text-slate-200 truncate">{report.erazi}</span>
                  </div>
                </button>

                <div className="flex gap-3">
                  <div className="flex-1 flex items-center gap-3 p-3 bg-black/20 rounded-2xl">
                    <div className="p-2 bg-sky-500/10 rounded-xl text-sky-400"><Icons.Area /></div>
                    <div className="flex flex-col">
                      <span className="text-[8px] font-black text-slate-500 uppercase">Sahə</span>
                      <span className="text-[11px] font-bold text-slate-200">{report.sahe}</span>
                    </div>
                  </div>
                  <div className="flex-1 flex items-center gap-3 p-3 bg-black/20 rounded-2xl">
                    <div className="p-2 bg-sky-500/10 rounded-xl text-sky-400"><Icons.Calendar /></div>
                    <div className="flex flex-col">
                      <span className="text-[8px] font-black text-slate-500 uppercase">Tarix</span>
                      <span className="text-[11px] font-bold text-slate-200">{report.tarih}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-black/20 rounded-2xl border border-dashed border-white/5 mb-6">
                <p className="text-[11px] text-slate-400 font-medium leading-relaxed italic">"{report.qeyd || 'Qeyd yoxdur'}"</p>
              </div>

              <button 
                onClick={() => setShowFollowUp(!showFollowUp)}
                className="w-full py-4 bg-sky-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-sky-500 transition-all shadow-lg active:scale-[0.98]"
              >
                {showFollowUp ? 'Tarixçəni Bağla' : 'Tarixçə / Növbəti Addım'}
              </button>
            </>
          )}
        </div>

        {showFollowUp && (
          <div className="p-6 md:p-8 bg-black/30 border-t border-white/5 space-y-6 animate-in slide-in-from-bottom-4">
            <div className="space-y-4">
              <textarea className="w-full p-4 rounded-xl bg-black/20 border border-white/10 text-white font-medium text-xs min-h-[80px] outline-none" placeholder="Yeni müşahidə..." value={followUpNote} onChange={e => setFollowUpNote(e.target.value)} />
              <button onClick={handleFollowUpSubmit} disabled={loading} className="w-full py-4 bg-sky-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg disabled:opacity-50">ƏLAVƏ ET</button>
            </div>
            <div className="space-y-4 pt-4 border-t border-white/5 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {report.history?.slice().reverse().map((h, idx) => (
                  <div key={idx} className="relative pl-6 border-l-2 border-sky-500/30 py-1">
                    <div className="absolute -left-[7px] top-2 w-3 h-3 rounded-full bg-sky-500 ring-4 ring-[#020617]"></div>
                    <div className="text-[9px] font-black text-sky-400">{h.tarix}</div>
                    <p className="text-[11px] text-slate-300 font-medium leading-relaxed">{h.qeyd}</p>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>

      {selectedImage && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4 cursor-zoom-out" onClick={() => setSelectedImage(null)}>
          <div className="absolute top-5 right-5"><button className="p-4 bg-white/10 text-white rounded-full">X</button></div>
          {renderImage(selectedImage, true)}
        </div>
      )}
    </>
  );
};

export default ReportCard;
