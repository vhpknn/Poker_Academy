import React, { useState, useMemo } from 'react';
import { Crosshair, Users } from 'lucide-react';
import type { GameVariant } from '../types/poker';
import { computeLiveSpotMath } from '../core/liveSpotMath';
import { CardView } from '../components/common/CardView';
import { HoverTooltip } from '../components/common/HoverTooltip';
import { QuickCardPicker } from '../components/controls/QuickCardPicker';
import { CoachBanner } from '../components/coach/CoachBanner';
import { EquityMeter } from '../components/coach/EquityMeter';

export const AnalyzerPage: React.FC = () => {
  const [targetSlot, setTargetSlot] = useState<'hero' | 'board'>('hero');
  const [heroCodes, setHeroCodes] = useState<string[]>(['As', 'Ks']);
  const [boardCodes, setBoardCodes] = useState<string[]>(['Qs', 'Jd', '4s']);
  const [opponents, setOpponents] = useState<number>(1);
  const [position, setPosition] = useState<string>('BTN');
  const [potBB, setPotBB] = useState<number>(12);
  const [callBB, setCallBB] = useState<number>(4);
  const [stackBB, setStackBB] = useState<number>(100);
  const [variant, setVariant] = useState<GameVariant>('cash');

  const allUsed = useMemo(() => [...heroCodes, ...boardCodes], [heroCodes, boardCodes]);

  const handleSelectCard = (code: string) => {
    if (targetSlot === 'hero') {
      if (heroCodes.length < 2) {
        const next = [...heroCodes, code];
        setHeroCodes(next);
        if (next.length === 2) setTargetSlot('board');
      }
    } else if (boardCodes.length < 5) {
      setBoardCodes([...boardCodes, code]);
    }
  };

  const handleRemoveCard = (code: string) => {
    if (heroCodes.includes(code)) {
      setHeroCodes(heroCodes.filter((c: string) => c !== code));
      setTargetSlot('hero');
    } else if (boardCodes.includes(code)) {
      setBoardCodes(boardCodes.filter((c: string) => c !== code));
    }
  };

  const handleClearAll = () => {
    setHeroCodes([]);
    setBoardCodes([]);
    setTargetSlot('hero');
  };

  const analysis = useMemo(() => {
    const street =
      boardCodes.length === 0
        ? 'preflop'
        : boardCodes.length < 3
        ? `รอครบ Flop (${boardCodes.length}/3)`
        : boardCodes.length === 3
        ? 'flop'
        : boardCodes.length === 4
        ? 'turn'
        : 'river';

    const spot = computeLiveSpotMath({
      heroCards: heroCodes,
      boardCards: boardCodes,
      activeOpponents: opponents,
      position,
      pot: potBB,
      callAmount: callBB,
      heroStack: stackBB,
      bigBlind: 1,
      variant,
      iterations: 480,
    });

    if (heroCodes.length === 2 && (boardCodes.length === 1 || boardCodes.length === 2)) {
      return {
        ...spot,
        street,
        signal: 'yellow' as const,
        recommendedAction: 'เลือกเพิ่มให้ครบ 3 ใบ',
        headlineTH: `ไพ่กองกลางรอบ Flop ต้องเปิดขั้นต่ำ 3 ใบ (เลือกแล้ว ${boardCodes.length}/3 ใบ)`,
        reasonTH: `กรุณาจิ้มไพ่กองกลางเพิ่มอีก ${3 - boardCodes.length} ใบ เพื่อให้ครบเงื่อนไขรอบ Flop ตามกติกาโป๊กเกอร์ครับ`,
      };
    }

    return {
      ...spot,
      street,
    };
  }, [heroCodes, boardCodes, opponents, position, potBB, callBB, stackBB, variant]);

  return (
    <div className="max-w-6xl mx-auto p-3 sm:p-5 space-y-4 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg sm:text-xl font-black flex items-center gap-2">
            <Crosshair className="w-5 h-5 text-indigo-500" />
            Spot & Hand Analyzer (วิเคราะห์หน้าไพ่ใน 3 วินาที)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            จิ้มเลือกไพ่และบริบทเกมโดยไม่ต้องพิมพ์ เพื่อคำนวณ % Win Equity, Pot Odds และคำแนะนำแก้เกมทันที
          </p>
        </div>

        <div className="flex gap-1.5">
          {(['cash', 'short_deck'] as GameVariant[]).map((v) => (
            <HoverTooltip key={v} termKey={v === 'cash' ? 'CASH' : 'SHORT_DECK'}>
              <button
                type="button"
                onClick={() => {
                  setVariant(v);
                  if (v === 'short_deck') {
                    setHeroCodes((prev: string[]) => prev.filter((c) => !['2', '3', '4', '5'].includes(c[0])));
                    setBoardCodes((prev: string[]) => prev.filter((c) => !['2', '3', '4', '5'].includes(c[0])));
                  }
                }}
                className={[
                  'px-3 py-1.5 rounded-xl text-xs font-extrabold border transition',
                  variant === v
                    ? 'bg-indigo-600 text-white border-indigo-500'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700',
                ].join(' ')}
              >
                {v === 'cash' ? "Hold'em 52 ใบ" : 'Short Deck (6+)'}
              </button>
            </HoverTooltip>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              onClick={() => setTargetSlot('hero')}
              className={[
                'p-3.5 rounded-2xl border-2 cursor-pointer transition',
                targetSlot === 'hero'
                  ? 'border-indigo-500 bg-indigo-500/10'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900',
              ].join(' ')}
            >
              <div className="text-xs font-extrabold mb-2 flex justify-between">
                <span>1. ไพ่ในมือคุณ (Hero — {heroCodes.length}/2)</span>
                <span className="text-indigo-500">แตะไพ่เพื่อลบ</span>
              </div>
              <div className="flex gap-2 min-h-[80px] items-center">
                {[0, 1].map((idx: number) => {
                  const code = heroCodes[idx];
                  return code ? (
                    <CardView key={code} card={code} onClick={() => handleRemoveCard(code)} />
                  ) : (
                    <div
                      key={idx}
                      className="w-14 h-20 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-xs text-slate-400 font-bold"
                    >
                      ใบที่ {idx + 1}
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              onClick={() => setTargetSlot('board')}
              className={[
                'p-3.5 rounded-2xl border-2 cursor-pointer transition',
                targetSlot === 'board'
                  ? 'border-indigo-500 bg-indigo-500/10'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900',
              ].join(' ')}
            >
              <div className="text-xs font-extrabold mb-2 flex justify-between">
                <span>2. ไพ่กองกลาง (Board — {boardCodes.length}/5)</span>
                <span className="text-emerald-500 uppercase">{analysis.street}</span>
              </div>
              <div className="flex flex-wrap gap-1.5 min-h-[80px] items-center">
                {[0, 1, 2, 3, 4].map((idx: number) => {
                  const code = boardCodes[idx];
                  return code ? (
                    <CardView key={code} card={code} size="sm" onClick={() => handleRemoveCard(code)} />
                  ) : (
                    <div
                      key={idx}
                      className="w-10 h-14 rounded-md border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-[10px] text-slate-400 font-bold"
                    >
                      {idx < 3 ? 'F' : idx === 3 ? 'T' : 'R'}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <QuickCardPicker
            selectedCodes={targetSlot === 'hero' ? heroCodes : boardCodes}
            usedCodes={allUsed}
            maxSelect={targetSlot === 'hero' ? 2 : 5}
            variant={variant}
            onSelectCard={handleSelectCard}
            onRemoveCard={handleRemoveCard}
            onClearAll={handleClearAll}
          />

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-extrabold flex items-center gap-1">
                <Users className="w-4 h-4 text-indigo-500" /> จำนวนคู่แข่งในมือ:
              </span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n: number) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setOpponents(n)}
                    className={[
                      'w-8 h-8 rounded-lg font-extrabold border',
                      opponents === n
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700',
                    ].join(' ')}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-extrabold">ตำแหน่งของคุณ (ชี้เมาส์เพื่อดูคำอธิบาย):</span>
              <div className="flex gap-1">
                {['UTG', 'MP', 'CO', 'BTN', 'SB', 'BB'].map((p: string) => (
                  <HoverTooltip key={p} termKey={p}>
                    <button
                      type="button"
                      onClick={() => setPosition(p)}
                      className={[
                        'px-2.5 py-1 rounded-lg font-bold border',
                        position === p
                          ? 'bg-indigo-600 text-white border-indigo-500'
                          : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700',
                      ].join(' ')}
                    >
                      {p}
                    </button>
                  </HoverTooltip>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <label className="space-y-1">
                <div className="font-bold flex justify-between">
                  <HoverTooltip termKey="POT">
                    <span className="underline decoration-dotted cursor-help">กองกลาง (Pot):</span>
                  </HoverTooltip>
                  <span className="text-amber-500">{potBB} BB</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={100}
                  value={potBB}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPotBB(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </label>

              <label className="space-y-1">
                <div className="font-bold flex justify-between">
                  <HoverTooltip termKey="CALL_AMT">
                    <span className="underline decoration-dotted cursor-help">ต้องจ่ายตาม (Call):</span>
                  </HoverTooltip>
                  <span className="text-rose-500">{callBB} BB</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={60}
                  value={callBB}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCallBB(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </label>

              <label className="space-y-1">
                <div className="font-bold flex justify-between">
                  <HoverTooltip termKey="STACK">
                    <span className="underline decoration-dotted cursor-help">หน้าตัก (Stack):</span>
                  </HoverTooltip>
                  <span className="text-emerald-500">{stackBB} BB</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={200}
                  value={stackBB}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setStackBB(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </label>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <CoachBanner
            signal={analysis.signal}
            recommendedAction={analysis.recommendedAction}
            headlineTH={analysis.headlineTH}
            reasonTH={analysis.reasonTH}
            strategyTag={analysis.strategyTag}
            spotContext={{
              heroCards: heroCodes,
              boardCards: boardCodes,
              street: analysis.street,
              position,
              equityPct: analysis.equityPct,
              potOddsPct: analysis.potOddsPct,
              evBB: analysis.evBB,
              variant,
            }}
          />

          <EquityMeter
            equityPct={analysis.equityPct}
            tiePct={analysis.tiePct}
            potOddsPct={analysis.potOddsPct}
            evBB={analysis.evBB}
            spr={analysis.spr}
          />
        </div>
      </div>
    </div>
  );
};

export default AnalyzerPage;
