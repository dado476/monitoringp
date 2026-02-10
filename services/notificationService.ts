
import { Report } from "../types";

export interface NotificationResult {
  success: boolean;
  message: string;
}

// Default fallbacks
const DEFAULT_TOKEN = '8252224838:AAHr5O4iPpdUzTXXWdqO9A5BCaXN06n4bJw';
const DEFAULT_CHAT_ID = '-1003618869895';

const base64ToBlob = (base64: string): Blob => {
  const byteString = atob(base64.split(',')[1]);
  const mimeString = base64.split(',')[0].split(':')[1].split(';')[0];
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new Blob([ab], { type: mimeString });
};

export const sendTelegramNotification = async (report?: Report, isTest: boolean = false): Promise<NotificationResult> => {
  const token = (localStorage.getItem('agcabedi_tg_token') || DEFAULT_TOKEN).trim();
  const chatId = (localStorage.getItem('agcabedi_tg_chatid') || DEFAULT_CHAT_ID).trim();

  if (!token || !chatId) {
    return { success: false, message: "Bot Token və ya Chat ID tapılmadı." };
  }

  let text = "";
  if (isTest) {
    text = `✅ *Sistem Testi*\n\nAğcabədi Pro Monitoring sistemi ilə bağlantı uğurla quruldu!`;
  } else if (report) {
    const mapsUrl = report.koordinat ? `https://www.google.com/maps?q=${encodeURIComponent(report.koordinat)}` : null;
    
    text = `🚨 *YENİ MONİTORİNQ* 🚨\n\n` +
           `🏗️ *İnşa edən:* ${report.insaEden}\n` +
           `📍 *Ərazi:* ${report.erazi}\n` +
           (mapsUrl ? `🗺️ *Lokasiya:* [Xəritədə bax](${mapsUrl})\n` : '') +
           `📊 *Status:* ${report.status}\n` +
           `📅 *Tarix:* ${report.tarih}\n\n` +
           `📝 *Qeyd:* ${report.qeyd || 'Yoxdur'}`;
  }

  try {
    const hasMedia = report && report.media && report.media.length > 0;
    let url = `https://api.telegram.org/bot${token}/sendMessage`;
    const formData = new FormData();
    formData.append('chat_id', chatId);
    formData.append('parse_mode', 'Markdown');

    if (hasMedia && !isTest) {
      url = `https://api.telegram.org/bot${token}/sendPhoto`;
      const firstMedia = report!.media[0];
      
      if (firstMedia.startsWith('data:')) {
        const blob = base64ToBlob(firstMedia);
        formData.append('photo', blob, 'monitoring.jpg');
      } else if (firstMedia === 'LOCAL_PURGED') {
        url = `https://api.telegram.org/bot${token}/sendMessage`;
        formData.append('text', text);
      } else {
        formData.append('photo', firstMedia);
      }
      
      if (url.includes('sendPhoto')) {
        formData.append('caption', text);
      }
    } else {
      formData.append('text', text);
    }

    const response = await fetch(url, { method: 'POST', body: formData });
    const result = await response.json();

    if (result.ok) {
      return { success: true, message: "Uğurla göndərildi." };
    } else {
      return { success: false, message: `Telegram Xətası: ${result.description || 'Naməlum'}` };
    }
  } catch (error) {
    return { success: false, message: "Bağlantı xətası." };
  }
};

export const getWhatsAppShareLink = (report: Report) => {
  const mapsUrl = report.koordinat ? `https://www.google.com/maps?q=${encodeURIComponent(report.koordinat)}` : '';
  const text = `*MONİTORİNQ HESABATI*%0A%0A` +
               `*İnşa edən:* ${report.insaEden}%0A` +
               `*Ərazi:* ${report.erazi}%0A` +
               (mapsUrl ? `*Lokasiya:* ${mapsUrl}%0A` : '') +
               `*Status:* ${report.status}%0A` +
               `*Tarix:* ${report.tarih}%0A%0A` +
               `*Qeyd:* ${report.qeyd || 'Yoxdur'}`;
  
  return `https://wa.me/?text=${text}`;
};
