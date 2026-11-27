import React, { useEffect, useState } from 'react';
import { Gamepad2, GraduationCap, Crosshair, SlidersHorizontal, Sun, Moon, HelpCircle, UserCheck } from 'lucide-react';
import { useSettingsStore } from './store/useSettingsStore';
import { useUserJournalStore } from './store/useUserJournalStore';
import { SimulatorPage } from './pages/SimulatorPage';
import { AcademyPage } from './pages/AcademyPage';
import { AnalyzerPage } from './pages/AnalyzerPage';
import { QuickSettingsDrawer } from './components/common/QuickSettingsDrawer';
import { ModeHelpModal } from './components/common/ModeHelpModal';
import { AuthJournalModal } from './components/common/AuthJournalModal';

type MainRoute = 'simulator' | 'academy' | 'analyzer';

export const App: React.FC = () => {
  const settings = useSettingsStore() as unknown as Record<string, unknown>;
  const theme = (settings.theme as string | undefined) ?? 'dark';
  const isDark = theme === 'dark';

  const [route, setRoute] = useState<MainRoute>('simulator');
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [helpOpen, setHelpOpen] = useState<boolean>(false);
  const { currentUser, openModal: openJournalModal } = useUserJournalStore();

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const toggleTheme = () => {
    const fn = settings.setTheme;
    if (typeof fn === 'function') {
      (fn as (t: 'dark' | 'light') => void)(isDark ? 'light' : 'dark');
    }
  };

  const navItems: Array<{ id: MainRoute; label: string; shortLabel: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'simulator', label: 'Simulator & Roguelike', shortLabel: 'โต๊ะจำลอง', icon: Gamepad2 },
    { id: 'academy', label: 'Poker Academy', shortLabel: 'บทเรียน', icon: GraduationCap },
    { id: 'analyzer', label: '3s Spot Analyzer', shortLabel: 'วิเคราะห์ไพ่', icon: Crosshair },
  ];

  return (
    <div className="h-[100dvh] overflow-hidden flex flex-col bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <header className="shrink-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-5 h-12 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-emerald-600 text-white font-black text-sm flex items-center justify-center shadow">
              ♠♥
            </div>
            <div className="truncate">
              <div className="font-black text-sm sm:text-base tracking-tight truncate">
                Adaptive Poker Academy
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 hidden sm:block">
                Hybrid AI Coach • Roguelike Tower • Offline-Ready
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRoute(item.id)}
                  className={[
                    'px-3.5 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 transition',
                    active
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60',
                  ].join(' ')}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openJournalModal(currentUser ? 'stats' : 'auth')}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold transition"
            >
              <UserCheck className="w-4 h-4" />
              <span>{currentUser ? `${currentUser} • สถิติ` : 'เข้าสู่ระบบ / สถิติ'}</span>
            </button>

            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 text-xs font-extrabold transition"
            >
              <HelpCircle className="w-4 h-4" />
              <span>วิธีเล่น & ถาม AI</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title="สลับโหมดมืด/สว่าง"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold shadow transition"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">ตัวช่วย & AI</span>
            </button>
          </div>
        </div>
      </header>

      <main
        className={[
          'flex-1 min-h-0 pb-16 md:pb-0',
          route === 'simulator'
            ? 'overflow-y-auto lg:overflow-hidden'
            : 'overflow-y-auto',
        ].join(' ')}
      >
        {route === 'simulator' && <SimulatorPage />}
        {route === 'academy' && <AcademyPage />}
        {route === 'analyzer' && <AnalyzerPage />}
      </main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md grid grid-cols-3 p-1.5 gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setRoute(item.id)}
              className={[
                'py-2 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold transition',
                active
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-500 dark:text-slate-400',
              ].join(' ')}
            >
              <Icon className="w-4 h-4" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      <QuickSettingsDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <ModeHelpModal isOpen={helpOpen} initialMode={route} onClose={() => setHelpOpen(false)} />
      <AuthJournalModal />
    </div>
  );
};

export default App;
