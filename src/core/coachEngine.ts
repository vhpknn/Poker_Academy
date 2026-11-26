import {
  ActionType,
  BotPersona,
  CoachAdvice,
  SpotContext,
  TacticalTag,
  TrafficSignal,
} from '../types/poker';
import {
  calculateEquity,
  calculateEV,
  calculatePotOdds,
  calculateSPR,
  estimatePreFlopStrength,
} from './equityCalculator';
import { evaluateHand } from './evaluator';

export function buildSpotHash(ctx: SpotContext): string {
  const heroKey = ctx.heroCards.map((c) => c.code).sort().join('');
  const boardKey = ctx.boardCards.map((c) => c.code).sort().join('');
  const ratioBucket =
    ctx.potSize > 0 ? Math.round((ctx.toCall / ctx.potSize) * 10) : 0;
  return `${ctx.variant}|${ctx.street}|${ctx.position}|${heroKey}|${boardKey}|r:${ratioBucket}|opp:${ctx.activeOpponents}|vp:${ctx.villainPersona ?? 'any'}`;
}

function getCounterStrategyTh(persona?: BotPersona): string {
  switch (persona) {
    case 'CallingStation':
      return 'คู่แข่งเป็นสายตามทุกราคา (Calling Station): ห้ามลักไก่เด็ดขาด เน้น Value Bet หนักๆ เมื่อติดไพ่ใหญ่';
    case 'Rock':
      return 'คู่แข่งเล่นเหนียวแน่นมาก (The Rock): ขโมย Blind ได้บ่อย แต่ถ้าเขาเกทับสวนกลับมาให้ระวังไพ่พรีเมียม';
    case 'Maniac':
      return 'คู่แข่งเกทับดุดันเกินพิกัด (Maniac): ลดเกณฑ์การ Call เพื่อดักกินชิป (Bluff Catch) และปล่อยให้เขายิงใส่เราเมื่อเรามีไพ่แข็ง';
    case 'Shark':
    case 'GTO':
      return 'คู่แข่งอ่านสถิติและคำนวณแม่นยำ: ยึดค่า Pot Odds และตำแหน่งเป็นหลัก หลีกเลี่ยงการเล่นไพ่ขอบล่างนอกตำแหน่ง';
    default:
      return 'สังเกตขนาดเดิมพันเทียบกับกองกลาง (Pot Odds) และใช้ความได้เปรียบของตำแหน่งในการคุมขนาด Pot';
  }
}

