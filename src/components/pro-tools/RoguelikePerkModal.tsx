import React from 'react';
import { Sparkles, Eye, Shield, Coins, Zap, X } from 'lucide-react';

export interface PerkChoiceItem {
  id: string;
  name?: string;
  titleTH?: string;
  titleEN?: string;
  descTH?: string;
  descriptionTH?: string;
  rarity?: string;
}

export interface RoguelikePerkModalProps {
  isOpen: boolean;
  stageNumber?: number;
  choices: PerkChoiceItem[];
  onSelectPerk: (perkId: string) => void;
  onClose?: () => void;
}

function getPerkIcon(id: string) {
  const lower = id.toLowerCase();
  if (lower.includes('peek') || lower.includes('eye') || lower.includes('xray')) {
    return <Eye className="w-5 h-5 text-purple-400" />;
  }
  if (lower.includes('shield') || lower.includes('insur') || lower.includes('rebate')) {
    return <Shield className="w-5 h-5 text-emerald-400" />;
  }
  if (lower.includes('chip') || lower.includes('bounty') || lower.includes('stack')) {
    return <Coins className="w-5 h-5 text-amber-400" />;
  }
  return <Zap className="w-5 h-5 text-indigo-400" />;
}

export const RoguelikePerkModal: React.FC<RoguelikePerkModalProps> = ({
  isOpen,
  stageNumber = 1,
  choices,
  onSelectPerk,
  onClose,
}) => {
  if (!isOpen || choices.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 select-none">
      <div className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-amber-500/40 shadow-2xl text-slate-100 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-gradient-to-r from-indigo-950 via-slate-900 to-amber-950/40">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-extrabold text-sm sm:text-base text-amber-300">
                เคลียร์ด่านสำเร็จ! เลือกการ์ดบัฟ (The Poker Run — ด่านถัดไป Lv.{stageNumber})
              </h2>
              <p className="text-[11px] text-slate-400">
                เลือกบัฟพิเศษ 1 ใบเพื่อใช้ต่อกรกับบอสในระดับถัดไป
              </p>
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {choices.map((perk: PerkChoiceItem) => {
            const title = perk.titleTH ?? perk.name ?? perk.titleEN ?? perk.id;
            const desc =
              perk.descTH ??
              perk.descriptionTH ??
              'มอบความได้เปรียบพิเศษตลอดการไต่หอคอยรอบนี้';
            const rarity = (perk.rarity ?? 'RARE').toUpperCase();

            return (
              <button
                key={perk.id}
                type="button"
                onClick={() => onSelectPerk(perk.id)}
                className="group text-left p-4 rounded-xl border border-slate-700 hover:border-amber-400 bg-slate-800/70 hover:bg-slate-800 transition-all flex flex-col justify-between gap-3 shadow-lg hover:-translate-y-1"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="p-2 rounded-lg bg-slate-900 border border-slate-700">
                      {getPerkIcon(perk.id)}
                    </div>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      {rarity}
                    </span>
                  </div>

                  <div className="font-extrabold text-sm text-white group-hover:text-amber-300 transition">
                    {title}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{desc}</p>
                </div>

                <div className="w-full py-1.5 rounded-lg bg-indigo-600 group-hover:bg-amber-500 group-hover:text-slate-950 text-white text-center text-xs font-extrabold transition">
                  เลือกการ์ดใบนี้
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default RoguelikePerkModal;
