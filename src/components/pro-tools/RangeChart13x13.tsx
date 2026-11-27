import React, { useState, useEffect, useMemo } from 'react';
import {
  Grid,
  HelpCircle,
  Sparkles,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Target,
} from 'lucide-react';
import { useSettingsStore } from '../../store/useSettingsStore';
import { HoverTooltip } from '../common/HoverTooltip';

export type PositionKey = 'UTG' | 'MP' | 'CO' | 'BTN' | 'SB' | 'BB';
export type RangeAction = 'raise' | 'call' | 'fold';

export interface RangeChart13x13Props {
  position?: string;
  defaultPosition?: string;
  initialPosition?: string;
  heroPosition?: string;
  highlightHand?: string;
  activeHand?: string;
  heroHand?: string;
  holeCards?: unknown[];
  heroCards?: unknown[];
  compact?: boolean;
  onSelectHand?: (hand: string) => void;
  className?: string;
  [key: string]: unknown;
}

const RANKS: string[] = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];

const RANK_NAME_TH: Record<string, string> = {
  A: 'A (เอซ)',
  K: 'K (คิง)',
  Q: 'Q (แหม่ม)',
  J: 'J (แจ็ค)',
  T: '10 (T)',
  '9': '9',
  '8': '8',
  '7': '7',
  '6': '6',
  '5': '5',
  '4': '4',
  '3': '3',
  '2': '2',
};

const POSITIONS: PositionKey[] = ['UTG', 'MP', 'CO', 'BTN', 'SB', 'BB'];

const RAISE_SETS: Record<PositionKey, Set<string>> = {
  UTG: new Set([
    'AA', 'KK', 'QQ', 'JJ', 'TT', '99', '88', '77', '66',
    'AKs', 'AQs', 'AJs', 'ATs', 'A5s', 'A4s',
    'KQs', 'KJs', 'KTs', 'QJs', 'QTs', 'JTs', 'T9s',
    'AKo', 'AQo', 'KQo',
  ]),
  MP: new Set([
    'AA', 'KK', 'QQ', 'JJ', 'TT', '99', '88', '77', '66', '55',
    'AKs', 'AQs', 'AJs', 'ATs', 'A9s', 'A8s', 'A5s', 'A4s', 'A3s',
    'KQs', 'KJs', 'KTs', 'K9s', 'QJs', 'QTs', 'JTs', 'J9s', 'T9s', '98s', '87s',
    'AKo', 'AQo', 'AJo', 'KQo',
  ]),
  CO: new Set([
    'AA', 'KK', 'QQ', 'JJ', 'TT', '99', '88', '77', '66', '55', '44', '33', '22',
    'AKs', 'AQs', 'AJs', 'ATs', 'A9s', 'A8s', 'A7s', 'A6s', 'A5s', 'A4s', 'A3s', 'A2s',
    'KQs', 'KJs', 'KTs', 'K9s', 'K8s',
    'QJs', 'QTs', 'Q9s', 'JTs', 'J9s', 'T9s', 'T8s', '98s', '87s', '76s', '65s',
    'AKo', 'AQo', 'AJo', 'ATo', 'KQo', 'KJo', 'QJo',
  ]),
  BTN: new Set([
    'AA', 'KK', 'QQ', 'JJ', 'TT', '99', '88', '77', '66', '55', '44', '33', '22',
    'AKs', 'AQs', 'AJs', 'ATs', 'A9s', 'A8s', 'A7s', 'A6s', 'A5s', 'A4s', 'A3s', 'A2s',
    'KQs', 'KJs', 'KTs', 'K9s', 'K8s', 'K7s', 'K6s', 'K5s', 'K4s', 'K3s', 'K2s',
    'QJs', 'QTs', 'Q9s', 'Q8s', 'Q7s', 'Q6s',
    'JTs', 'J9s', 'J8s', 'J7s',
    'T9s', 'T8s', 'T7s', '98s', '97s', '87s', '86s', '76s', '75s', '65s', '54s',
    'AKo', 'AQo', 'AJo', 'ATo', 'A9o', 'A8o', 'A7o', 'A6o', 'A5o', 'A4o',
    'KQo', 'KJo', 'KTo', 'K9o', 'QJo', 'QTo', 'Q9o', 'JTo', 'J9o', 'T9o',
  ]),
  SB: new Set([
    'AA', 'KK', 'QQ', 'JJ', 'TT', '99', '88', '77', '66', '55', '44', '33', '22',
    'AKs', 'AQs', 'AJs', 'ATs', 'A9s', 'A8s', 'A7s', 'A6s', 'A5s', 'A4s', 'A3s', 'A2s',
    'KQs', 'KJs', 'KTs', 'K9s', 'K8s', 'K7s', 'K6s',
    'QJs', 'QTs', 'Q9s', 'Q8s', 'JTs', 'J9s', 'J8s', 'T9s', 'T8s', '98s', '87s', '76s', '65s', '54s',
    'AKo', 'AQo', 'AJo', 'ATo', 'A9o', 'A8o', 'KQo', 'KJo', 'KTo', 'QJo', 'QTo', 'JTo',
  ]),
  BB: new Set([
    'AA', 'KK', 'QQ', 'JJ', 'TT', '99', '88',
    'AKs', 'AQs', 'AJs', 'ATs', 'A5s', 'A4s', 'KQs', 'KJs', 'QJs', 'JTs',
    'AKo', 'AQo', 'KQo',
  ]),
};

