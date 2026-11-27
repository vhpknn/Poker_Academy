import { useState, useEffect, useRef, useCallback } from 'react';
import type { Card } from '../../types/poker';
import type { SeatDisplayData } from './PlayerSeat';
import { useSettingsStore } from '../../store/useSettingsStore';

export type DealSpeedMode = 'slow' | 'normal' | 'fast' | 'instant';

export interface ThaiActionLogEntry {
  id: string;
  step: number;
  kind: 'phase' | 'deal' | 'bot' | 'hero' | 'win';
  textTH: string;
}

interface ChoreographerParams {
  players: SeatDisplayData[];
  boardCards: Array<Card | string>;
  street: string;
  pot: number;
  bigBlind: number;
  dealerSeat: number;
  actualTurnSeat: number | null;
  rawStatusBannerTH?: string;
  showdownLogsTH?: string[];
  winnerSeats: number[];
  dealSpeed: DealSpeedMode;
  stepDelaySec?: number;
}

interface PrevPlayerSnap {
  seatIndex: number;
  name: string;
  isHero: boolean;
  position: string;
  folded: boolean;
  allIn: boolean;
  betThisStreet: number;
  stack: number;
  lastActionLabel: string;
}

interface PrevTableSnap {
  handSig: string;
  street: string;
  boardLen: number;
  isHandOver: boolean;
  players: PrevPlayerSnap[];
}

interface QueuedItem {
  timerId: number;
  executed: boolean;
  run: (muted?: boolean) => void;
}

const FALLBACK_SEC: Record<DealSpeedMode, number> = {
  slow: 2.2,
  normal: 1.4,
  fast: 0.6,
  instant: 0,
};

const SUIT_SYM: Record<string, string> = {
  s: '♠',
  h: '♥',
  d: '♦',
  c: '♣',
};

const NUM_RANK: Record<number, string> = {
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

function cardToPretty(c: Card | string | undefined): string {
  if (!c) return '';
  if (typeof c === 'string') {
    const s = c.slice(-1).toLowerCase();
    const r = c.slice(0, -1).toUpperCase();
    return `${r === 'T' ? '10' : r}${SUIT_SYM[s] ?? s}`;
  }
  const rNum = Number(c.rank);
  const rStr = NUM_RANK[rNum] ?? (String(c.rank) === 'T' ? '10' : String(c.rank));
  const sStr = String(c.suit).toLowerCase();
  return `${rStr}${SUIT_SYM[sStr] ?? sStr}`;
}

function cardToSig(c: Card | string | undefined): string {
  if (!c) return '';
  if (typeof c === 'string') return c;
  if ('code' in c && typeof (c as unknown as { code?: string }).code === 'string') {
    return (c as unknown as { code: string }).code;
  }
  return `${String(c.rank)}${String(c.suit)}`;
}

let sharedAudioCtx: AudioContext | null = null;

function playSoftCardTick(freq = 680): void {
  try {
    const s = (useSettingsStore.getState?.() ?? {}) as unknown as Record<string, unknown>;
    const toggles = (s.toggles as Record<string, boolean> | undefined) ?? {};
    if (s.soundEnabled === false || toggles.sound === false) return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }

    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    const now = sharedAudioCtx.currentTime;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.035);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  } catch {
    // Ignore autoplay restrictions
  }
}

function formatBB(chips: number, bb: number): string {
  if (bb <= 0) return `${chips}`;
  const val = chips / bb;
  return `${Number.isInteger(val) ? val : val.toFixed(1)} BB`;
}

