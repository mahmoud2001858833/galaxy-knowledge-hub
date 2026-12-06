
import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from './App.tsx';
import './index.css';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { PerfTierProvider } from "@/contexts/PerfTierContext";
import { useIdleReady } from "@/lib/perf/whenIdle";
import SafeBoundary from "@/components/common/SafeBoundary";
import { installStaleBuildRecovery, watchForNewBuild } from "@/lib/staleBuild";

installStaleBuildRecovery();
watchForNewBuild();

const queryClient = new QueryClient();

// Screen watch only matters for team/terminal users; load it after first paint, when the browser is idle.
const ScreenRecorder = lazy(() =>
  import("@/components/screenWatch/ScreenRecorder").then((m) => ({ default: m.ScreenRecorder }))
);
const IdleScreenRecorder = () => {
  const ready = useIdleReady();
  return ready ? <Suspense fallback={null}><ScreenRecorder /></Suspense> : null;
};

// Initialize Offline-First PWA Service Worker & IndexedDB Vault in the background
if (typeof window !== 'undefined') {
  window.addEventListener('load', () => {
    // loaded on demand: the service pulls in the medical-conditions data and the simulation catalogue
    import("@/services/offlineCacheService")
      .then(({ offlineCacheService }) => offlineCacheService.initializeOfflineVault())
      .catch(() => {});
  });
}

// damij-jo.life serves the Damij platform at the root path (handled in App router).

// Make sure React is correctly initialized before rendering
const root = ReactDOM.createRoot(document.getElementById("root")!);
root.render(
  <React.StrictMode>
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <LanguageProvider>
          <PerfTierProvider>
            <App />
            <Toaster />
            {/* outside the router: without its own boundary a failure here would blank the whole app */}
            <SafeBoundary name="ScreenRecorder"><IdleScreenRecorder /></SafeBoundary>
            <SonnerToaster richColors closeButton position="top-center" />
          </PerfTierProvider>
        </LanguageProvider>
      </QueryClientProvider>
    </HelmetProvider>
  </React.StrictMode>
);
