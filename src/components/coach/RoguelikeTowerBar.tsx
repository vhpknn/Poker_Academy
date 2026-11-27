import React, { useEffect, useRef, useState } from 'react';
import {
  Flame,
  HelpCircle,
  Trophy,
  Sparkles,
  LogOut,
  RotateCcw,
  X,
  CheckCircle2,
  Skull,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { useRosterStore, type RosterBot } from '../../store/useRosterStore';
import {
  useUserJournalStore,
  type TowerRunEntry,
  type TowerFloorLog,
} from '../../store/useUserJournalStore';

export interface RelicDef {
  id: string;
  emoji: string;
  nameTH: string;
  descTH: string;
}

export const RELIC_CATALOG: RelicDef[] = [
  {
    id: 'golden_seed',
    emoji: '💰',
    nameTH: 'ถุงทองตั้งต้น',
    descTH: 'เริ่มชั้นถัดไปทุกชั้นพร้อมชิปโบนัสพิเศษ +15 BB ทันที',
  },
  {
    id: 'bounty_hunter',
    emoji: '🗡️',
    nameTH: 'ตรานักล่าค่าหัว',
    descTH: 'ลดเป้าหมายชิปสำหรับผ่านด่านลง -15 BB ทุกชั้น (ผ่านด่านไวขึ้น)',
  },
  {
    id: 'victory_magnet',
    emoji: '🧲',
    nameTH: 'แม่เหล็กดูดพ็อต',
    descTH: 'ทุกตาที่คุณชนะได้กำไร รับโบนัสชิปพิเศษเพิ่มอีก +3 BB หลังจบมือ',
  },
  {
    id: 'blind_shield',
    emoji: '🛡️',
    nameTH: 'โล่กันบลายด์',
    descTH: 'เมื่อหมอบและเสียชิปไม่เกิน 1 BB ในตานั้น ระบบคืนชิปให้ +0.5 BB อัตโนมัติ',
  },
  {
    id: 'boss_crown',
    emoji: '👑',
    nameTH: 'มงกุฎข่มขวัญบอส',
    descTH: 'เมื่อขึ้นชั้นใหม่ บอททุกตัวจะเริ่มด้วยหน้าตักลดลง -10 BB (ปราบง่ายขึ้น)',
  },
  {
    id: 'phoenix_feather',
    emoji: '🔥',
    nameTH: 'ขนนกฟีนิกซ์ (ใช้ได้ 1 ครั้ง)',
    descTH: 'หากพลาดท่าชิปหมด 0 BB จะชุบชีวิตกลับมาสู้ต่อด้วยชิป 35 BB ทันที 1 ครั้ง',
  },
];

export interface RoguelikeTowerBarProps {
  runStage: number;
  bigBlind: number;
  heroStack: number;
  isHandOver: boolean;
  isIdle: boolean;
  guideOpenExternal?: boolean;
  onCloseExternalGuide?: () => void;
  onExitRoguelike: () => void;
}

export const RoguelikeTowerBar: React.FC<RoguelikeTowerBarProps> = ({
  runStage,
  bigBlind,
  heroStack,
  isHandOver,
  isIdle,
  guideOpenExternal = false,
  onCloseExternalGuide,
  onExitRoguelike,
}) => {
  const game = useGameStore() as unknown as Record<string, unknown>;
  const { drawRandomBots, heroProfile } = useRosterStore();

  const {
    syncTowerFloorDraft,
    attachRelicToDraftFloor,
    finalizeTowerRun,
    resetTowerDraft,
    updateTowerRunNote,
    openModal: openJournalModal,
  } = useUserJournalStore();

  const [guideOpen, setGuideOpen] = useState<boolean>(false);
  const [rewardOpen, setRewardOpen] = useState<boolean>(false);
  const [rewardChoices, setRewardChoices] = useState<RelicDef[]>([]);
  const [victoryOpen, setVictoryOpen] = useState<boolean>(false);
  const [defeatSummaryRun, setDefeatSummaryRun] = useState<TowerRunEntry | null>(null);
  const [completedVictoryRun, setCompletedVictoryRun] = useState<TowerRunEntry | null>(null);
  const [endRunNote, setEndRunNote] = useState<string>('');

  const lastPassiveHandSigRef = useRef<string>('');
  const finalizedDefeatStageRef = useRef<string>('');
  const prevHeroStackRef = useRef<number>(heroStack);

  useEffect(() => {
    if (guideOpenExternal) {
      setGuideOpen(true);
    }
  }, [guideOpenExternal]);

  const closeGuide = () => {
    setGuideOpen(false);
    if (onCloseExternalGuide) onCloseExternalGuide();
  };

  const activeRelicIds: string[] = Array.isArray(game.activeRelics)
    ? (game.activeRelics as unknown[]).map((r) =>
        typeof r === 'string'
          ? r
          : String((r as Record<string, unknown>)?.id ?? '')
      ).filter(Boolean)
    : [];

  const ownedRelics: RelicDef[] = activeRelicIds
    .map((id: string) => RELIC_CATALOG.find((c) => c.id === id))
    .filter((r): r is RelicDef => Boolean(r));

  const rawPlayers = Array.isArray(game.players)
    ? (game.players as Array<Record<string, unknown>>)
    : [];
  const bots = rawPlayers.filter((p, idx) => !Boolean(p.isHero ?? idx === 0));
  const aliveBots = bots.filter((b) => Number(b.stack ?? 0) > 0).length;

  const safeBB = Math.max(1, bigBlind);
  const heroBB = Number((heroStack / safeBB).toFixed(1));
  const stageNum = Math.max(1, Number(runStage || 1));
  const isEndlessStage = stageNum > 10;
  const isBossStage = stageNum % 5 === 0;

  const endlessExtraBB = isEndlessStage ? (stageNum - 10) * 10 : 0;
  const baseTargetBB = (isBossStage ? 120 : 100) + endlessExtraBB;
  const targetDiscount = activeRelicIds.includes('bounty_hunter') ? 15 : 0;
  const targetBB = baseTargetBB - targetDiscount;

  const botDisplayNames = bots
    .map((b) => `${String(b.emoji ?? '')}${String(b.name ?? '')}`.trim())
    .filter(Boolean);
  const botNamesKey = botDisplayNames.join('|');
  const ownedRelicNames = ownedRelics.map((r: RelicDef) => `${r.emoji} ${r.nameTH}`);

  useEffect(() => {
    if (botDisplayNames.length > 0) {
      syncTowerFloorDraft(stageNum, botDisplayNames, ownedRelicNames);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageNum, botNamesKey, activeRelicIds.length]);

  const isStageCleared =
    (heroBB >= targetBB || (bots.length > 0 && aliveBots === 0)) &&
    (isHandOver || isIdle);
  const isHeroBusted = heroStack <= 0 && isHandOver && !isIdle;
  const progressPct = Math.max(0, Math.min(100, (heroBB / Math.max(1, targetBB)) * 100));

  // ประมวลผลเอฟเฟกต์ Relic อัตโนมัติเมื่อจบตา (แม่เหล็กดูดพ็อต / โล่กันบลายด์ / ขนนกฟีนิกซ์)
  useEffect(() => {
    if (isIdle) {
      prevHeroStackRef.current = heroStack;
      return;
    }
    if (!isHandOver) return;

    const handSig = `${stageNum}-${String(game.dealerSeat ?? 0)}-${heroStack}`;
    if (lastPassiveHandSigRef.current === handSig) return;
    lastPassiveHandSigRef.current = handSig;

    const storeApi = useGameStore as unknown as {
      getState?: () => Record<string, unknown>;
      setState?: (patch: Record<string, unknown>) => void;
    };
    if (!storeApi.getState || !storeApi.setState) return;

    const st = storeApi.getState();
    const pList = Array.isArray(st.players)
      ? (st.players as Array<Record<string, unknown>>)
      : [];
    const currentRelics: string[] = Array.isArray(st.activeRelics)
      ? (st.activeRelics as string[])
      : [];

    const deltaChips = heroStack - prevHeroStackRef.current;
    prevHeroStackRef.current = heroStack;

    // 1. ขนนกฟีนิกซ์ชุบชีวิตเมื่อชิปเหลือ 0
    if (heroStack <= 0 && currentRelics.includes('phoenix_feather')) {
      const reviveChips = safeBB * 35;
      const nextPlayers = pList.map((p, idx) =>
        Boolean(p.isHero ?? idx === 0) ? { ...p, stack: reviveChips, allIn: false, isAllIn: false } : p
      );
      storeApi.setState({
        players: nextPlayers,
        activeRelics: currentRelics.filter((id) => id !== 'phoenix_feather'),
        statusBannerTH: '🔥 ขนนกฟีนิกซ์ทำงาน! ชุบชีวิตคุณกลับมาพร้อมหน้าตัก 35 BB!',
      });
      prevHeroStackRef.current = reviveChips;
      return;
    }

    // บันทึกประวัติจบรอบทันทีเมื่อชิปหมดตกรอบ (0 BB)
    if (heroStack <= 0 && finalizedDefeatStageRef.current !== handSig) {
      finalizedDefeatStageRef.current = handSig;
      const savedRun = finalizeTowerRun('defeat', 0);
      if (savedRun) {
        setDefeatSummaryRun(savedRun);
        setEndRunNote('');
      }
      return;
    }

    // 2. แม่เหล็กดูดพ็อต (+3 BB เมื่อชนะได้กำไร)
    if (deltaChips > 0 && currentRelics.includes('victory_magnet')) {
      const bonus = safeBB * 3;
      const nextPlayers = pList.map((p, idx) =>
        Boolean(p.isHero ?? idx === 0) ? { ...p, stack: Number(p.stack ?? 0) + bonus } : p
      );
      storeApi.setState({ players: nextPlayers });
      prevHeroStackRef.current = heroStack + bonus;
      return;
    }

    // 3. โล่กันบลายด์ (คืน +0.5 BB เมื่อหมอบเสียไม่เกิน 1 BB)
    if (deltaChips < 0 && Math.abs(deltaChips) <= safeBB && currentRelics.includes('blind_shield')) {
      const refund = Math.round(safeBB * 0.5);
      const nextPlayers = pList.map((p, idx) =>
        Boolean(p.isHero ?? idx === 0) ? { ...p, stack: Number(p.stack ?? 0) + refund } : p
      );
      storeApi.setState({ players: nextPlayers });
      prevHeroStackRef.current = heroStack + refund;
    }
  }, [isHandOver, isIdle, heroStack, safeBB, stageNum, game.dealerSeat]);

  const openRelicPickerModal = () => {
    const unowned = RELIC_CATALOG.filter((r) => !activeRelicIds.includes(r.id));
    const pool = unowned.length >= 3 ? unowned : RELIC_CATALOG;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    setRewardChoices(shuffled.slice(0, 3));
    setRewardOpen(true);
  };

  const handleOpenStageClear = () => {
    if (stageNum === 10) {
      const savedWin = finalizeTowerRun('victory', heroBB, '', true);
      setCompletedVictoryRun(savedWin);
      setEndRunNote(savedWin?.note ?? '');
      setVictoryOpen(true);
      return;
    }
    openRelicPickerModal();
  };

  const applyAdvanceFloor = (pickedRelic: RelicDef) => {
    attachRelicToDraftFloor(stageNum, `${pickedRelic.emoji} ${pickedRelic.nameTH}`);
    const nextStage = stageNum + 1;
    const rosterPoolLevel = Math.min(10, nextStage);
    const nextRelics = Array.from(new Set([...activeRelicIds, pickedRelic.id]));

    const storeApi = useGameStore as unknown as {
      getState?: () => Record<string, unknown>;
      setState?: (patch: Record<string, unknown>) => void;
    };
    if (!storeApi.getState || !storeApi.setState) return;

    const st = storeApi.getState();
    const pList = Array.isArray(st.players)
      ? (st.players as Array<Record<string, unknown>>)
      : [];
    const heroTemplate = pList.find((p, i) => Boolean(p.isHero ?? i === 0)) ?? pList[0] ?? {};
    const botTemplate = pList.find((p, i) => !Boolean(p.isHero ?? i === 0)) ?? heroTemplate;

    const carryBaseBB = Math.max(50, Math.min(75, Math.round(heroBB * 0.65)));
    const seedBonusBB = nextRelics.includes('golden_seed') ? 15 : 0;
    const nextHeroStack = (carryBaseBB + seedBonusBB) * safeBB;

    const botStartBB = nextRelics.includes('boss_crown') ? 40 : 50;
    const drawnBots: RosterBot[] = drawRandomBots(rosterPoolLevel, 3);
    const posLabels = ['BTN', 'SB', 'BB', 'UTG'];

    const nextHero = {
      ...heroTemplate,
      isHero: true,
      seatIndex: 0,
      name: heroProfile.name,
      emoji: heroProfile.emoji,
      stack: nextHeroStack,
      holeCards: [],
      folded: false,
      isFolded: false,
      allIn: false,
      isAllIn: false,
      betThisStreet: 0,
      currentBet: 0,
      position: posLabels[0],
      positionLabel: posLabels[0],
      lastActionLabel: '',
    };

    const nextBots = drawnBots.map((rb: RosterBot, idx: number) => ({
      ...botTemplate,
      isHero: false,
      seatIndex: idx + 1,
      rosterId: rb.id,
      rosterLevel: nextStage,
      name: rb.name,
      emoji: rb.emoji,
      persona: rb.persona,
      level: nextStage,
      stack: botStartBB * safeBB,
      holeCards: [],
      folded: false,
      isFolded: false,
      allIn: false,
      isAllIn: false,
      betThisStreet: 0,
      currentBet: 0,
      position: posLabels[idx + 1] ?? 'MP',
      positionLabel: posLabels[idx + 1] ?? 'MP',
      lastActionLabel: '',
    }));

    storeApi.setState({
      isRoguelike: true,
      runStage: nextStage,
      towerStage: nextStage,
      activeRelics: nextRelics,
      players: [nextHero, ...nextBots],
      dealerSeat: 0,
      street: 'idle',
      pot: 0,
      boardCards: [],
      statusBannerTH: `🏰 ขึ้นสู่หอคอยชั้น ${nextStage}/10 สำเร็จ! ได้รับ "${pickedRelic.emoji} ${pickedRelic.nameTH}" — กดแจกไพ่ลุยด่านใหม่ได้เลย!`,
    });

    prevHeroStackRef.current = nextHeroStack;
    setRewardOpen(false);
  };

  const handleRestartTower = () => {
    if (stageNum > 1 && heroStack > 0 && !completedVictoryRun) {
      finalizeTowerRun('abandoned', heroBB);
    } else {
      resetTowerDraft();
    }
    setDefeatSummaryRun(null);
    setCompletedVictoryRun(null);
    setEndRunNote('');
    if (typeof game.startPokerRun === 'function') {
      (game.startPokerRun as () => void)();
    }
    const storeApi = useGameStore as unknown as {
      getState?: () => Record<string, unknown>;
      setState?: (patch: Record<string, unknown>) => void;
    };
    if (storeApi.getState && storeApi.setState) {
      const st = storeApi.getState();
      const pList = Array.isArray(st.players)
        ? (st.players as Array<Record<string, unknown>>)
        : [];
      const drawn = drawRandomBots(1, 3);
      let bIdx = 0;
      const resetList = pList.map((p, idx) => {
        if (Boolean(p.isHero ?? idx === 0)) {
          return { ...p, name: heroProfile.name, emoji: heroProfile.emoji };
        }
        const rb = drawn[bIdx % Math.max(1, drawn.length)];
        bIdx += 1;
        return rb
          ? {
              ...p,
              rosterId: rb.id,
              rosterLevel: 1,
              name: rb.name,
              emoji: rb.emoji,
              persona: rb.persona,
              level: 1,
            }
          : p;
      });
      storeApi.setState({
        activeRelics: [],
        players: resetList,
      });
    }
    setVictoryOpen(false);
    closeGuide();
  };

  return (
    <>
      {/* COMPACT TOP-LEFT HUD BAR (0px extra vertical height!) */}
      <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-xl bg-purple-950/80 border border-purple-500/40 text-purple-100 text-xs">
        <span className="inline-flex items-center gap-1 font-black text-amber-300">
          <Flame className="w-3.5 h-3.5 text-amber-400" />
          {isEndlessStage ? `♾️ Endless ชั้น ${stageNum}` : `ชั้น ${stageNum}/10`}{' '}
          {isBossStage ? '(BOSS)' : ''}
        </span>

        <span className="text-purple-400">•</span>

        <div className="inline-flex items-center gap-1.5" title="สะสมชิปให้ถึงเป้า หรือปราบบอทให้หมดโต๊ะเพื่อขึ้นชั้นถัดไป">
          <span className="font-bold text-[11px]">
            เป้าผ่านด่าน:{' '}
            <strong className={heroBB >= targetBB ? 'text-emerald-400' : 'text-white'}>
              {heroBB}
            </strong>
            /{targetBB} BB
          </span>
          <div className="w-14 h-2 rounded-full bg-purple-900 overflow-hidden hidden sm:block">
            <div
              style={{ width: `${progressPct}%` }}
              className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
            />
          </div>
          <span className="text-[11px] text-purple-300 font-semibold">
            (บอทเหลือ {aliveBots}/{bots.length || 3})
          </span>
        </div>

        {ownedRelics.length > 0 && (
          <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-black/30 border border-purple-400/20">
            {ownedRelics.map((r: RelicDef) => (
              <span key={r.id} title={`${r.nameTH}: ${r.descTH}`} className="cursor-help text-sm leading-none">
                {r.emoji}
              </span>
            ))}
          </div>
        )}

        {isStageCleared && (
          <button
            type="button"
            onClick={handleOpenStageClear}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] shadow animate-pulse"
          >
            <Trophy className="w-3.5 h-3.5" />
            {stageNum === 10
              ? 'พิชิตชั้น 10 สำเร็จ!'
              : `ผ่านชั้น ${stageNum}! ไปชั้น ${stageNum + 1} →`}
          </button>
        )}

        {isHeroBusted && (
          <button
            type="button"
            onClick={handleRestartTower}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-[11px] shadow"
          >
            <Skull className="w-3.5 h-3.5" /> ชิปหมด! เริ่มไต่ชั้น 1 ใหม่
          </button>
        )}

        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-purple-500/25 hover:bg-purple-500/40 text-amber-200 font-extrabold text-[11px]"
        >
          <HelpCircle className="w-3 h-3" /> กติกาหอคอย
        </button>

        <button
          type="button"
          onClick={() => {
            if (stageNum > 1 && heroStack > 0) {
              finalizeTowerRun('abandoned', heroBB);
            } else {
              resetTowerDraft();
            }
            onExitRoguelike();
          }}
          title="ออกจากโหมดไต่หอคอยกลับสู่โหมดปกติ"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800/80 hover:bg-rose-600 text-slate-200 hover:text-white font-bold text-[11px] transition"
        >
          <LogOut className="w-3 h-3" /> ออก
        </button>
      </div>

      {/* 1. ROGUELIKE RULES & LIVE VERIFICATION MODAL */}
      {guideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4">
          <div className="w-full max-w-2xl max-h-[88dvh] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl text-slate-900 dark:text-slate-100 flex flex-col overflow-hidden">
            <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-purple-950/90 text-white">
              <div className="flex items-center gap-2 font-extrabold text-sm sm:text-base">
                <Flame className="w-5 h-5 text-amber-400" />
                <span>คู่มือกติกาโหมดไต่หอคอย Roguelike & สถานะด่านปัจจุบัน</span>
              </div>
              <button
                type="button"
                onClick={closeGuide}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs leading-relaxed">
              {/* LIVE STATUS CHECKER */}
              <div className="p-3.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 space-y-2">
                <div className="font-extrabold text-sm text-emerald-600 dark:text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> สถานะด่านปัจจุบันของคุณ (เช็กความถูกต้องตามระบบสดๆ)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400 font-bold">ชั้นปัจจุบัน</div>
                    <div className="font-black text-sm text-purple-500">
                      Lv.{stageNum} / 10 {isBossStage ? '(บอส)' : ''}
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400 font-bold">ชิปของคุณ / เป้าผ่านด่าน</div>
                    <div className="font-black text-sm text-emerald-500">
                      {heroBB} / {targetBB} BB
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400 font-bold">บอทที่ยังเหลือชิป</div>
                    <div className="font-black text-sm text-amber-500">
                      {aliveBots} / {bots.length || 3} คน
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                    <div className="text-[10px] text-slate-400 font-bold">ไอเทม Relic ที่ถือ</div>
                    <div className="font-black text-sm text-indigo-500">
                      {ownedRelics.length} ชิ้น
                    </div>
                  </div>
                </div>
              </div>

              {/* RULES EXPLANATION */}
              <div className="space-y-2.5">
                <h3 className="font-extrabold text-sm text-indigo-600 dark:text-indigo-300">
                  📌 กติกาการเล่นและวิธีผ่านด่าน (4 ข้อเข้าใจทันที)
                </h3>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-700 dark:text-slate-200">
                  <li>
                    <strong>1. จัดโต๊ะดวล 4 คน (เริ่มต้นคนละ 50 BB):</strong> หอคอยมีทั้งหมด <strong>10 ชั้น (Lv.1 – Lv.10)</strong> แต่ละชั้นระบบจะดึงผู้เล่นจากแก๊งบอทตามเลเวลชั้นนั้นๆ ลงมาสู้ 3 คน โดยระดับความฉลาดและความดุดันจะสูงขึ้นทุกชั้น
                  </li>
                  <li>
                    <strong>2. วิธีผ่านด่าน (ทำข้อใดข้อหนึ่งให้สำเร็จเมื่อจบตา):</strong>
                    <ul className="list-circle pl-5 mt-1 space-y-1">
                      <li>
                        <strong>ทางเลือก A (ปั้นชิปถึงเป้า):</strong> สะสมหน้าตักของคุณให้แตะ <strong>100 BB</strong> ในชั้นทั่วไป หรือ <strong>120 BB</strong> ในชั้นบอส (Lv.5 และ Lv.10)
                      </li>
                      <li>
                        <strong>ทางเลือก B (กวาดล้างโต๊ะ):</strong> ชนะกินชิปคู่แข่งทั้ง 3 คนจนเหลือ 0 BB ครบทุกคน
                      </li>
                    </ul>
                  </li>
                  <li>
                    <strong>3. รับไอเทมเสริมพลัง (Relic) & พกชิปขึ้นชั้นถัดไป:</strong> เมื่อผ่านด่าน ปุ่มสีเขียว <strong>“ผ่านชั้น X!”</strong> จะสว่างขึ้นบนแถบด้านบน กดเพื่อเลือกรับไอเทม Relic 1 ชิ้นติดตัวไปตลอดรอบ และหากคุณทำชิปได้เยอะ ระบบจะพกโบนัสชิปบางส่วนติดตัวขึ้นไปชั้นถัดไปให้ด้วย (สูงสุด 75 BB + โบนัสจากไอเทม)
                  </li>
                  <li>
                    <strong>4. กฎเหล็ก Permadeath (ห้ามชิปหมด!):</strong> ในโหมดหอคอยจะกดเติมชิป Rebuy ฟรีไม่ได้ หากชิปคุณเหลือ <strong>0 BB</strong> (และไม่มีขนนกฟีนิกซ์ช่วยชุบชีวิต) การไต่หอคอยรอบนั้นจะจบลงและต้องเริ่มใหม่ที่ชั้น 1 ครับ
                  </li>
                </ul>
              </div>

              {/* OWNED RELICS LIST */}
              <div className="space-y-1.5">
                <div className="font-extrabold text-sm text-amber-600 dark:text-amber-300">
                  ✨ ไอเทมเสริมพลัง (Relics) ที่คุณถืออยู่ในรอบนี้:
                </div>
                {ownedRelics.length === 0 ? (
                  <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 text-slate-500">
                    ยังไม่มีไอเทม Relic — เคลียร์ด่านชั้นปัจจุบันให้สำเร็จเพื่อเลือกรับชิ้นแรกได้เลย!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ownedRelics.map((r: RelicDef) => (
                      <div
                        key={r.id}
                        className="p-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-start gap-2"
                      >
                        <span className="text-xl leading-none">{r.emoji}</span>
                        <div>
                          <div className="font-extrabold">{r.nameTH}</div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-300">
                            {r.descTH}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
              <button
                type="button"
                onClick={handleRestartTower}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-600 text-rose-500 hover:text-white text-xs font-extrabold transition"
              >
                <RotateCcw className="w-3.5 h-3.5" /> รีเซ็ตเริ่มไต่ชั้น 1 ใหม่
              </button>

              <button
                type="button"
                onClick={closeGuide}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold"
              >
                เข้าใจแล้ว ลุยต่อ!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. STAGE CLEAR & RELIC REWARD MODAL */}
      {rewardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border-2 border-amber-400 shadow-2xl p-5 space-y-4 text-slate-900 dark:text-slate-100">
            <div className="text-center space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-500 text-xs font-black">
                <Sparkles className="w-4 h-4" /> เคลียร์หอคอยชั้น {stageNum}/10 สำเร็จ!
              </div>
              <h2 className="text-lg font-black">
                🎁 เลือกไอเทมเสริมพลัง (Relic) 1 ชิ้นเพื่อพกไปชั้น {stageNum + 1}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ความสามารถของไอเทมจะทำงานช่วยเหลือคุณอัตโนมัติตลอดการไต่หอคอยรอบนี้
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {rewardChoices.map((relic: RelicDef) => (
                <button
                  key={relic.id}
                  type="button"
                  onClick={() => applyAdvanceFloor(relic)}
                  className="p-3.5 rounded-2xl border-2 border-slate-200 dark:border-slate-800 hover:border-emerald-500 bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-500/10 flex items-center gap-3 text-left transition"
                >
                  <span className="text-3xl shrink-0">{relic.emoji}</span>
                  <div className="flex-1">
                    <div className="font-extrabold text-sm text-indigo-600 dark:text-amber-300">
                      {relic.nameTH}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {relic.descTH}
                    </div>
                  </div>
                  <span className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold shrink-0">
                    เลือกชิ้นนี้ →
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. FLOOR 10 CHAMPION MODAL (+ RUN SUMMARY & ENDLESS OPTION) */}
      {victoryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border-2 border-amber-400 shadow-2xl p-5 space-y-3.5 text-slate-900 dark:text-slate-100">
            <div className="text-center space-y-1">
              <div className="text-4xl">👑🏆</div>
              <h2 className="text-lg sm:text-xl font-black text-amber-500">
                พิชิตหอคอยครบ 10 ชั้นสำเร็จ!{' '}
                {completedVictoryRun ? `(บันทึกรอบที่ #${completedVictoryRun.runNumber})` : ''}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                หน้าตักจบ <strong>{heroBB} BB</strong> • ไอเทมสะสม {ownedRelics.length} ชิ้น
              </p>
            </div>

            {completedVictoryRun && (
              <div className="max-h-32 overflow-y-auto p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px] space-y-1">
                {completedVictoryRun.floors.map((fl: TowerFloorLog) => (
                  <div key={fl.stage}>
                    <strong>ชั้น {fl.stage}:</strong> {fl.opponents.join(', ')}
                    {fl.relicPicked ? ` • 🎁 ${fl.relicPicked}` : ''}
                  </div>
                ))}
              </div>
            )}

            {completedVictoryRun && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-amber-500">
                  📝 จด Note สรุปเทคนิคหรือความประทับใจของรอบนี้:
                </label>
                <input
                  type="text"
                  value={endRunNote}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setEndRunNote(e.target.value);
                    updateTowerRunNote(completedVictoryRun.id, e.target.value);
                  }}
                  placeholder="เช่น รอบนี้สายปั๊มชิปโหดมาก บอสชั้น 10 หมอบให้ 3-Bet..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setVictoryOpen(false);
                  openRelicPickerModal();
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow"
              >
                ♾️ ลุยต่อโหมด Endless (ชั้น 11+)
              </button>

              <button
                type="button"
                onClick={handleRestartTower}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-extrabold shadow"
              >
                🔥 เริ่มไต่รอบใหม่ (Lv.1–10)
              </button>

              <button
                type="button"
                onClick={() => {
                  setVictoryOpen(false);
                  resetTowerDraft();
                  onExitRoguelike();
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-extrabold"
              >
                กลับสู่โต๊ะปกติ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. DEFEAT RUN SUMMARY MODAL WITH NOTE */}
      {defeatSummaryRun && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border-2 border-rose-500/70 shadow-2xl p-5 space-y-3.5 text-slate-900 dark:text-slate-100">
            <div className="text-center space-y-1">
              <div className="text-3xl">💀🏰</div>
              <h2 className="text-lg font-black text-rose-500">
                จบการไต่หอคอย รอบที่ #{defeatSummaryRun.runNumber} (ไปถึงชั้น {defeatSummaryRun.highestStage})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ระบบบันทึกเส้นทางและคู่แข่งที่คุณเจอไว้ในสมุดสถิติเรียบร้อยแล้วครับ
              </p>
            </div>

            <div className="max-h-32 overflow-y-auto p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px] space-y-1">
              {defeatSummaryRun.floors.map((fl: TowerFloorLog) => (
                <div key={fl.stage}>
                  <strong>ชั้น {fl.stage}:</strong> {fl.opponents.join(', ')}
                  {fl.relicPicked ? ` • 🎁 ${fl.relicPicked}` : ''}
                </div>
              ))}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-amber-500">
                📝 จด Note บทเรียนจากรอบนี้ไว้แก้ทางรอบหน้า:
              </label>
              <input
                type="text"
                value={endRunNote}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  setEndRunNote(e.target.value);
                  updateTowerRunNote(defeatSummaryRun.id, e.target.value);
                }}
                placeholder="เช่น พลาดดัน All-In ชนตองของพี่เสือใหญ่ที่ชั้น 5..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleRestartTower}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-extrabold shadow"
              >
                🔥 ล้างตา! เริ่มไต่ชั้น 1 ใหม่
              </button>

              <button
                type="button"
                onClick={() => {
                  setDefeatSummaryRun(null);
                  openJournalModal('stats');
                }}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold"
              >
                📊 เปิดดูสมุดสถิติรวม
              </button>

              <button
                type="button"
                onClick={() => setDefeatSummaryRun(null)}
                className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default RoguelikeTowerBar;