function describeActionTH(
  rawLabel: string | undefined,
  folded: boolean,
  allIn: boolean,
  betThisStreet: number,
  bb: number
): string {
  if (folded) return 'หมอบทิ้งไพ่ (Fold)';
  if (allIn) {
    return `เทหมดหน้าตัก (All-In ${betThisStreet > 0 ? formatBB(betThisStreet, bb) : ''})`.trim();
  }

  const upper = (rawLabel ?? '').trim().toUpperCase();
  const numMatch = upper.match(/(\d+(\.\d+)?)/);
  const parsedChips = numMatch ? Number(numMatch[1]) : betThisStreet;

  if (upper.startsWith('CHECK')) return 'เช็กดูฟรี (Check)';
  if (upper.startsWith('CALL')) {
    return parsedChips > 0 ? `จ่ายตาม (Call ${formatBB(parsedChips, bb)})` : 'จ่ายตาม (Call)';
  }
  if (upper.startsWith('RAISE')) {
    return parsedChips > 0
      ? `เกทับเพิ่มเป็น ${formatBB(parsedChips, bb)} (Raise)`
      : 'เกทับเพิ่ม (Raise)';
  }
  if (upper.startsWith('BET')) {
    return parsedChips > 0 ? `เปิดแทง ${formatBB(parsedChips, bb)} (Bet)` : 'เปิดแทงเดิมพัน (Bet)';
  }
  if (upper.startsWith('ALL')) return 'เทหมดหน้าตัก (All-In)';
  if (betThisStreet > 0) return `วางชิป ${formatBB(betThisStreet, bb)}`;
  return 'ผ่านจังหวะ';
}

