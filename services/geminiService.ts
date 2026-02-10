import { GoogleGenAI } from "@google/genai";
import { Report } from "../types";

export const generateReportsSummary = async (reports: Report[]): Promise<string> => {
  // Always use a named parameter and obtain the API key exclusively from process.env.API_KEY.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const reportSummary = reports.map(r => 
    `- İnşa edən: ${r.insaEden}, Ərazi: ${r.erazi}, Sahə: ${r.sahe}, Status: ${r.status}, Qeyd: ${r.qeyd}`
  ).join('\n');

  const prompt = `
    Aşağıda Ağcabədi rayonu üzrə aparılan tikinti monitorinqlərinin siyahısı verilmişdir. 
    Bu məlumatları təhlil edərək Azərbaycan dilində peşəkar bir xülasə hazırla. 
    Xüsusi diqqət yetir:
    1. Ümumi neçə tikinti monitorinq olunub.
    2. Ən çox hansı ərazilərdə tikinti gedir.
    3. Tikintilərin statusu haqqında statistik məlumat.
    4. Varsa, qanunsuz və ya problemli görünən hallar barədə tövsiyələr.
    
    Tikinti siyahısı:
    ${reportSummary}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    // The response features a .text property (not a method) that directly returns the string output.
    return response.text || "Xülasə hazırlamaq mümkün olmadı.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "AI xülasəsi hazırlanarkən xəta baş verdi.";
  }
};