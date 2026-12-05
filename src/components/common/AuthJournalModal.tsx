import React, { useState, useMemo, useRef } from 'react';
import {
  X,
  UserCheck,
  LogIn,
  UserPlus,
  LogOut,
  BarChart3,
  NotebookPen,
  Trash2,
  Download,
  Upload,
  Lock,
} from 'lucide-react';
import {
  useUserJournalStore,
  type HandJournalEntry,
  type TowerRunEntry,
  type TowerFloorLog,
  type UserAccount,
} from '../../store/useUserJournalStore';

const AVATAR_EMOJIS: string[] = [
  '😎', '🤠', '👑', '🦈', '🐯', '🦁', '🐉', '🦅', '⚽', '🎸', '🎮', '💎', '🔥', '⚡',
];

const MODE_LABELS: Record<string, string> = {
  all: 'ทุกโหมดรวมกัน',
  cash: '💵 Cash Game',
  tournament: '🏆 Tournament',
  short_deck: '⚡ Short Deck (6+)',
  roguelike: '🔥 ไต่หอคอย Roguelike',
};

export const AuthJournalModal: React.FC = () => {
  const {
    accounts,
    currentUser,
    handsByUser,
    towerRunsByUser,
    levelNotesByUser,
    isModalOpen,
    modalTab,
    openModal,
    closeModal,
    signUp,
    signIn,
    signOut,
    updateHandNote,
    deleteHandEntry,
    updateTowerRunNote,
    deleteTowerRun,
    clearUserHistory,
    verifyCurrentUserPassword,
    importJournalData,
    setLevelNote,
  } = useUserJournalStore();

  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [usernameInput, setUsernameInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [pickedEmoji, setPickedEmoji] = useState<string>('😎');
  const [authNotice, setAuthNotice] = useState<{ ok: boolean; msg: string } | null>(null);

  const [filterMode, setFilterMode] = useState<string>('all');
  const [filterLevel, setFilterLevel] = useState<number>(0);

  const [showClearConfirm, setShowClearConfirm] = useState<boolean>(false);
  const [confirmPwdInput, setConfirmPwdInput] = useState<string>('');
  const [ioNotice, setIoNotice] = useState<{ ok: boolean; msg: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const userKey = currentUser ? currentUser.toLowerCase() : '__guest__';
  const allHands: HandJournalEntry[] = handsByUser[userKey] ?? [];
  const allTowerRuns: TowerRunEntry[] = towerRunsByUser[userKey] ?? [];
  const userLevelNotes: Record<string, string> = levelNotesByUser[userKey] ?? {};

  const filteredHands = useMemo(() => {
    return allHands.filter((h: HandJournalEntry) => {
      const matchMode = filterMode === 'all' || h.mode === filterMode;
      const matchLv = filterLevel === 0 || h.botLevel === filterLevel;
      return matchMode && matchLv;
    });
  }, [allHands, filterMode, filterLevel]);

  const stats = useMemo(() => {
    let wins = 0;
    let losses = 0;
    let evens = 0;
    let totalBB = 0;

    filteredHands.forEach((h: HandJournalEntry) => {
      if (h.outcome === 'win') wins += 1;
      else if (h.outcome === 'loss') losses += 1;
      else evens += 1;
      totalBB += h.netBB;
    });

    const total = filteredHands.length;
    const winRate = total > 0 ? (wins / total) * 100 : 0;

    return { total, wins, losses, evens, totalBB, winRate };
  }, [filteredHands]);

  const levelBreakdown = useMemo(() => {
    const map: Record<number, { count: number; wins: number; losses: number; netBB: number }> = {};
    allHands
      .filter((h: HandJournalEntry) => filterMode === 'all' || h.mode === filterMode)
      .forEach((h: HandJournalEntry) => {
        if (!map[h.botLevel]) {
          map[h.botLevel] = { count: 0, wins: 0, losses: 0, netBB: 0 };
        }
        map[h.botLevel].count += 1;
        if (h.outcome === 'win') map[h.botLevel].wins += 1;
        if (h.outcome === 'loss') map[h.botLevel].losses += 1;
        map[h.botLevel].netBB += h.netBB;
      });
    return map;
  }, [allHands, filterMode]);

  if (!isModalOpen) return null;

  const currentAccount = accounts.find(
    (a: UserAccount) => a.username.toLowerCase() === (currentUser ?? '').toLowerCase()
  );

  const noteScopeKey = `${filterMode}::lv${filterLevel}`;
  const currentScopeNote = userLevelNotes[noteScopeKey] ?? '';

  const handleSubmitAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const res =
      authMode === 'signup'
        ? await signUp(usernameInput, passwordInput, pickedEmoji)
        : await signIn(usernameInput, passwordInput);
    setAuthNotice(res);
    if (res.ok) {
      setUsernameInput('');
      setPasswordInput('');
    }
  };

  const handleExportHistory = () => {
    const payload = {
      app: 'AdaptivePokerAcademy',
      version: 1,
      exportedAt: new Date().toISOString(),
      owner: currentUser ?? 'Guest',
      hands: allHands,
      towerRuns: allTowerRuns,
      levelNotes: userLevelNotes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const dateTag = new Date().toISOString().slice(0, 10);
    const safeName = (currentUser ?? 'guest').replace(/[^a-zA-Z0-9ก-๙_-]/g, '_');
    const a = document.createElement('a');
    a.href = url;
    a.download = `poker-journal-${safeName}-${dateTag}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setIoNotice({ ok: true, msg: 'ส่งออกไฟล์ประวัติ (.json) ลงเครื่องเรียบร้อยแล้วครับ!' });
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? '{}')) as unknown;
        const result = importJournalData(parsed);
        setIoNotice(result);
      } catch {
        setIoNotice({ ok: false, msg: 'ไฟล์ไม่ใช่รูปแบบ JSON ที่ถูกต้องครับ' });
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const handleConfirmClearHistory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser && !(await verifyCurrentUserPassword(confirmPwdInput))) {
      setIoNotice({
        ok: false,
        msg: 'รหัสผ่านไม่ถูกต้อง! ระบบยกเลิกการล้างประวัติเพื่อความปลอดภัยครับ',
      });
      return;
    }
    clearUserHistory();
    setShowClearConfirm(false);
    setConfirmPwdInput('');
    setIoNotice({ ok: true, msg: 'ล้างประวัติการเล่นทั้งหมดเรียบร้อยแล้วครับ' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4">
      <div className="w-full max-w-4xl max-h-[90dvh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl text-slate-900 dark:text-slate-100 flex flex-col overflow-hidden">
        {/* HEADER */}
        <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
          <div className="flex items-center gap-2 font-extrabold text-sm sm:text-base">
            <BarChart3 className="w-5 h-5 text-indigo-500" />
            <span>
              บัญชีผู้เล่น & สมุดบันทึกสถิติ ({currentUser ? `${currentAccount?.emoji ?? '😎'} ${currentUser}` : 'โหมดผู้เยี่ยมชม Guest'})
            </span>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* TOP TABS */}
        <div className="shrink-0 grid grid-cols-2 gap-2 p-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => openModal('stats')}
            className={[
              'py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition',
              modalTab === 'stats'
                ? 'bg-indigo-600 text-white shadow'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300',
            ].join(' ')}
          >
            <BarChart3 className="w-4 h-4" /> สถิติแพ้-ชนะ & สมุดโน้ตเทคนิค
          </button>

          <button
            type="button"
            onClick={() => openModal('auth')}
            className={[
              'py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition',
              modalTab === 'auth'
                ? 'bg-indigo-600 text-white shadow'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300',
            ].join(' ')}
          >
            <UserCheck className="w-4 h-4" />
            {currentUser ? `บัญชี: ${currentUser} (สลับผู้ใช้)` : 'เข้าสู่ระบบ / สมัครสมาชิก'}
          </button>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {modalTab === 'auth' ? (
            <div className="max-w-md mx-auto space-y-4 py-2">
              {currentUser && (
                <div className="p-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{currentAccount?.emoji ?? '😎'}</span>
                    <div>
                      <div className="font-extrabold text-sm text-emerald-700 dark:text-emerald-300">
                        กำลังใช้งานบัญชี: {currentUser}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        บันทึกไปทั้งหมด {allHands.length} ตา
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={signOut}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold"
                  >
                    <LogOut className="w-3.5 h-3.5" /> ออกจากระบบ
                  </button>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4 space-y-3">
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setAuthNotice(null);
                    }}
                    className={[
                      'py-1.5 rounded-lg font-extrabold flex items-center justify-center gap-1 transition',
                      authMode === 'login'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-400',
                    ].join(' ')}
                  >
                    <LogIn className="w-3.5 h-3.5" /> เข้าสู่ระบบ (Sign-In)
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signup');
                      setAuthNotice(null);
                    }}
                    className={[
                      'py-1.5 rounded-lg font-extrabold flex items-center justify-center gap-1 transition',
                      authMode === 'signup'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 dark:text-slate-400',
                    ].join(' ')}
                  >
                    <UserPlus className="w-3.5 h-3.5" /> สมัครใหม่ (Sign-Up)
                  </button>
                </div>

                <form onSubmit={handleSubmitAuth} className="space-y-3">
                  {authMode === 'signup' && (
                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-500">เลือกไอคอนตัวละครของคุณ:</label>
                      <div className="grid grid-cols-7 gap-1">
                        {AVATAR_EMOJIS.map((em: string) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => setPickedEmoji(em)}
                            className={[
                              'h-9 rounded-lg text-lg flex items-center justify-center border transition',
                              pickedEmoji === em
                                ? 'border-emerald-500 bg-emerald-500/20 scale-105'
                                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900',
                            ].join(' ')}
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="font-bold">ชื่อผู้ใช้ (Username):</label>
                    <input
                      type="text"
                      required
                      value={usernameInput}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setUsernameInput(e.target.value)
                      }
                      placeholder="เช่น พี่เอก, ก้อง, PokerKing..."
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold">รหัสผ่าน (Password):</label>
                    <input
                      type="password"
                      required
                      value={passwordInput}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        setPasswordInput(e.target.value)
                      }
                      placeholder="กรอกรหัสผ่านอย่างน้อย 3 ตัวอักษร..."
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  {authNotice && (
                    <div
                      className={[
                        'p-2.5 rounded-xl border font-semibold',
                        authNotice.ok
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-300'
                          : 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-300',
                      ].join(' ')}
                    >
                      {authNotice.msg}
                    </div>
                  )}

                  <button
                    type="submit"
                    className={[
                      'w-full py-2.5 rounded-xl text-white font-extrabold shadow transition',
                      authMode === 'signup'
                        ? 'bg-emerald-600 hover:bg-emerald-500'
                        : 'bg-indigo-600 hover:bg-indigo-500',
                    ].join(' ')}
                  >
                    {authMode === 'signup' ? '✨ สร้างบัญชีและเริ่มบันทึกสถิติ' : '🔑 เข้าสู่ระบบ'}
                  </button>
                </form>

                {accounts.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
                    <div className="text-[11px] text-slate-400 font-bold">
                      บัญชีที่มีในเครื่องนี้ (คลิกชื่อเพื่อกรอกให้อัตโนมัติ):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {accounts.map((acc: UserAccount) => (
                        <button
                          key={acc.username}
                          type="button"
                          onClick={() => {
                            setAuthMode('login');
                            setUsernameInput(acc.username);
                            setAuthNotice(null);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-indigo-500 font-bold"
                        >
                          {acc.emoji} {acc.username}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* STATS & JOURNAL TAB */
            <div className="space-y-4">
              {!currentUser && (
                <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-amber-700 dark:text-amber-300">
                    💡 ตอนนี้กำลังบันทึกในโหมด Guest — แนะนำสมัครสมาชิกด้วยชื่อ+รหัสผ่านเพื่อแยกเก็บสถิติส่วนตัวครับ
                  </span>
                  <button
                    type="button"
                    onClick={() => openModal('auth')}
                    className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-extrabold"
                  >
                    สมัคร / เข้าสู่ระบบ
                  </button>
                </div>
              )}

              {/* FILTERS */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={filterMode}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                      setFilterMode(e.target.value)
                    }
                    className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 font-extrabold"
                  >
                    {Object.entries(MODE_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterLevel}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                      setFilterLevel(Number(e.target.value))
                    }
                    className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 font-extrabold"
                  >
                    <option value={0}>ทุกระดับบอท (Lv.1 – Lv.10)</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((lv: number) => (
                      <option key={lv} value={lv}>
                        เฉพาะบอท Lv.{lv}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportFileChange}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={handleExportHistory}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-600 hover:text-white text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 font-extrabold transition"
                  >
                    <Download className="w-3.5 h-3.5" /> Export เก็บไว้
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-600 hover:text-white text-indigo-600 dark:text-indigo-300 border border-indigo-500/30 font-extrabold transition"
                  >
                    <Upload className="w-3.5 h-3.5" /> Import นำเข้า
                  </button>

                  {(allHands.length > 0 || allTowerRuns.length > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowClearConfirm((v) => !v);
                        setConfirmPwdInput('');
                        setIoNotice(null);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-rose-500 hover:bg-rose-500/15 border border-rose-500/30 font-extrabold transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> ล้างประวัติทั้งหมด
                    </button>
                  )}
                </div>
              </div>

              {ioNotice && (
                <div
                  className={[
                    'px-3 py-2 rounded-xl border font-semibold flex items-center justify-between gap-2',
                    ioNotice.ok
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-300'
                      : 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-300',
                  ].join(' ')}
                >
                  <span>{ioNotice.msg}</span>
                  <button
                    type="button"
                    onClick={() => setIoNotice(null)}
                    className="text-[11px] opacity-70 hover:opacity-100 font-bold"
                  >
                    ปิด
                  </button>
                </div>
              )}

              {showClearConfirm && (
                <form
                  onSubmit={handleConfirmClearHistory}
                  className="p-3.5 rounded-2xl border border-rose-500/50 bg-rose-500/10 space-y-2.5"
                >
                  <div className="font-extrabold text-rose-600 dark:text-rose-300 flex items-center gap-1.5">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>
                      {currentUser
                        ? `ยืนยันการลบประวัติทั้งหมด (${allHands.length} ตา) — กรุณากรอกรหัสผ่านของบัญชี "${currentUser}"`
                        : `คุณแน่ใจหรือไม่ว่าจะลบประวัติในโหมด Guest ทั้งหมด (${allHands.length} ตา)?`}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {currentUser && (
                      <input
                        type="password"
                        required
                        autoFocus
                        value={confirmPwdInput}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setConfirmPwdInput(e.target.value)
                        }
                        placeholder={`รหัสผ่านของ ${currentUser}...`}
                        className="flex-1 min-w-[180px] rounded-xl border border-rose-400/50 bg-white dark:bg-slate-900 px-3 py-1.5 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
                      />
                    )}

                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold shadow"
                    >
                      ยืนยันลบถาวร
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowClearConfirm(false);
                        setConfirmPwdInput('');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 font-bold"
                    >
                      ยกเลิก
                    </button>
                  </div>
                </form>
              )}

              {/* SUMMARY CARDS */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-400 font-bold">จำนวนรอบที่เล่น</div>
                  <div className="text-lg font-black mt-0.5">{stats.total} ตา</div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-400 font-bold">ชนะ / แพ้ / หมอบฟรี</div>
                  <div className="text-sm font-black mt-1">
                    <span className="text-emerald-500">{stats.wins}W</span>
                    {' / '}
                    <span className="text-rose-500">{stats.losses}L</span>
                    {' / '}
                    <span className="text-slate-400">{stats.evens}D</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-400 font-bold">อัตราชนะ (Win Rate)</div>
                  <div className="text-lg font-black mt-0.5 text-indigo-500">
                    {stats.winRate.toFixed(1)}%
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] text-slate-400 font-bold">กำไร/ขาดทุนสุทธิ</div>
                  <div
                    className={[
                      'text-lg font-black mt-0.5',
                      stats.totalBB >= 0 ? 'text-emerald-500' : 'text-rose-500',
                    ].join(' ')}
                  >
                    {stats.totalBB >= 0 ? `+${stats.totalBB.toFixed(1)}` : stats.totalBB.toFixed(1)} BB
                  </div>
                </div>
              </div>

              {/* LEVEL BREAKDOWN PILLS */}
              {Object.keys(levelBreakdown).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(levelBreakdown).map(([lvStr, info]) => {
                    const lvNum = Number(lvStr);
                    return (
                      <button
                        key={lvNum}
                        type="button"
                        onClick={() => setFilterLevel(filterLevel === lvNum ? 0 : lvNum)}
                        className={[
                          'px-2.5 py-1 rounded-xl border text-[11px] font-bold transition',
                          filterLevel === lvNum
                            ? 'border-indigo-500 bg-indigo-600 text-white'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50',
                        ].join(' ')}
                      >
                        Lv.{lvNum}: {info.wins}W-{info.losses}L (
                        <span className={info.netBB >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                          {info.netBB >= 0 ? `+${info.netBB.toFixed(1)}` : info.netBB.toFixed(1)} BB
                        </span>
                        )
                      </button>
                    );
                  })}
                </div>
              )}

              {/* GENERAL STRATEGY NOTE FOR SELECTED MODE/LEVEL */}
              <div className="p-3 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 space-y-1.5">
                <div className="flex items-center gap-1.5 font-extrabold text-indigo-600 dark:text-indigo-300">
                  <NotebookPen className="w-4 h-4" />
                  <span>
                    สมุดโน้ตสรุปแผนการเล่น ({MODE_LABELS[filterMode]} •{' '}
                    {filterLevel === 0 ? 'ภาพรวมทุกเลเวล' : `เจาะจงบอท Lv.${filterLevel}`}):
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={currentScopeNote}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setLevelNote(noteScopeKey, e.target.value)
                  }
                  placeholder="จดสรุปเทคนิคที่ใช้ได้ผล เช่น บอท Lv.3 ชอบตามเกินไป เน้นแทง Value หนักๆ งดบลัฟ..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* ROGUELIKE RUN-BY-RUN SUMMARY LOG */}
              {(filterMode === 'all' || filterMode === 'roguelike') && allTowerRuns.length > 0 && (
                <div className="space-y-2 p-3.5 rounded-2xl border border-purple-500/30 bg-purple-500/5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-extrabold text-purple-600 dark:text-purple-300">
                      🏰 ประวัติการไต่หอคอย Roguelike รายรอบ (เล่นไปทั้งหมด {allTowerRuns.length} รอบ • พิชิตแชมป์{' '}
                      {allTowerRuns.filter((r: TowerRunEntry) => r.result === 'victory').length} รอบ)
                    </div>
                  </div>

                  <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                    {allTowerRuns.map((run: TowerRunEntry) => {
                      const endStr = new Date(run.endedAt).toLocaleString('th-TH', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      });

                      const badgeClass =
                        run.result === 'victory'
                          ? 'bg-emerald-500/20 text-emerald-500 border-emerald-500/40'
                          : run.result === 'defeat'
                          ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                          : 'bg-amber-500/20 text-amber-400 border-amber-500/40';

                      const badgeLabel =
                        run.result === 'victory'
                          ? `🏆 พิชิตหอคอยสำเร็จ (ถึงชั้น ${run.highestStage})`
                          : run.result === 'defeat'
                          ? `💀 ชิปหมดตกรอบที่ชั้น ${run.highestStage}`
                          : `🚪 จบรอบที่ชั้น ${run.highestStage}`;

                      return (
                        <div
                          key={run.id}
                          className="p-3 rounded-xl border border-purple-500/25 bg-white dark:bg-slate-900/90 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-purple-600 text-white font-black text-[11px]">
                                รอบที่ #{run.runNumber}
                              </span>
                              <span
                                className={[
                                  'px-2.5 py-0.5 rounded-full border font-extrabold text-[11px]',
                                  badgeClass,
                                ].join(' ')}
                              >
                                {badgeLabel}
                              </span>
                              <span className="text-[11px] font-bold text-slate-500">
                                หน้าตักจบ: {run.finalBB} BB • {endStr}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => deleteTowerRun(run.id)}
                              title="ลบบันทึกรอบนี้"
                              className="p-1 text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {run.relics.length > 0 && (
                            <div className="text-[11px] text-amber-600 dark:text-amber-300 font-semibold">
                              ✨ ไอเทม Relic ที่เก็บได้ในรอบนี้: {run.relics.join(' • ')}
                            </div>
                          )}

                          <div className="flex flex-wrap gap-1.5 text-[11px]">
                            {run.floors.map((fl: TowerFloorLog) => (
                              <span
                                key={fl.stage}
                                className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                              >
                                <strong>ชั้น {fl.stage}:</strong>{' '}
                                {fl.opponents.join(', ') || 'ก๊วนบอท'}
                                {fl.relicPicked ? ` (🎁 ${fl.relicPicked})` : ''}
                              </span>
                            ))}
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-purple-500 shrink-0">
                              📝 Note รอบนี้:
                            </span>
                            <input
                              type="text"
                              value={run.note}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                updateTowerRunNote(run.id, e.target.value)
                              }
                              placeholder="จดสรุปรอบนี้ เช่น ชั้น 7 เจอฉลามขาวบลัฟหนัก รอดได้เพราะถือแม่เหล็กดูดพ็อต..."
                              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-purple-500"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* HAND-BY-HAND JOURNAL LIST WITH NOTES */}
              <div className="space-y-2">
                <div className="font-extrabold text-slate-600 dark:text-slate-300">
                  ประวัติการเล่นรายตา & บันทึกเทคนิค ({filteredHands.length} รายการ):
                </div>

                {filteredHands.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 text-slate-400">
                    ยังไม่มีบันทึกในหมวดนี้ ลองเล่นบนโต๊ะจำลองให้จบตา ระบบจะบันทึกสถิติให้อัตโนมัติครับ!
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {filteredHands.map((h: HandJournalEntry, idx: number) => {
                      const timeStr = new Date(h.timestamp).toLocaleString('th-TH', {
                        hour: '2-digit',
                        minute: '2-digit',
                        day: '2-digit',
                        month: 'short',
                      });

                      return (
                        <div
                          key={h.id}
                          className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono text-[10px] text-slate-400">
                                #{filteredHands.length - idx} • {timeStr}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-extrabold text-[10px]">
                                {MODE_LABELS[h.mode] ?? h.mode} • Lv.{h.botLevel}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-bold text-[10px]">
                                ตำแหน่ง {h.position} • มือ [{h.heroCards.join(' ')}]
                              </span>
                              {h.boardCards.length > 0 && (
                                <span className="text-[10px] text-slate-500 font-mono">
                                  บอร์ด: [{h.boardCards.join(' ')}]
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <span
                                className={[
                                  'px-2.5 py-0.5 rounded-full font-black text-xs',
                                  h.netBB > 0
                                    ? 'bg-emerald-500/20 text-emerald-500'
                                    : h.netBB < 0
                                    ? 'bg-rose-500/20 text-rose-500'
                                    : 'bg-slate-500/20 text-slate-400',
                                ].join(' ')}
                              >
                                {h.netBB > 0 ? `+${h.netBB}` : h.netBB} BB
                              </span>

                              <button
                                type="button"
                                onClick={() => deleteHandEntry(h.id)}
                                title="ลบบันทึกตานี้"
                                className="p-1 text-slate-400 hover:text-rose-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold">
                            {h.summaryTH}
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-amber-500 shrink-0">
                              📝 Note:
                            </span>
                            <input
                              type="text"
                              value={h.note}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                updateHandNote(h.id, e.target.value)
                              }
                              placeholder="คลิกพิมพ์บันทึกตานี้ เช่น กึ่งบลัฟฟลัชดรอว์บน Turn, หมอบทันเพราะบอท Rock เกทับ..."
                              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthJournalModal;
