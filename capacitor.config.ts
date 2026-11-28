import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.krishna.frogger',
  appName: 'Frogger',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
