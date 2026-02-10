
import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.agcabedi.monitor',
  appName: 'Agcabedi Monitor',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: true // Supabase ilə rahat bağlantı üçün
  }
};

export default config;
