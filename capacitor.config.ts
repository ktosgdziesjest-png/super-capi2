import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'pl.supercapibara.game',
  appName: 'Super Capibara',
  webDir: 'dist',
  backgroundColor: '#5C94FC',
  android: {
    backgroundColor: '#5C94FC',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