const CALL_MIX_SETS: Record<PositionKey, Set<string>> = {
  UTG: new Set(['55', 'A9s', 'A8s', '98s', 'AJo', 'KJo']),
  MP: new Set(['44', '33', '22', 'A7s', 'A6s', 'A2s', 'Q9s', '76s', 'KJo', 'QJo']),
  CO: new Set(['K7s', 'K6s', 'Q8s', '97s', '54s', 'A9o', 'KTo', 'QTo', 'JTo']),
  BTN: new Set([
    'Q5s', 'Q4s', 'Q3s', 'Q2s', 'J6s', 'T6s', '96s', '64s', '43s',
    'A3o', 'A2o', 'K8o', 'Q8o', 'J8o', '98o', '87o',
  ]),
  SB: new Set(['K5s', 'K4s', 'Q7s', '97s', '86s', 'A7o', 'A6o', 'A5o', 'K9o', 'Q9o', 'T9o']),
  BB: new Set([
    '77', '66', '55', '44', '33', '22',
    'A9s', 'A8s', 'A7s', 'A6s', 'A3s', 'A2s',
    'KTs', 'K9s', 'K8s', 'K7s', 'K6s', 'K5s', 'K4s', 'K3s', 'K2s',
    'QTs', 'Q9s', 'Q8s', 'Q7s', 'Q6s',
    'J9s', 'J8s', 'J7s', 'T9s', 'T8s', '98s', '97s', '87s', '86s', '76s', '65s', '54s',
    'AJo', 'ATo', 'A9o', 'A8o', 'A7o', 'KJo', 'KTo', 'K9o', 'QJo', 'QTo', 'JTo', 'T9o',
  ]),
};

function getCellLabel(rowIdx: number, colIdx: number): string {
  const r1 = RANKS[rowIdx];
  const r2 = RANKS[colIdx];
  if (rowIdx === colIdx) return `${r1}${r2}`;
  if (rowIdx < colIdx) return `${r1}${r2}s`;
  return `${r2}${r1}o`;
}

function getActionForHand(pos: PositionKey, hand: string): RangeAction {
  if (RAISE_SETS[pos].has(hand)) return 'raise';
  if (CALL_MIX_SETS[pos].has(hand)) return 'call';
  return 'fold';
}

function normalizePos(raw?: unknown): PositionKey | null {
  if (typeof raw !== 'string') return null;
  const up = raw.trim().toUpperCase();
  if (POSITIONS.includes(up as PositionKey)) return up as PositionKey;
  if (up === 'DEALER' || up === 'D') return 'BTN';
  return null;
}

