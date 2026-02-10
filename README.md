
# 🚀 Ağcabədi Pro Monitoring Deployment Guide

Bu tətbiqi GitHub vasitəsilə canlı linkə çevirmək üçün aşağıdakı addımları izləyin:

## 1. Yeni GitHub Repozitoriyası yaradın
GitHub hesabınızda yeni bir repozitoriya yaradın (məsələn: `agcabedi-monitoring`).

## 2. Kodu kompüterinizdən yükləyin
Terminalda (və ya VS Code terminalında) bu əmrləri icra edin:

```bash
git init
git add .
git commit -m "İlk yayım"
git branch -M main
git remote add origin https://github.com/SİZİN_İSTİFADƏÇİ_ADINIZ/REPO_ADINIZ.git
git push -u origin main
```

## 3. GitHub Pages Ayarını Aktiv Edin
1. GitHub-da repozitoriyanın **Settings** bölməsinə daxil olun.
2. Sol menyudan **Pages** seçin.
3. **Build and deployment > Source** hissəsində "GitHub Actions" seçin.

Artıq hər dəfə kodda dəyişiklik edib `push` edəndə, linkiniz avtomatik yenilənəcək!

---
**Qeyd:** Gemini AI funksiyasının işləməsi üçün GitHub repozitoriyasında **Settings > Secrets and variables > Actions** bölməsində `API_KEY` əlavə etməlisiniz (əgər server-side build istifadə edirsinizsə).
