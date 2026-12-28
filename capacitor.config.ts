import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.planner2027.app',
  appName: 'Planner 2027',
  webDir: 'dist',
  android: {
    backgroundColor: '#27070d',
    allowMixedContent: true,
  },
};

export default config;