function cardsToComboLabel(cards?: unknown[]): string | null {
  if (!Array.isArray(cards) || cards.length < 2) return null;
  const parseOne = (c: unknown): { rIdx: number; suit: string } | null => {
    if (!c) return null;
    if (typeof c === 'string' && c.length >= 2) {
      const rChar = c.slice(0, -1).toUpperCase();
      const normR = rChar === '10' ? 'T' : rChar;
      const idx = RANKS.indexOf(normR);
      return idx >= 0 ? { rIdx: idx, suit: c.slice(-1).toLowerCase() } : null;
    }
    if (typeof c === 'object') {
      const obj = c as Record<string, unknown>;
      const rawRank = obj.rank ?? obj.value ?? obj.r;
      const suit = String(obj.suit ?? obj.s ?? '').toLowerCase();
      let normR = '';
      if (typeof rawRank === 'number') {
        const numMap: Record<number, string> = {
          14: 'A', 13: 'K', 12: 'Q', 11: 'J', 10: 'T',
        };
        normR = numMap[rawRank] ?? String(rawRank);
      } else if (typeof rawRank === 'string') {
        const up = rawRank.toUpperCase();
        normR = up === '10' ? 'T' : up;
      }
      const idx = RANKS.indexOf(normR);
      return idx >= 0 ? { rIdx: idx, suit } : null;
    }
    return null;
  };

  const c1 = parseOne(cards[0]);
  const c2 = parseOne(cards[1]);
  if (!c1 || !c2) return null;

  if (c1.rIdx === c2.rIdx) {
    return `${RANKS[c1.rIdx]}${RANKS[c2.rIdx]}`;
  }
  const high = c1.rIdx < c2.rIdx ? c1 : c2;
  const low = c1.rIdx < c2.rIdx ? c2 : c1;
  const suited = high.suit && low.suit && high.suit === low.suit;
  return `${RANKS[high.rIdx]}${RANKS[low.rIdx]}${suited ? 's' : 'o'}`;
}

function describeHandTH(hand: string, pos: PositionKey, action: RangeAction): {
  titleTH: string;
  zoneTH: string;
  actionBadgeTH: string;
  reasonTH: string;
} {
  const r1 = hand[0] ?? 'A';
  const r2 = hand[1] ?? 'K';
  const suffix = hand[2] ?? '';

  let titleTH = '';
  let zoneTH = '';
  if (!suffix) {
    titleTH = `${hand} — ไพ่คู่ ${RANK_NAME_TH[r1] ?? r1}`;
    zoneTH = 'โซนแนวทแยง (Pocket Pair — ไพ่คู่ในมือ)';
  } else if (suffix === 's') {
    titleTH = `${hand} — ไพ่ ${RANK_NAME_TH[r1]} กับ ${RANK_NAME_TH[r2]} ดอกเดียวกัน`;
    zoneTH = 'โซนขวาบน (s = Suited ดอกเดียวกัน มีลุ้นติดฟลัช)';
  } else {
    titleTH = `${hand} — ไพ่ ${RANK_NAME_TH[r1]} กับ ${RANK_NAME_TH[r2]} คนละดอก`;
    zoneTH = 'โซนซ้ายล่าง (o = Offsuit คนละดอก โอกาสติดฟลัชยากกว่า)';
  }

  let actionBadgeTH = '';
  let reasonTH = '';

  if (action === 'raise') {
    actionBadgeTH = pos === 'BB' ? '🟢 แนะนำ: เกทับกลับ (3-Bet / Raise)' : '🟢 แนะนำ: เกทับเปิดเกม (Open Raise)';
    reasonTH =
      pos === 'UTG' || pos === 'MP'
        ? `ไพ่แข็งแกร่งระดับต้นตาราง เล่นทำกำไรได้ดีแม้ต้องพูดต้นน้ำในตำแหน่ง ${pos}`
        : `อยู่ในเกณฑ์ได้เปรียบของตำแหน่ง ${pos} กดเกทับเพื่อชิงกองกลางหรือบีบให้คู่แข่งหมอบ`;
  } else if (action === 'call') {
    actionBadgeTH =
      pos === 'BB'
        ? '🟡 แนะนำ: จ่ายตามป้องกันบลายด์ (Call / Defend)'
        : '🟡 แนะนำ: เล่นตามจังหวะ / ตามถ้าราคาถูก (Mix / Call)';
    reasonTH =
      pos === 'BB'
        ? 'คุณวางบลายด์ใหญ่ไว้แล้ว ต้นทุนจ่ายตามต่ำ จึงคุ้มค่าที่จะดู Flop เพื่อลุ้นพัฒนาไพ่'
        : `ไพ่ก้ำกึ่งในตำแหน่ง ${pos} พอเล่นได้หากโต๊ะไม่ดุดัน แต่ถ้าโดนเกทับแพงควรหมอบ`;
  } else {
    actionBadgeTH = '⚪ แนะนำ: หมอบทิ้งรักษาชิป (Fold)';
    reasonTH = `ไพ่ชุดนี้เสียเปรียบในตำแหน่ง ${pos} หากฝืนเล่นระยะยาวจะเสียชิปฟรี แนะนำรอไพ่โซนสีเขียวครับ`;
  }

  return { titleTH, zoneTH, actionBadgeTH, reasonTH };
}