export function analyzeSpot(ctx: SpotContext): CoachAdvice {
  const {
    heroCards,
    boardCards,
    street,
    position,
    potSize,
    toCall,
    heroChips,
    bigBlind,
    activeOpponents,
    variant,
    villainPersona,
    isPreFlopAggressor,
  } = ctx;

  const spotHash = buildSpotHash(ctx);

  if (heroCards.length < 2) {
    return {
      signal: 'yellow',
      recommendedAction: 'check',
      tacticalTag: 'Standard Play',
      headlineEn: 'Select Hole Cards',
      headlineTh: 'เลือกไพ่ในมือครบ 2 ใบเพื่อเริ่มวิเคราะห์',
      reasonTh: 'กรุณาเลือกไพ่ในมือของคุณให้ครบ 2 ใบเพื่อคำนวณโอกาสชนะและคำแนะนำเชิงกลยุทธ์',
      counterStrategyTh: getCounterStrategyTh(villainPersona),
      equityPct: 0,
      potOddsPct: 0,
      ev: 0,
      spr: 0,
      spotHash,
    };
  }

  const handEval = evaluateHand([...heroCards, ...boardCards], variant);
  const eqRes =
    boardCards.length === 0
      ? estimatePreFlopStrength(heroCards, activeOpponents, variant)
      : calculateEquity(heroCards, boardCards, activeOpponents, variant, 450);

  const equityPct = eqRes.equityPct;
  const potOddsPct = calculatePotOdds(toCall, potSize);
  const ev = calculateEV(equityPct, potSize, toCall);
  const spr = calculateSPR(heroChips, Math.max(potSize, bigBlind * 1.5));
  const stackBB = heroChips / Math.max(1, bigBlind);

  let signal: TrafficSignal = 'yellow';
  let recommendedAction: ActionType = toCall === 0 ? 'check' : 'call';
  let recommendedSizing: number | undefined;
  let tacticalTag: TacticalTag = 'Standard Play';
  let headlineEn = 'Check / Pot Control';
  let headlineTh = 'เคาะผ่านเพื่อคุมขนาดกองกลาง';
  let reasonTh = '';

  const isLatePos = position === 'BTN' || position === 'CO';

  // Short-stack Push/Fold (< 10 BB Pre-flop)
  if (street === 'preflop' && stackBB <= 10) {
    if (equityPct >= 47 || (isLatePos && equityPct >= 41 && toCall <= bigBlind * 2)) {
      signal = 'green';
      recommendedAction = 'allin';
      recommendedSizing = heroChips;
      tacticalTag = 'Push/Fold';
      headlineEn = 'Short-Stack All-In Push';
      headlineTh = 'เทหน้าตัก (Push All-in) ตามหลัก Short Stack';
      reasonTh = `หน้าตักเหลือเพียง ${stackBB.toFixed(1)} BB และไพ่มี Equity ${equityPct}% สูงพอที่จะชิงความได้เปรียบ Fold Equity ทันที`;
    } else {
      signal = toCall === 0 ? 'yellow' : 'red';
      recommendedAction = toCall === 0 ? 'check' : 'fold';
      tacticalTag = 'Disciplined Fold';
      headlineEn = toCall === 0 ? 'Free Check' : 'Short-Stack Fold';
      headlineTh = toCall === 0 ? 'เคาะดูไพ่ฟรี' : 'หมอบรักษาชิปรอจังหวะที่ดีกว่า';
      reasonTh = `หน้าตักตื้น (${stackBB.toFixed(1)} BB) ไพ่ชุดนี้มี Equity ${equityPct}% ยังเสี่ยงเกินไปที่จะฝากชีวิตไว้ในตานี้`;
    }
  } else if (toCall === 0) {
    // Unopened / Checked to Hero
    if (equityPct >= 62) {
      signal = 'green';
      recommendedAction = 'raise';
      recommendedSizing = Math.max(bigBlind * 2, Math.round(potSize * 0.66));
      tacticalTag = handEval.categoryRank >= 6 && activeOpponents === 1 ? 'Slow Play' : 'Value Bet';
      headlineEn = 'Raise for Value';
      headlineTh = 'เกทับเพื่อรีดมูลค่าชิป (Value Bet)';
      reasonTh = `คุณถือ ${handEval.nameTh} ที่มีโอกาสชนะสูงถึง ${equityPct}% ควรเดิมพันประมาณ 66% ของ Pot เพื่อปั้นกองกลางให้ใหญ่ขึ้น`;
    } else if (street === 'flop' && isPreFlopAggressor && equityPct >= 44 && activeOpponents <= 2) {
      signal = 'green';
      recommendedAction = 'raise';
      recommendedSizing = Math.max(bigBlind, Math.round(potSize * 0.45));
      tacticalTag = 'C-Bet';
      headlineEn = 'Continuation Bet (C-Bet)';
      headlineTh = 'ยิงต่อเนื่อง (C-Bet) กดดันคู่แข่ง';
      reasonTh = `คุณเป็นฝ่ายรุกมาจากรอบ Pre-Flop และมี Equity ${equityPct}% การยิง C-Bet ขนาดเล็ก (~45% Pot) ช่วยบีบให้ไพ่ที่ไม่ติดบอร์ดหมอบออก`;
    } else if (equityPct >= 48 && isLatePos && street === 'preflop') {
      signal = 'green';
      recommendedAction = 'raise';
      recommendedSizing = Math.round(bigBlind * 2.5);
      tacticalTag = 'Standard Play';
      headlineEn = 'Positional Open Raise';
      headlineTh = 'เปิดเกทับด้วยความได้เปรียบของตำแหน่ง';
      reasonTh = `คุณอยู่ในตำแหน่งท้ายโต๊ะ (${position}) พร้อมไพ่ที่มี Equity ${equityPct}% เหมาะสำหรับการเปิด Raise 2.5 BB`;
    } else if (street !== 'river' && equityPct >= 38 && equityPct < 52 && isLatePos && activeOpponents === 1) {
      signal = 'yellow';
      recommendedAction = 'check';
      tacticalTag = 'Pot Control';
      headlineEn = 'Check Back / Pot Control';
      headlineTh = 'เคาะผ่านเพื่อดูใบถัดไปฟรี (Pot Control)';
      reasonTh = `โอกาสชนะอยู่ที่ ${equityPct}% (ระดับปานกลาง) การเคาะ Check ช่วยคุมขนาด Pot ไม่ให้บานปลายเกินความแรงของไพ่`;
    } else {
      signal = 'yellow';
      recommendedAction = 'check';
      tacticalTag = 'Pot Control';
      headlineEn = 'Check for Free Card';
      headlineTh = 'เคาะผ่านดูไพ่ฟรีโดยไม่เสียชิป';
      reasonTh = `ไม่ต้องจ่ายชิปเพิ่มในจังหวะนี้ (Equity ${equityPct}%) ควรเคาะ Check เพื่อลุ้นพัฒนาหน้าไพ่ในรอบถัดไปฟรี`;
    }
  } else {
    // Facing a bet (toCall > 0)
    if (equityPct >= 66 && heroChips > toCall * 2) {
      signal = 'green';
      recommendedAction = 'raise';
      recommendedSizing = Math.min(heroChips, Math.round(toCall * 2.5 + potSize * 0.4));
      tacticalTag = 'Value Bet';
      headlineEn = 'Strong Value Raise';
      headlineTh = 'เกทับสวนเพื่อทำกำไรก้อนโต (Value Raise)';
      reasonTh = `โอกาสชนะของคุณ (${equityPct}%) เหนือกว่าค่า Pot Odds (${potOddsPct}%) อย่างขาดลอย คาดหวังกำไร +${ev} ชิป`;
    } else if (
      street !== 'river' &&
      equityPct >= 42 &&
      equityPct > potOddsPct + 6 &&
      isLatePos &&
      villainPersona !== 'CallingStation'
    ) {
      signal = 'yellow';
      recommendedAction = 'call';
      tacticalTag = 'Semi-Bluff';
      headlineEn = 'Profitable Call / Draw';
      headlineTh = 'ตามเดิมพันอย่างคุ้มค่า (+EV Call)';
      reasonTh = `โอกาสชนะ ${equityPct}% สูงกว่าต้นทุน Pot Odds ที่ต้องจ่าย (${potOddsPct}%) ทำให้การ Call มีค่าคาดหวังเป็นบวก (EV: +${ev})`;
    } else if (equityPct >= potOddsPct) {
      signal = 'yellow';
      recommendedAction = 'call';
      tacticalTag = 'Pot Odds Call';
      headlineEn = 'Mathematical Pot Odds Call';
      headlineTh = 'กด Call ตามหลักคณิตศาสตร์ Pot Odds';
      reasonTh = `คุณต้องการชนะเพียง ${potOddsPct}% เพื่อคุ้มทุน แต่ไพ่ของคุณมี Equity ถึง ${equityPct}% (EV: ${ev >= 0 ? '+' : ''}${ev} ชิป)`;
    } else {
      signal = 'red';
      recommendedAction = 'fold';
      tacticalTag = 'Disciplined Fold';
      headlineEn = 'Negative EV — Fold';
      headlineTh = 'หมอบอย่างมีวินัย (-EV Fold)';
      reasonTh = `ไม่คุ้มค่าทางคณิตศาสตร์: ต้องใช้โอกาสชนะอย่างน้อย ${potOddsPct}% แต่ไพ่คุณมีเพียง ${equityPct}% หากฝืนตามจะขาดทุนเฉลี่ย ${ev} ชิป`;
    }
  }

  return {
    signal,
    recommendedAction,
    recommendedSizing,
    tacticalTag,
    headlineEn,
    headlineTh,
    reasonTh,
    counterStrategyTh: getCounterStrategyTh(villainPersona),
    equityPct,
    potOddsPct,
    ev,
    spr,
    handEval,
    spotHash,
  };
}

