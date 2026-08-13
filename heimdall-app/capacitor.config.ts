import type { CapacitorConfig } from '@capacitor/cli';

// appId should be a reverse-domain identifier unique to you — you can change this
// before your first real build. It becomes part of the app's bundle identifier in
// Xcode. appName is what shows under the home-screen icon.
const config: CapacitorConfig = {
  appId: 'com.heimdall.familyledger',
  appName: 'Heimdall',
  webDir: 'dist',
};

export default config;