interface DrillQuestion {
  pos: PositionKey;
  hand: string;
  answer: RangeAction;
}

function createDrillQuestion(preferredPos?: PositionKey): DrillQuestion {
  const pos = preferredPos ?? POSITIONS[Math.floor(Math.random() * POSITIONS.length)];
  const r = Math.floor(Math.random() * 13);
  const c = Math.floor(Math.random() * 13);
  const hand = getCellLabel(r, c);
  return {
    pos,
    hand,
    answer: getActionForHand(pos, hand),
  };
}

export const RangeChart13x13: React.FC<RangeChart13x13Props> = (props) => {
  const {
    compact = false,
    onSelectHand,
    className = '',
  } = props;

  const settings = useSettingsStore() as unknown as Record<string, unknown>;
  const toggles = (settings.toggles as Record<string, boolean> | undefined) ?? {};
  const tooltipsEnabled = toggles.hoverTooltips !== false;

  const externalPos =
    normalizePos(props.position) ??
    normalizePos(props.heroPosition) ??
    normalizePos(props.defaultPosition) ??
    normalizePos(props.initialPosition);

  const externalHand = useMemo(() => {
    const strHand = props.highlightHand ?? props.heroHand ?? props.activeHand;
    if (typeof strHand === 'string' && strHand.trim().length >= 2) {
      return strHand.trim();
    }
    return cardsToComboLabel(props.holeCards ?? props.heroCards);
  }, [props.highlightHand, props.heroHand, props.activeHand, props.holeCards, props.heroCards]);

  const [pos, setPos] = useState<PositionKey>(externalPos ?? 'BTN');
  const [showGuide, setShowGuide] = useState<boolean>(false);
  const [hoveredCell, setHoveredCell] = useState<{
    hand: string;
    row: number;
    col: number;
  } | null>(null);

  const [drillMode, setDrillMode] = useState<boolean>(false);
  const [drillQ, setDrillQ] = useState<DrillQuestion>(() => createDrillQuestion('BTN'));
  const [drillPick, setDrillPick] = useState<RangeAction | null>(null);
  const [drillStreak, setDrillStreak] = useState<number>(0);

  useEffect(() => {
    if (externalPos) {
      setPos(externalPos);
    }
  }, [externalPos]);

  const posPlayablePct = useMemo(() => {
    const map: Record<PositionKey, number> = {
      UTG: 0, MP: 0, CO: 0, BTN: 0, SB: 0, BB: 0,
    };
    POSITIONS.forEach((pKey: PositionKey) => {
      let combos = 0;
      for (let r = 0; r < 13; r++) {
        for (let c = 0; c < 13; c++) {
          const h = getCellLabel(r, c);
          const act = getActionForHand(pKey, h);
          if (act !== 'fold') {
            combos += r === c ? 6 : r < c ? 4 : 12;
          }
        }
      }
      map[pKey] = Math.round((combos / 1326) * 100);
    });
    return map;
  }, []);

  const inspectedHand = hoveredCell?.hand ?? externalHand ?? 'AKs';
  const inspectedInfo = describeHandTH(
    inspectedHand,
    pos,
    getActionForHand(pos, inspectedHand)
  );

  const handleAnswerDrill = (choice: RangeAction) => {
    if (drillPick !== null) return;
    setDrillPick(choice);
    setPos(drillQ.pos);
    if (choice === drillQ.answer) {
      setDrillStreak((s) => s + 1);
    } else {
      setDrillStreak(0);
    }
  };

  const nextDrill = () => {
    const q = createDrillQuestion();
    setDrillQ(q);
    setDrillPick(null);
    setPos(q.pos);
  };

  return (
    <div
      className={[
        'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-5 shadow-sm space-y-3.5 text-slate-900 dark:text-slate-100 select-none',
        className,
      ].join(' ')}
    >
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Grid className="w-4 h-4 text-indigo-500 shrink-0" />
          <span className="font-extrabold text-sm sm:text-base">
            ตารางไพ่เริ่มต้น Pre-Flop 13x13 ({pos} • เล่นได้ ~{posPlayablePct[pos]}%)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-600 dark:text-amber-300 border border-amber-500/30 text-xs font-extrabold transition"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>{showGuide ? 'ซ่อนวิธีอ่าน' : 'วิธีอ่านตาราง (ไม่ต้องท่อง)'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const nextMode = !drillMode;
              setDrillMode(nextMode);
              if (nextMode) {
                const q = createDrillQuestion(pos);
                setDrillQ(q);
                setDrillPick(null);
              }
            }}
            className={[
              'inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold border transition',
              drillMode
                ? 'bg-purple-600 text-white border-purple-500 shadow'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 hover:border-indigo-500',
            ].join(' ')}
          >
            <Target className="w-3.5 h-3.5" />
            <span>{drillMode ? 'ออกจากโหมดฝึกจำ' : 'ฝึกความจำ (Drill)'}</span>
          </button>
        </div>
      </div>

      {/* QUICK READING GUIDE FOR BEGINNERS */}
      {showGuide && (
        <div className="p-3.5 rounded-2xl border border-amber-500/40 bg-amber-500/10 space-y-2 text-xs leading-relaxed">
          <div className="font-extrabold text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>เทคนิคอ่านตาราง 13x13 ใน 1 นาที (ไม่ต้องท่องจำทีละช่อง!)</span>
          </div>
          <ul className="list-disc pl-5 space-y-1 text-slate-700 dark:text-slate-200">
            <li>
              <strong>ตัวอักษรย่อสำคัญ:</strong> <strong>T</strong> = เลข 10 •{' '}
              <strong>s (Suited - โซนขวาบน)</strong> = ไพ่ดอกเดียวกัน มีลุ้นติดฟลัชจึงเก่งกว่า •{' '}
              <strong>o (Offsuit - โซนซ้ายล่าง)</strong> = ไพ่คนละดอก •{' '}
              <strong>แนวทแยงผ่ากลาง (AA–22)</strong> = ไพ่คู่
            </li>
            <li>
              <strong>จำแค่ “มุมซ้ายบน = ไพ่เทพ”:</strong> ยิ่งช่องอยู่ใกล้มุมซ้ายบนยิ่งแข็งแกร่ง ยิ่งถอยลงไปมุมขวาล่างยิ่งอ่อนแอ
            </li>
            <li>
              <strong>ยิ่งนั่งตำแหน่งท้าย (ใกล้ BTN) วงสีเขียวยิ่งกว้าง:</strong> ลองสลับกดแท็บ{' '}
              <strong>UTG (~15%)</strong> เทียบกับ <strong>BTN (~48%)</strong> จะเห็นวงสีเขียวขยายออกตามความได้เปรียบของตำแหน่งที่นั่งครับ
            </li>
          </ul>
        </div>
      )}

      {/* POSITION SELECTOR WITH HOVER TOOLTIPS */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {POSITIONS.map((pKey: PositionKey) => (
          <HoverTooltip key={pKey} termKey={pKey} className="w-full">
            <button
              type="button"
              onClick={() => {
                setPos(pKey);
                if (drillMode) {
                  setDrillQ(createDrillQuestion(pKey));
                  setDrillPick(null);
                }
              }}
              className={[
                'w-full py-1.5 px-2 rounded-xl border text-xs font-extrabold transition flex items-center justify-center gap-1',
                pos === pKey
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow'
                  : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-indigo-400',
              ].join(' ')}
            >
              <span>{pKey}</span>
              <span className="text-[10px] opacity-80 font-semibold">
                ({posPlayablePct[pKey]}%)
              </span>
            </button>
          </HoverTooltip>
        ))}
      </div>

      {/* COLOR LEGEND BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-[11px]">
        <div className="flex flex-wrap items-center gap-3">
          <HoverTooltip
            title="ช่องสีเขียว — RAISE (เกทับเปิดเกม / 3-Bet)"
            desc="ไพ่แข็งแกร่งคุ้มค่าในตำแหน่งนี้ แนะนำเป็นฝ่ายเกทับบุกเพื่อชิงความได้เปรียบ"
          >
            <span className="inline-flex items-center gap-1.5 font-bold cursor-help">
              <span className="w-3 h-3 rounded bg-emerald-600 inline-block shrink-0" />
              <span>เขียว = เกทับบุก (Raise)</span>
            </span>
          </HoverTooltip>

          <HoverTooltip
            title="ช่องสีเหลือง — CALL / MIX (ตามดูเชิง / ป้องกันบลายด์)"
            desc="ไพ่ก้ำกึ่ง พอจ่ายตามดู Flop ได้ในราคาประหยัด หรือใช้ป้องกันบลายด์ใหญ่ (BB)"
          >
            <span className="inline-flex items-center gap-1.5 font-bold cursor-help">
              <span className="w-3 h-3 rounded bg-amber-500 inline-block shrink-0" />
              <span>เหลือง = ตามดูเชิง (Call / Mix)</span>
            </span>
          </HoverTooltip>

          <HoverTooltip
            title="ช่องสีเทา — FOLD (หมอบทิ้ง)"
            desc="ไพ่เสียเปรียบในตำแหน่งนี้ การฝืนเล่นจะขาดทุนระยะยาว แนะนำหมอบรอไพ่ที่ดีกว่า"
          >
            <span className="inline-flex items-center gap-1.5 font-bold cursor-help">
              <span className="w-3 h-3 rounded bg-slate-700 border border-slate-600 inline-block shrink-0" />
              <span>เทา = หมอบทิ้ง (Fold)</span>
            </span>
          </HoverTooltip>

          {externalHand && (
            <span className="inline-flex items-center gap-1.5 font-extrabold text-sky-400">
              <span className="w-3 h-3 rounded border-2 border-sky-400 inline-block shrink-0" />
              <span>ไพ่ในมือคุณตอนนี้: {externalHand}</span>
            </span>
          )}
        </div>

        <span className="text-[10px] text-slate-400 hidden md:inline">
          💡 ชี้เมาส์บนช่องไพ่ใดก็ได้เพื่อดูคำอธิบายภาษาไทย
        </span>
      </div>

      {/* MEMORY DRILL QUIZ BOX */}
      {drillMode && (
        <div className="p-3.5 rounded-2xl border-2 border-purple-500/40 bg-purple-500/10 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-extrabold text-sm">
              🎯 โจทย์ฝึกจำ: คุณนั่งตำแหน่ง{' '}
              <span className="px-2 py-0.5 rounded bg-indigo-600 text-white">{drillQ.pos}</span>{' '}
              ถือไพ่{' '}
              <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-black">
                {drillQ.hand}
              </span>{' '}
              ควรเล่นอย่างไร?
            </div>
            <span className="font-extrabold text-amber-500">
              ตอบถูกต่อเนื่อง: {drillStreak} ข้อ
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { act: 'raise' as const, label: '🟢 RAISE (เกทับ)', cls: 'bg-emerald-600 hover:bg-emerald-500 text-white' },
                { act: 'call' as const, label: '🟡 CALL / MIX (ตามดูเชิง)', cls: 'bg-amber-500 hover:bg-amber-400 text-slate-950' },
                { act: 'fold' as const, label: '⚪ FOLD (หมอบทิ้ง)', cls: 'bg-slate-700 hover:bg-slate-600 text-white' },
              ]
            ).map((btn) => (
              <button
                key={btn.act}
                type="button"
                disabled={drillPick !== null}
                onClick={() => handleAnswerDrill(btn.act)}
                className={[
                  'py-2 px-3 rounded-xl font-extrabold transition shadow disabled:opacity-60',
                  btn.cls,
                ].join(' ')}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {drillPick !== null && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700">
              <div className="space-y-0.5">
                <div className="font-extrabold flex items-center gap-1.5">
                  {drillPick === drillQ.answer ? (
                    <span className="text-emerald-500 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> ถูกต้องครับ!
                    </span>
                  ) : (
                    <span className="text-rose-500 inline-flex items-center gap-1">
                      <XCircle className="w-4 h-4" /> ยังไม่ตรงครับ!
                    </span>
                  )}
                  <span>
                    {describeHandTH(drillQ.hand, drillQ.pos, drillQ.answer).actionBadgeTH}
                  </span>
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300">
                  {describeHandTH(drillQ.hand, drillQ.pos, drillQ.answer).reasonTH}
                </div>
              </div>

              <button
                type="button"
                onClick={nextDrill}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" /> ข้อถัดไป
              </button>
            </div>
          )}
        </div>
      )}

      {/* LIVE INSPECTOR BAR (ALWAYS VISIBLE FOR SMOOTH READING) */}
      {(!drillMode || drillPick !== null) && (
        <div className="px-3 py-2 rounded-xl border border-indigo-500/25 bg-indigo-500/5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="space-y-0.5">
            <div className="font-extrabold text-indigo-600 dark:text-indigo-300">
              {inspectedInfo.titleTH}{' '}
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                • {inspectedInfo.zoneTH}
              </span>
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300">
              {inspectedInfo.reasonTH}
            </div>
          </div>
          <span className="font-extrabold text-xs shrink-0">{inspectedInfo.actionBadgeTH}</span>
        </div>
      )}

      {/* 13x13 INTERACTIVE MATRIX WITH HOVER POPUPS */}
      <div
        className="grid gap-1 relative"
        style={{ gridTemplateColumns: 'repeat(13, minmax(0, 1fr))' }}
        onMouseLeave={() => setHoveredCell(null)}
      >
        {RANKS.map((_, rowIdx: number) =>
          RANKS.map((__, colIdx: number) => {
            const hand = getCellLabel(rowIdx, colIdx);
            const act = getActionForHand(pos, hand);
            const hideColorsForQuiz = drillMode && drillPick === null;
            const isQuizTarget = drillMode && drillQ.hand === hand;
            const isHeroCurrent = externalHand === hand;
            const isHovered = hoveredCell?.hand === hand;
            const isPair = rowIdx === colIdx;

            let cellColor =
              'bg-slate-200/80 dark:bg-slate-800/90 text-slate-500 dark:text-slate-400 border-slate-300/60 dark:border-slate-700/70';

            if (!hideColorsForQuiz) {
              if (act === 'raise') {
                cellColor = 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400/50';
              } else if (act === 'call') {
                cellColor = 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300/60';
              }
            }

            const cellDetail = describeHandTH(hand, pos, act);

            const horizAlign =
              colIdx <= 2
                ? 'left-0'
                : colIdx >= 10
                ? 'right-0'
                : 'left-1/2 -translate-x-1/2';

            const vertAlign =
              rowIdx <= 2 ? 'top-full mt-1.5' : 'bottom-full mb-1.5';

            return (
              <div key={hand} className="relative">
                <button
                  type="button"
                  onMouseEnter={() => setHoveredCell({ hand, row: rowIdx, col: colIdx })}
                  onClick={() => {
                    setHoveredCell({ hand, row: rowIdx, col: colIdx });
                    if (onSelectHand) onSelectHand(hand);
                  }}
                  className={[
                    'w-full rounded-md border font-extrabold transition flex items-center justify-center',
                    compact
                      ? 'h-6 sm:h-7 text-[9px] sm:text-[10px]'
                      : 'h-8 sm:h-10 text-[10px] sm:text-xs',
                    cellColor,
                    isPair && !hideColorsForQuiz && act === 'fold'
                      ? 'ring-1 ring-inset ring-indigo-400/40'
                      : '',
                    isHeroCurrent ? 'ring-2 ring-sky-400 scale-105 z-10 shadow-lg' : '',
                    isQuizTarget ? 'ring-2 ring-amber-400 scale-105 z-10 animate-pulse' : '',
                  ].join(' ')}
                >
                  {hand}
                </button>

                {tooltipsEnabled && isHovered && !hideColorsForQuiz && (
                  <div
                    className={[
                      'pointer-events-none absolute z-50 w-60 sm:w-64 p-2.5 rounded-xl bg-slate-950/95 text-slate-100 border border-indigo-500/50 shadow-2xl text-left space-y-1',
                      horizAlign,
                      vertAlign,
                    ].join(' ')}
                  >
                    <div className="font-extrabold text-xs text-amber-300">
                      {cellDetail.titleTH}
                    </div>
                    <div className="text-[10px] text-indigo-300 font-semibold">
                      {cellDetail.zoneTH}
                    </div>
                    <div className="text-[11px] font-extrabold pt-0.5">
                      [{pos}] {cellDetail.actionBadgeTH}
                    </div>
                    <div className="text-[11px] text-slate-300 leading-snug">
                      {cellDetail.reasonTH}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default RangeChart13x13;