export function checkActionQuality(
  chosenAction: ActionType,
  advice: CoachAdvice,
  toCall: number
): {
  quality: 'optimal' | 'acceptable' | 'blunder';
  warningTh?: string;
} {
  // Folding when Check is free is ALWAYS a critical blunder
  if (chosenAction === 'fold' && toCall === 0) {
    return {
      quality: 'blunder',
      warningTh:
        'คุณสามารถเคาะ Check ดูไพ่ใบถัดไปได้ฟรี! การกดหมอบ (Fold) ตอนที่ไม่ต้องจ่ายชิปเพิ่มทำให้เสียโอกาสชนะไปฟรีๆ',
    };
  }

  // Calling or Raising when strongly -EV (Red signal)
  if (
    advice.signal === 'red' &&
    (chosenAction === 'call' || chosenAction === 'raise' || chosenAction === 'allin') &&
    advice.equityPct + 7 < advice.potOddsPct
  ) {
    return {
      quality: 'blunder',
      warningTh: `จังหวะนี้ขาดทุนทางคณิตศาสตร์ชัดเจน (Equity ${advice.equityPct}% น้อยกว่า Pot Odds ${advice.potOddsPct}% มาก, EV ${advice.ev}) การฝืนเล่นต่อจะทำให้ชิปรั่วไหล`,
    };
  }

  // Folding a monster hand (Green signal with huge equity)
  if (advice.signal === 'green' && chosenAction === 'fold' && advice.equityPct >= 60) {
    return {
      quality: 'blunder',
      warningTh: `ไพ่ของคุณแข็งแกร่งมาก (โอกาสชนะ ${advice.equityPct}%) การหมอบทิ้งในตานี้ทำให้เสียกำไรก้อนใหญ่!`,
    };
  }

  const normalizedChosen = chosenAction === 'allin' ? 'raise' : chosenAction;
  const normalizedRec =
    advice.recommendedAction === 'allin' ? 'raise' : advice.recommendedAction;

  if (normalizedChosen === normalizedRec) {
    return { quality: 'optimal' };
  }

  return { quality: 'acceptable' };
}
