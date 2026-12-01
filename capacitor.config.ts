import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.radstash.app',
  appName: 'RadStash',
  webDir: 'out',
  // Offline mode: no `server.url` — the WebView loads the bundled static
  // export from local assets (capacitor://localhost). Cloud sync uses the
  // absolute production URL directly from the sync button, so no server.url
  // is needed. Setting server.url here would make the WebView load the live
  // website and break complete offline capability.
  plugins: {
    SplashScreen: {
      // The splash stays up until the app calls SplashScreen.hide() —
      // the TVLoader web overlay takes over as the animated loading screen.
      launchAutoHide: false,
      backgroundColor: '#050505',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
  },
};

export default config;