export function useTableChoreographer({
  players,
  boardCards,
  street,
  bigBlind,
  dealerSeat,
  actualTurnSeat,
  rawStatusBannerTH,
  showdownLogsTH = [],
  winnerSeats,
  dealSpeed,
  stepDelaySec,
}: ChoreographerParams) {
  const streetLower = street.toLowerCase();
  const isIdle = streetLower === 'idle' || players.length === 0;
  const isHandOver =
    streetLower === 'showdown' || streetLower === 'complete' || streetLower === 'ended';

  const heroSeatObj = players.find((p: SeatDisplayData) => p.isHero) ?? players[0];
  const heroHoleSig = (heroSeatObj?.holeCards ?? []).map(cardToSig).join('');
  const currentHandSig = isIdle ? 'idle' : `${dealerSeat}::${heroHoleSig}`;

  const [animHandSig, setAnimHandSig] = useState<string>(currentHandSig);
  const [dealtMap, setDealtMap] = useState<Record<number, number>>({});
  const [revealedMap, setRevealedMap] = useState<Record<number, boolean>>({});
  const [visibleBoard, setVisibleBoard] = useState<number>(boardCards.length);
  const [visualTurnSeat, setVisualTurnSeat] = useState<number | null>(null);
  const [liveStatusTH, setLiveStatusTH] = useState<string | undefined>(undefined);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [actionLogs, setActionLogs] = useState<ThaiActionLogEntry[]>([]);

  const queueItemsRef = useRef<QueuedItem[]>([]);
  const finishTimerRef = useRef<number | null>(null);
  const queueEndTimeRef = useRef<number>(0);
  const stepCounterRef = useRef<number>(0);
  const prevSnapRef = useRef<PrevTableSnap | null>(null);
  const lastHeroPromptRef = useRef<string>('');

  const latestRef = useRef({
    players,
    boardLen: boardCards.length,
    street,
    isHandOver,
    actualTurnSeat,
    currentHandSig,
  });
  latestRef.current = {
    players,
    boardLen: boardCards.length,
    street,
    isHandOver,
    actualTurnSeat,
    currentHandSig,
  };

  const pushLog = useCallback((kind: ThaiActionLogEntry['kind'], textTH: string) => {
    stepCounterRef.current += 1;
    const step = stepCounterRef.current;
    setActionLogs((prev: ThaiActionLogEntry[]) => [
      ...prev,
      { id: `${Date.now()}-${step}-${Math.random()}`, step, kind, textTH },
    ]);
  }, []);

  const clearAllQueueTimers = useCallback(() => {
    queueItemsRef.current.forEach((item: QueuedItem) => window.clearTimeout(item.timerId));
    queueItemsRef.current = [];
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    queueEndTimeRef.current = 0;
  }, []);

  const finalizeToLatestState = useCallback(() => {
    const snap = latestRef.current;
    const fullDealt: Record<number, number> = {};
    const fullRev: Record<number, boolean> = {};
    snap.players.forEach((p: SeatDisplayData) => {
      fullDealt[p.seatIndex] = 2;
      fullRev[p.seatIndex] = true;
    });

    setAnimHandSig(snap.currentHandSig);
    setDealtMap(fullDealt);
    setRevealedMap(fullRev);
    setVisibleBoard(snap.boardLen);
    setVisualTurnSeat(null);
    setLiveStatusTH(undefined);
    setIsAnimating(false);

    const heroNow = snap.players.find((p: SeatDisplayData) => p.isHero);
    if (!snap.isHandOver && heroNow && snap.actualTurnSeat === heroNow.seatIndex) {
      const promptKey = `${snap.currentHandSig}:${snap.street}:${heroNow.stack}`;
      if (lastHeroPromptRef.current !== promptKey) {
        lastHeroPromptRef.current = promptKey;
        pushLog(
          'phase',
          `👉 ถึงตาของคุณ (${heroNow.positionLabel ?? 'Hero'}) รอบ ${snap.street.toUpperCase()}`
        );
      }
    }
  }, [pushLog]);

  const enqueueStep = useCallback(
    (holdMs: number, fn: (muted?: boolean) => void) => {
      const now = performance.now();
      const startAt = Math.max(now, queueEndTimeRef.current);
      const endAt = startAt + Math.max(0, holdMs);
      queueEndTimeRef.current = endAt;

      const startDelay = Math.max(0, Math.round(startAt - now));
      const item: QueuedItem = {
        timerId: 0,
        executed: false,
        run: fn,
      };

      if (startDelay === 0) {
        item.executed = true;
        fn(false);
      } else {
        item.timerId = window.setTimeout(() => {
          item.executed = true;
          fn(false);
        }, startDelay);
        queueItemsRef.current.push(item);
      }

      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
      const totalRemain = Math.max(20, Math.round(queueEndTimeRef.current - performance.now()));
      finishTimerRef.current = window.setTimeout(() => {
        queueItemsRef.current = [];
        finishTimerRef.current = null;
        finalizeToLatestState();
      }, totalRemain);
    },
    [finalizeToLatestState]
  );

  const skipAnimation = useCallback(() => {
    const pending = [...queueItemsRef.current];
    clearAllQueueTimers();
    pending.forEach((item: QueuedItem) => {
      if (!item.executed) {
        item.executed = true;
        item.run(true);
      }
    });
    finalizeToLatestState();
  }, [clearAllQueueTimers, finalizeToLatestState]);

  const clearLogs = useCallback(() => {
    stepCounterRef.current = 0;
    setActionLogs([]);
  }, []);

  useEffect(() => () => clearAllQueueTimers(), [clearAllQueueTimers]);

  useEffect(() => {
    if (isIdle) {
      clearAllQueueTimers();
      setAnimHandSig('idle');
      setVisibleBoard(0);
      setIsAnimating(false);
      setLiveStatusTH(undefined);
      prevSnapRef.current = null;
      lastHeroPromptRef.current = '';
      return;
    }

    const effSec =
      typeof stepDelaySec === 'number' ? stepDelaySec : FALLBACK_SEC[dealSpeed] ?? 1.4;
    const isInstant = effSec <= 0;

    // Deal cards briskly (max 0.35s/card) so 12 hole cards never take 15+ seconds,
    // while keeping full user-selected seconds for each bot action & community card!
    const cardDealMs = isInstant ? 0 : Math.max(80, Math.min(350, Math.round(effSec * 160)));
    const botHoldMs = isInstant ? 0 : Math.round(effSec * 1000);
    const boardHoldMs = isInstant ? 0 : Math.round(effSec * 850);

    const prev = prevSnapRef.current;
    const numPlayers = players.length;
    const dealerIdx = Math.max(
      0,
      players.findIndex((p: SeatDisplayData) => p.seatIndex === dealerSeat)
    );

    const buildClockwise = (startOffset: number): SeatDisplayData[] => {
      const list: SeatDisplayData[] = [];
      for (let i = 0; i < numPlayers; i++) {
        list.push(players[(dealerIdx + startOffset + i) % numPlayers]);
      }
      return list;
    };

    const currentSnap: PrevTableSnap = {
      handSig: currentHandSig,
      street: streetLower,
      boardLen: boardCards.length,
      isHandOver,
      players: players.map((p: SeatDisplayData) => ({
        seatIndex: p.seatIndex,
        name: p.name,
        isHero: p.isHero,
        position: p.positionLabel ?? '',
        folded: Boolean(p.folded),
        allIn: Boolean(p.allIn),
        betThisStreet: Number(p.betThisStreet ?? 0),
        stack: Number(p.stack ?? 0),
        lastActionLabel: String(p.lastActionLabel ?? ''),
      })),
    };

    // =========================================================
    // CASE 1: NEW HAND STARTED
    // =========================================================
    if (!prev || prev.handSig !== currentHandSig) {
      clearAllQueueTimers();
      stepCounterRef.current = 0;
      lastHeroPromptRef.current = '';
      setActionLogs([]);
      setAnimHandSig(currentHandSig);
      prevSnapRef.current = currentSnap;

      const dealOrder = buildClockwise(1);
      const dealerPlayer = players[dealerIdx];
      const sbPlayer = numPlayers === 2 ? dealerPlayer : dealOrder[0];
      const bbPlayer = numPlayers === 2 ? dealOrder[0] : dealOrder[1];

      const preflopOrder = numPlayers === 2 ? buildClockwise(0) : buildClockwise(3);
      const syncBotsActed: SeatDisplayData[] = [];
      for (const p of preflopOrder) {
        if (actualTurnSeat !== null && p.seatIndex === actualTurnSeat) break;
        if (!p.isHero) {
          const lbl = (p.lastActionLabel ?? '').toUpperCase();
          const acted =
            Boolean(p.folded) ||
            Boolean(p.allIn) ||
            (lbl.length > 0 && !lbl.startsWith('SB') && !lbl.startsWith('BB'));
          if (acted) syncBotsActed.push(p);
        }
      }

      if (isInstant) {
        pushLog('phase', `เริ่มตาใหม่ • ปุ่มเจ้ามือ (D) อยู่ที่ ${dealerPlayer?.name ?? 'BTN'}`);
        pushLog(
          'deal',
          `วางชิปบลายด์: ${sbPlayer?.name ?? 'SB'} (0.5 BB) • ${bbPlayer?.name ?? 'BB'} (1 BB) • แจกไพ่ครบคนละ 2 ใบ`
        );
        syncBotsActed.forEach((b: SeatDisplayData) => {
          pushLog(
            'bot',
            `${b.name} (${b.positionLabel ?? ''}): ${describeActionTH(
              b.lastActionLabel,
              Boolean(b.folded),
              Boolean(b.allIn),
              Number(b.betThisStreet ?? 0),
              bigBlind
            )}`
          );
        });
        finalizeToLatestState();
        return;
      }

      const initDealt: Record<number, number> = {};
      const initRev: Record<number, boolean> = {};
      players.forEach((p: SeatDisplayData) => {
        initDealt[p.seatIndex] = 0;
        initRev[p.seatIndex] = p.isHero;
      });

      setDealtMap(initDealt);
      setRevealedMap(initRev);
      setVisibleBoard(0);
      setVisualTurnSeat(null);
      setIsAnimating(true);

      enqueueStep(150, () => {
        pushLog('phase', `เริ่มตาใหม่ • ปุ่มเจ้ามือ (D) อยู่ที่ ${dealerPlayer?.name ?? 'BTN'}`);
        pushLog(
          'deal',
          `วางชิปบลายด์: ${sbPlayer?.name ?? 'SB'} (0.5 BB) • ${bbPlayer?.name ?? 'BB'} (1 BB)`
        );
        setLiveStatusTH('🃏 กำลังแจกไพ่ทีละใบวนตามเข็มนาฬิกา...');
      });

      for (let pass = 1; pass <= 2; pass++) {
        for (const seatPlayer of dealOrder) {
          const targetSeat = seatPlayer.seatIndex;
          const pName = seatPlayer.name;
          enqueueStep(cardDealMs, (muted) => {
            if (!muted) playSoftCardTick(pass === 1 ? 660 : 740);
            setDealtMap((old: Record<number, number>) => ({
              ...old,
              [targetSeat]: pass,
            }));
            setLiveStatusTH(`🃏 แจกไพ่ใบที่ ${pass}/2 ให้ ${pName}...`);
          });
        }
      }

      enqueueStep(180, () => {
        const guaranteedTwo: Record<number, number> = {};
        latestRef.current.players.forEach((p: SeatDisplayData) => {
          guaranteedTwo[p.seatIndex] = 2;
        });
        setDealtMap(guaranteedTwo);
        pushLog('deal', 'แจกไพ่ประจำตัวครบทุกคนคนละ 2 ใบ เริ่มรอบ PRE-FLOP');
      });

      for (const bot of syncBotsActed) {
        const bSeat = bot.seatIndex;
        const desc = `${bot.name} (${bot.positionLabel ?? ''}): ${describeActionTH(
          bot.lastActionLabel,
          Boolean(bot.folded),
          Boolean(bot.allIn),
          Number(bot.betThisStreet ?? 0),
          bigBlind
        )}`;
        enqueueStep(botHoldMs, (muted) => {
          if (!muted) playSoftCardTick(520);
          setVisualTurnSeat(bSeat);
          setRevealedMap((old: Record<number, boolean>) => ({ ...old, [bSeat]: true }));
          setLiveStatusTH(`🤖 ${desc}`);
          pushLog('bot', desc);
        });
      }

      if (boardCards.length > 0) {
        for (let idx = 1; idx <= boardCards.length; idx++) {
          const pretty = cardToPretty(boardCards[idx - 1]);
          enqueueStep(boardHoldMs, (muted) => {
            if (!muted) playSoftCardTick(820);
            setVisibleBoard(idx);
            setLiveStatusTH(`✨ เปิดไพ่กองกลางใบที่ ${idx}: ${pretty}`);
            pushLog('deal', `หงายไพ่กองกลางใบที่ ${idx}: ${pretty}`);
          });
        }
      }

      return;
    }

    // =========================================================
    // CASE 2: MID-HAND DELTAS (APPEND TO QUEUE — NEVER WIPE DEAL TIMERS!)
    // =========================================================
    const prevHero = prev.players.find((p: PrevPlayerSnap) => p.isHero);
    const currHero = currentSnap.players.find((p: PrevPlayerSnap) => p.isHero);

    const streetChanged = prev.street !== currentSnap.street;
    const boardGrew = currentSnap.boardLen > prev.boardLen;
    const handJustEnded = !prev.isHandOver && isHandOver;

    const heroChanged = Boolean(
      prevHero &&
        currHero &&
        (prevHero.folded !== currHero.folded ||
          prevHero.allIn !== currHero.allIn ||
          prevHero.stack !== currHero.stack ||
          (prevHero.lastActionLabel !== currHero.lastActionLabel &&
            currHero.lastActionLabel.length > 0))
    );

    const changedBots: PrevPlayerSnap[] = [];
    const postOrder = buildClockwise(1);
    for (const seatP of postOrder) {
      if (seatP.isHero) continue;
      const pp = prev.players.find((x: PrevPlayerSnap) => x.seatIndex === seatP.seatIndex);
      const cp = currentSnap.players.find((x: PrevPlayerSnap) => x.seatIndex === seatP.seatIndex);
      if (!pp || !cp) continue;

      const botDiff =
        pp.folded !== cp.folded ||
        pp.allIn !== cp.allIn ||
        pp.stack !== cp.stack ||
        (cp.lastActionLabel.length > 0 && pp.lastActionLabel !== cp.lastActionLabel);

      if (botDiff) {
        changedBots.push(cp);
      }
    }

    if (!streetChanged && !boardGrew && !heroChanged && changedBots.length === 0 && !handJustEnded) {
      return;
    }

    prevSnapRef.current = currentSnap;

    if (isInstant) {
      if (prevHero && currHero && heroChanged) {
        const chipsUsed = Math.max(0, prevHero.stack - currHero.stack);
        const hText = currHero.folded
          ? 'หมอบทิ้งไพ่ (Fold)'
          : chipsUsed === 0
          ? 'เช็กดูฟรี (Check)'
          : `ลงชิป (${formatBB(chipsUsed, bigBlind)})`;
        pushLog('hero', `คุณ (${currHero.position || 'Hero'}): ${hText}`);
      }
      changedBots.forEach((cp: PrevPlayerSnap) => {
        pushLog(
          'bot',
          `${cp.name} (${cp.position}): ${describeActionTH(
            cp.lastActionLabel,
            cp.folded,
            cp.allIn,
            cp.betThisStreet,
            bigBlind
          )}`
        );
      });
      if (boardGrew) {
        for (let idx = prev.boardLen + 1; idx <= currentSnap.boardLen; idx++) {
          pushLog('deal', `หงายไพ่กองกลางใบที่ ${idx}: ${cardToPretty(boardCards[idx - 1])}`);
        }
      }
      if (handJustEnded) {
        showdownLogsTH.forEach((line: string) => pushLog('deal', line));
        if (rawStatusBannerTH) pushLog('win', rawStatusBannerTH);
      }
      finalizeToLatestState();
      return;
    }

    setIsAnimating(true);

    // Hide newly changed bots' badges until their queued step plays
    if (changedBots.length > 0) {
      setRevealedMap((old: Record<number, boolean>) => {
        const next = { ...old };
        changedBots.forEach((b: PrevPlayerSnap) => {
          const wasAlreadyFolded = prev.players.find(
            (x: PrevPlayerSnap) => x.seatIndex === b.seatIndex
          )?.folded;
          if (!wasAlreadyFolded) {
            next[b.seatIndex] = false;
          }
        });
        return next;
      });
    }

    // 1) Hero's own action
    if (prevHero && currHero && heroChanged) {
      const chipsUsed = Math.max(0, prevHero.stack - currHero.stack);
      const heroActText = currHero.folded
        ? 'หมอบทิ้งไพ่ (Fold)'
        : currHero.allIn
        ? `เทหมดหน้าตัก (All-In ${formatBB(chipsUsed || currHero.betThisStreet, bigBlind)})`
        : chipsUsed === 0
        ? 'เช็กดูฟรี (Check)'
        : currHero.lastActionLabel.toUpperCase().startsWith('RAISE') ||
          currHero.lastActionLabel.toUpperCase().startsWith('BET')
        ? `เกทับ/แทงเพิ่ม (${formatBB(chipsUsed, bigBlind)})`
        : `จ่ายตาม (${formatBB(chipsUsed, bigBlind)})`;

      enqueueStep(160, () => {
        pushLog('hero', `คุณ (${currHero.position || 'Hero'}): ${heroActText}`);
      });
    }

    // 2) Bots that acted BEFORE the street changed (or on the same street)
    const botsBeforeBoard = streetChanged
      ? changedBots.filter((b: PrevPlayerSnap) => b.folded || b.lastActionLabel.length === 0)
      : changedBots;

    const botsAfterBoard = streetChanged
      ? changedBots.filter((b: PrevPlayerSnap) => !b.folded && b.lastActionLabel.length > 0)
      : [];

    for (const cp of botsBeforeBoard) {
      const pp = prev.players.find((x: PrevPlayerSnap) => x.seatIndex === cp.seatIndex);
      const chipDiff = pp ? Math.max(0, pp.stack - cp.stack) : cp.betThisStreet;
      const actionStr =
        streetChanged && !cp.folded && chipDiff > 0
          ? `จ่ายตาม ${formatBB(chipDiff, bigBlind)} (Call)`
          : describeActionTH(
              cp.lastActionLabel,
              cp.folded,
              cp.allIn,
              cp.betThisStreet || chipDiff,
              bigBlind
            );
      const desc = `${cp.name} (${cp.position}): ${actionStr}`;

      enqueueStep(botHoldMs, (muted) => {
        if (!muted) playSoftCardTick(540);
        setVisualTurnSeat(cp.seatIndex);
        setRevealedMap((old: Record<number, boolean>) => ({ ...old, [cp.seatIndex]: true }));
        setLiveStatusTH(`🤖 ${desc}`);
        pushLog('bot', desc);
      });
    }

    // 3) Flip new community cards ONE BY ONE
    if (boardGrew) {
      for (let idx = prev.boardLen + 1; idx <= currentSnap.boardLen; idx++) {
        if (idx === 1) {
          enqueueStep(180, () => {
            setVisualTurnSeat(null);
            pushLog('phase', '━━━ เปิดไพ่กองกลางรอบ FLOP (3 ใบแรก) ━━━');
          });
        } else if (idx === 4) {
          enqueueStep(180, () => {
            setVisualTurnSeat(null);
            pushLog('phase', '━━━ เปิดไพ่กองกลางรอบ TURN (ใบที่ 4) ━━━');
          });
        } else if (idx === 5) {
          enqueueStep(180, () => {
            setVisualTurnSeat(null);
            pushLog('phase', '━━━ เปิดไพ่กองกลางรอบ RIVER (ใบที่ 5 สุดท้าย) ━━━');
          });
        }

        const cardPretty = cardToPretty(boardCards[idx - 1]);
        enqueueStep(boardHoldMs, (muted) => {
          if (!muted) playSoftCardTick(820);
          setVisibleBoard(idx);
          setLiveStatusTH(`✨ เปิดไพ่กองกลางใบที่ ${idx}/5: [ ${cardPretty} ]`);
          pushLog('deal', `หงายไพ่กองกลางใบที่ ${idx}: ${cardPretty}`);
        });
      }
    }

    // 4) Bots that already acted on the newly opened street
    for (const cp of botsAfterBoard) {
      const desc = `${cp.name} (${cp.position}): ${describeActionTH(
        cp.lastActionLabel,
        cp.folded,
        cp.allIn,
        cp.betThisStreet,
        bigBlind
      )}`;
      enqueueStep(botHoldMs, (muted) => {
        if (!muted) playSoftCardTick(540);
        setVisualTurnSeat(cp.seatIndex);
        setRevealedMap((old: Record<number, boolean>) => ({ ...old, [cp.seatIndex]: true }));
        setLiveStatusTH(`🤖 ${desc}`);
        pushLog('bot', desc);
      });
    }

    // 5) Showdown summary
    if (handJustEnded) {
      const winners = players.filter((p: SeatDisplayData) => winnerSeats.includes(p.seatIndex));
      const winNames = winners.map((w: SeatDisplayData) => w.name).join(', ');
      const winMsg =
        rawStatusBannerTH ??
        (winNames ? `🏆 จบมือ! ผู้ชนะคือ ${winNames}` : '🏁 จบการเปิดไพ่ตัดสิน (Showdown)');
      const detailLines = [...showdownLogsTH];

      enqueueStep(Math.max(400, Math.round(botHoldMs * 0.7)), () => {
        setVisualTurnSeat(null);
        setLiveStatusTH(winMsg);
        detailLines.forEach((line: string) => pushLog('deal', line));
        pushLog('win', winMsg);
      });
    }
  }, [
    isIdle,
    currentHandSig,
    players,
    boardCards,
    street,
    streetLower,
    isHandOver,
    dealerSeat,
    actualTurnSeat,
    bigBlind,
    dealSpeed,
    stepDelaySec,
    rawStatusBannerTH,
    showdownLogsTH,
    winnerSeats,
    clearAllQueueTimers,
    enqueueStep,
    finalizeToLatestState,
    pushLog,
  ]);

  const effDelay =
    typeof stepDelaySec === 'number' ? stepDelaySec : FALLBACK_SEC[dealSpeed] ?? 1.4;
  const isFreshUnprocessedHand = !isIdle && effDelay > 0 && animHandSig !== currentHandSig;

  const effectiveDealtCounts: Record<number, number> = {};
  const effectiveRevealed: Record<number, boolean> = {};
  players.forEach((p: SeatDisplayData) => {
    effectiveDealtCounts[p.seatIndex] = isFreshUnprocessedHand
      ? 0
      : dealtMap[p.seatIndex] ?? 2;
    effectiveRevealed[p.seatIndex] = isFreshUnprocessedHand
      ? p.isHero
      : revealedMap[p.seatIndex] ?? true;
  });

  const effectiveBoardCount = isFreshUnprocessedHand
    ? 0
    : Math.min(visibleBoard, boardCards.length);

  return {
    dealtCardCounts: effectiveDealtCounts,
    visibleBoardCount: effectiveBoardCount,
    revealedSeats: effectiveRevealed,
    visualTurnSeat,
    liveStatusTH,
    isAnimating: isAnimating || isFreshUnprocessedHand,
    actionLogs,
    skipAnimation,
    clearLogs,
  };
}
