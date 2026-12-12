/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect } from 'react';
import { AboutView } from './components/AboutView';
import { ExperimentsGallery } from './components/ExperimentsGallery';
import { HomeView } from './components/HomeView';
import { LessonsCenter } from './components/LessonsCenter';
import { Navbar } from './components/Navbar';
import { SandboxWorkspace } from './components/SandboxWorkspace';
import { SettingsModal } from './components/SettingsModal';
import { TutorialOverlay } from './components/TutorialOverlay';
import { useLabStore } from './store/useLabStore';

export default function App() {
  const {
    section,
    setIsFullscreen,
    setSettingsOpen,
    setTutorialStep,
    toastMessage,
  } = useLabStore();

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch(() => {});
    } else {
      document
        .exitFullscreen()
        .then(() => setIsFullscreen(false))
        .catch(() => {});
    }
  }, [setIsFullscreen]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
        setTutorialStep(null);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [setIsFullscreen, setSettingsOpen, setTutorialStep]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#080D1B] dark:text-slate-100 transition-colors">
      <Navbar onToggleFullscreen={handleToggleFullscreen} />

      {section === 'home' && <HomeView />}
      {section === 'simulations' && (
        <SandboxWorkspace onToggleFullscreen={handleToggleFullscreen} />
      )}
      {section === 'experiments' && <ExperimentsGallery />}
      {section === 'lessons' && <LessonsCenter />}
      {section === 'about' && <AboutView />}

      <SettingsModal />
      <TutorialOverlay />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#151F35] text-white border border-[#38BDF8]/40 shadow-xl text-xs font-semibold"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
