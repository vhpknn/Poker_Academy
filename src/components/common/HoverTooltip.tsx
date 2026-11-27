import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useSettingsStore } from '../../store/useSettingsStore';

export interface TooltipEntry {
  title: string;
  desc: string;
}

export const POKER_TOOLTIP_DICT: Record<string, TooltipEntry> = {
  UTG: {
    title: 'UTG (Under the Gun) — ตำแหน่งต้นน้ำ',
    desc: 'ต้องตัดสินใจเป็นคนแรกสุดก่อนเปิดไพ่กองกลาง เสียเปรียบตำแหน่งมากที่สุด จึงควรเล่นเฉพาะไพ่เกรดพรีเมียมเท่านั้น',
  },
  MP: {
    title: 'MP (Middle Position) — ตำแหน่งกลางโต๊ะ',
    desc: 'พูดต่อจาก UTG ยังมีผู้เล่นรอพูดข้างหลังอีกหลายคน ควรคัดไพ่ที่แข็งแกร่งปานกลางขึ้นไป',
  },
  CO: {
    title: 'CO (Cutoff) — รองปุ่มเจ้ามือ',
    desc: 'ตำแหน่งได้เปรียบอันดับ 2 รองจากปุ่ม Dealer สามารถเปิดเกทับขโมยบลายด์และเล่นไพ่ได้กว้างขึ้น',
  },
  BTN: {
    title: 'BTN (Button / Dealer) — ตำแหน่งดีที่สุด!',
    desc: 'ได้พูดเป็นคนสุดท้ายเสมอหลังเปิดไพ่ Flop/Turn/River เห็นท่าทีคู่แข่งครบทุกคนก่อนตัดสินใจ เล่นไพ่ได้กว้างที่สุด',
  },
  SB: {
    title: 'SB (Small Blind) — บลายด์เล็ก',
    desc: 'ถูกบังคับลงชิปครึ่งเท่า (0.5 BB) ก่อนแจกไพ่ แต่หลังเปิด Flop ต้องพูดเป็นคนแรกสุด จึงเสียเปรียบตำแหน่งหลังเปิดไพ่',
  },
  BB: {
    title: 'BB (Big Blind) — บลายด์ใหญ่',
    desc: 'ถูกบังคับลงชิปเต็มจำนวน (1 BB) ก่อนแจกไพ่ ได้พูดคนสุดท้ายในรอบแรก และมีส่วนลดต้นทุนในการกด Call ป้องกันบลายด์',
  },
  POT: {
    title: 'กองกลาง (Pot Size)',
    desc: 'จำนวนชิปรวมทั้งหมดที่ผู้เล่นทุกคนลงเดิมพันสะสมไว้กลางโต๊ะ ผู้ชนะในมือนั้นจะได้ชิปกองนี้ไป',
  },
  CALL_AMT: {
    title: 'ต้องจ่ายตาม (Call Amount)',
    desc: 'จำนวนชิปที่คุณต้องวางเพิ่มเพื่อให้เท่ากับเดิมพันสูงสุดของคู่แข่ง หากเป็น 0 แปลว่ากด CHECK ดูฟรีได้',
  },
  STACK: {
    title: 'หน้าตัก (Effective Stack)',
    desc: 'จำนวนชิปที่เหลืออยู่หน้าตักของคุณ ยิ่งมีชิปเหลือมาก ยิ่งมีพื้นที่เล่นจังหวะลุ้นไพ่ใหญ่หลัง Flop ได้คุ้มขึ้น',
  },
  CASH: {
    title: "Hold'em 52 ใบ (Cash Game)",
    desc: 'กติกามาตรฐานสากลใช้ไพ่ 52 ใบ บลายด์คงที่ ชิปมีมูลค่าตรงตัว หากหน้าตักหมดสามารถเติมชิป (Rebuy) ได้',
  },
  SHORT_DECK: {
    title: 'Short Deck (6+ Hold’em)',
    desc: 'เอาไพ่แต้ม 2, 3, 4, 5 ออกเหลือ 36 ใบ ทำให้ติดไพ่ใหญ่บ่อยและเร้าใจขึ้น! กติกาพิเศษ: "ฟลัช (Flush) ชนะ ฟูลเฮาส์ (Full House)"',
  },
  ROGUELIKE: {
    title: 'ไต่หอคอย Roguelike (The Poker Run)',
    desc: 'โหมดตะลุยด่านปราบบอทตั้งแต่ Lv.1 ถึงบอส GTO Lv.10 เมื่อชนะแต่ละด่านจะได้สุ่มเลือก "การ์ดบัฟพิเศษ" ไปช่วยสู้ด่านถัดไป',
  },
  SCENARIO: {
    title: 'สุ่มโจทย์ด่วน (Dynamic Scenario)',
    desc: 'เสกสถานการณ์คับขันกลางคัน เช่น บอร์ดเปียก หรือโดนเกทับหนัก เพื่อฝึกตัดสินใจแก้เกมทันทีโดยไม่ต้องรอแจกตั้งแต่ต้น',
  },
  OPEN_RAISE: {
    title: 'สีเขียว: Open Raise (แนะนำเกทับเปิด)',
    desc: 'ไพ่ที่แข็งแกร่งคุ้มค่าสำหรับตำแหน่งนี้ หากยังไม่มีใครเกทับมาก่อน แนะนำกด RAISE เปิดเกม',
  },
  MIX_HAND: {
    title: 'สีเหลือง: ไพ่ก้ำกึ่ง (Marginal / Mix)',
    desc: 'เล่นได้เมื่อโต๊ะไม่ดุดันเกินไป หรือใช้สลับจังหวะหลอกคู่แข่ง หากเจอคนเกทับหนักมาก่อนควรหมอบ',
  },
  FOLD_HAND: {
    title: 'สีเทา: Fold (แนะนำหมอบทิ้ง)',
    desc: 'ไพ่ที่โอกาสชนะต่ำหรือแพ้ตัวคุมแต้ม (Kicker) ง่าย การฝืนเล่นจะทำให้เสียชิปสะสมในระยะยาว',
  },
  DRILL_MODE: {
    title: 'โหมดฝึกความจำ (Range Drill)',
    desc: 'ซ่อนสีเฉลยชั่วคราว ให้คุณลองจิ้มเลือกไพ่ที่ควรเล่นในตำแหน่งนั้นด้วยตัวเอง แล้วกดตรวจคะแนนความแม่นยำ',
  },
  Rock: {
    title: 'บอทสาย Rock (โคตรเหนียว)',
    desc: 'หมอบเกือบทุกตา เล่นเฉพาะไพ่ใหญ่จริงๆ ถ้าบอทตัวนี้เกทับหนัก แปลว่าของจริง ระวังชนไพ่ใหญ่!',
  },
  'Calling Station': {
    title: 'บอทสาย Calling Station (สายตามไม่ยอมหมอบ)',
    desc: 'ชอบกด Call ตามดูไพ่ไปเรื่อยๆ ห้ามบลัฟใส่บอทตัวนี้เด็ดขาด! แต่ถ้าเราติดไพ่ใหญ่ ให้แทงเก็บมูลค่าหนักๆ ได้เลย',
  },
  Maniac: {
    title: 'บอทสาย Maniac (สายบ้าพลัง/บลัฟแหลก)',
    desc: 'เกทับดุดันและบลัฟบ่อยมาก วิธีปราบคือรอถือไพ่ดีแล้วปล่อยให้เขายิงชิปเข้ามาหาเราเอง',
  },
  ABC: {
    title: 'บอทสาย ABC (เล่นตามตำรา)',
    desc: 'ไพ่ดีก็แทง ไพ่อ่อนก็หมอบ อ่านทางง่ายตามมาตรฐานพื้นฐาน',
  },
  GTO: {
    title: 'บอทสาย GTO (สมดุลคณิตศาสตร์)',
    desc: 'ผสมจังหวะแทงจริงและบลัฟอย่างสมดุล ต้องใช้ทั้งตำแหน่งและค่า Pot Odds สู้ด้วยอย่างรัดกุม',
  },
  STREET_IDLE: {
    title: 'สถานะ IDLE (เตรียมพร้อมก่อนเริ่มตา)',
    desc: 'โต๊ะพร้อมแล้ว กดปุ่มสีเขียว "แจกไพ่เริ่มเกม" ด้านล่างเพื่อวางบลายด์และแจกไพ่คนละ 2 ใบ',
  },
  STREET_PREFLOP: {
    title: 'รอบ PREFLOP (รอบที่ 1: ก่อนเปิดไพ่กองกลาง)',
    desc: 'ทุกคนดูไพ่ในมือตัวเอง 2 ใบแล้วตัดสินใจว่าจะ หมอบ (Fold), จ่ายตาม (Call) หรือเกทับ (Raise) ก่อนเปิดไพ่กลางโต๊ะ',
  },
  STREET_FLOP: {
    title: 'รอบ FLOP (รอบที่ 2: เปิดไพ่กองกลาง 3 ใบแรก)',
    desc: 'หงายไพ่กองกลาง 3 ใบแรก นำมาผสมกับไพ่ในมือเรา 2 ใบเพื่อประเมินความแข็งแกร่งและโอกาสลุ้นไพ่ใหญ่',
  },
  STREET_TURN: {
    title: 'รอบ TURN (รอบที่ 3: เปิดไพ่กองกลางใบที่ 4)',
    desc: 'หงายไพ่ใบที่ 4 เหลือโอกาสลุ้นไพ่ใบสุดท้ายอีกเพียงใบเดียว ขนาดเดิมพันมักเริ่มสูงขึ้นในรอบนี้',
  },
  STREET_RIVER: {
    title: 'รอบ RIVER (รอบที่ 4: เปิดไพ่ใบที่ 5 สุดท้าย)',
    desc: 'ไพ่กองกลางเปิดครบทั้ง 5 ใบแล้ว ไม่มีการจั่วเพิ่มอีก เป็นการเดิมพันรอบสุดท้ายก่อนหงายไพ่ตัดสิน',
  },
  STREET_SHOWDOWN: {
    title: 'SHOWDOWN (จบมือ / เปิดไพ่ตัดสินผู้ชนะ)',
    desc: 'สิ้นสุดการเดิมพัน ผู้เล่นที่ยังไม่หมอบจะหงายไพ่เทียบชุดไพ่ 5 ใบที่ดีที่สุด ใครแต้มสูงสุดชนะกองกลาง (หรือชนะทันทีหากคู่แข่งหมอบหมด)',
  },
  SLOT_FLOP: {
    title: 'ช่องไพ่ FLOP (ไพ่กองกลางใบที่ 1–3)',
    desc: 'เมื่อจบรอบเดิมพันแรก ระบบจะเปิดไพ่กองกลาง 3 ใบแรกพร้อมกันตรงช่องนี้ ซึ่งทุกคนบนโต๊ะใช้ร่วมกันได้',
  },
  SLOT_TURN: {
    title: 'ช่องไพ่ TURN (ไพ่กองกลางใบที่ 4)',
    desc: 'ไพ่กองกลางใบที่ 4 ที่จะเปิดขึ้นหลังจากผู้เล่นตัดสินใจในรอบ Flop เสร็จสิ้น',
  },
  SLOT_RIVER: {
    title: 'ช่องไพ่ RIVER (ไพ่กองกลางใบที่ 5 สุดท้าย)',
    desc: 'ไพ่ใบตัดสินใบสุดท้ายบนโต๊ะ เมื่อเปิดใบนี้แล้วจะได้ชุดไพ่ครบ 7 ใบ (มือเรา 2 + กองกลาง 5) เพื่อคัดเอา 5 ใบที่ดีที่สุด',
  },
  SIDE_POT: {
    title: 'กองชิปรอง (Side Pot)',
    desc: 'เกิดขึ้นเมื่อมีผู้เล่นเทหมดหน้าตัก (All-In) ด้วยชิปไม่เท่ากัน ส่วนเกินจะแยกเป็นกองรองให้เฉพาะคนที่ยังมีชิปเหลือชิงกัน',
  },
  DEALER_BTN: {
    title: 'ปุ่ม D (Dealer Button — ปุ่มเจ้ามือ)',
    desc: 'เข็มทิศของโต๊ะ! จะเลื่อนตามเข็มนาฬิกาทุกตา คนที่ได้ปุ่ม D ได้เปรียบที่สุดเพราะได้พูดเป็นคนสุดท้ายหลังเปิดไพ่กองกลาง',
  },
  HUD_VPIP: {
    title: 'สถิติ V (VPIP — อัตราการเข้าเล่นไพ่)',
    desc: 'ยิ่งตัวเลขสูง แปลว่าบอทตัวนี้ชอบเล่นไพ่จุกจิกหลายมือ (หลวม) • ยิ่งตัวเลขต่ำ แปลว่าคัดเฉพาะไพ่ดีจริงๆ (เหนียว)',
  },
  HUD_PFR: {
    title: 'สถิติ P (PFR — อัตราการเกทับก่อนเปิด Flop)',
    desc: 'บอกว่าบอทตัวนี้ดุดันแค่ไหน หากตัวเลขสูงแปลว่าชอบบุกเกทับกดดันตั้งแต่รอบแรก',
  },
  PRESET_MIN: {
    title: 'ปุ่ม Min (เกทับขั้นต่ำสุดตามกติกา)',
    desc: 'ตั้งค่าชิปเกทับในจำนวนน้อยที่สุดที่กติกาอนุญาต เหมาะใช้แย็บดูเชิงราคาประหยัด',
  },
  PRESET_HALF: {
    title: 'ปุ่ม 1/2 (แทงครึ่งหนึ่งของกองกลาง — 50% Pot)',
    desc: 'ขนาดเดิมพันยอดนิยมมาตรฐาน ใช้ได้ทั้งแทงเก็บแต้มและแทงกดดันโดยไม่เสี่ยงชิปตัวเองมากเกินไป',
  },
  PRESET_THREE_QUARTER: {
    title: 'ปุ่ม 3/4 (แทง 75% ของกองกลาง)',
    desc: 'ขนาดเดิมพันหนักแน่น ใช้เมื่อถือไพ่ดีแต่บอร์ดมีโอกาสติดฟลัช/สเตรท เพื่อบีบให้คู่แข่งจ่ายแพงหากคิดจะลุ้นไพ่',
  },
  PRESET_POT: {
    title: 'ปุ่ม Pot (แทงเต็มขนาดกองกลาง 100%)',
    desc: 'เดิมพันก้อนใหญ่เท่ากองกลางปัจจุบัน ใช้ดึงมูลค่าสูงสุดเมื่อถือไพ่ใหญ่ หรือกดดันหนักสุดขีด',
  },
  PRESET_MAX: {
    title: 'ปุ่ม Max (ตั้งสไลเดอร์ไปที่ All-In)',
    desc: 'เลื่อนแถบจำนวนเกทับไปที่ชิปทั้งหมดหน้าตักของคุณ (ยังไม่ส่งคำสั่งจนกว่าจะกดปุ่มยืนยันด้านล่าง)',
  },
  ACT_FOLD: {
    title: 'FOLD [คีย์ลัด F] — หมอบทิ้งไพ่',
    desc: 'ยอมสละไพ่ในตานี้เพื่อรักษาชิปที่เหลือไว้รอสู้ในตาที่ได้เปรียบกว่า ไม่ต้องเสียชิปเพิ่มอีก',
  },
  ACT_CHECK_CALL: {
    title: 'CHECK / CALL [คีย์ลัด C] — เช็กฟรี หรือ จ่ายตาม',
    desc: 'CHECK = ขอผ่านดูไพ่ใบถัดไปฟรี (เมื่อยังไม่มีใครแทง) • CALL = วางชิปเพิ่มให้เท่ากับคนที่แทงมาก่อนเพื่อสู้ต่อ',
  },
  ACT_RAISE: {
    title: 'RAISE [คีย์ลัด R] — เกทับเพิ่มเดิมพัน',
    desc: 'วางชิปมากกว่าคู่แข่งเพื่อสะสมเงินรางวัลเข้ากองกลางเมื่อไพ่เราได้เปรียบ หรือกดดันให้คู่แข่งยอมหมอบ',
  },
  ACT_ALLIN: {
    title: 'ALL-IN — เทหมดหน้าตัก!',
    desc: 'ดันชิปทั้งหมดที่คุณมีลงกลางโต๊ะ การันตีได้เปิดดูไพ่ครบจนจบ 5 ใบโดยไม่ถูกบีบให้หมอบกลางคัน',
  },
  SIGNAL_GREEN: {
    title: 'สัญญาณไฟเขียว — หน้าไพ่ได้เปรียบสูง (+EV)',
    desc: 'ไพ่ของคุณแข็งแกร่งหรือคุ้มค่ามากในตำแหน่งนี้ แนะนำเป็นฝ่ายบุก (RAISE / BET) เพื่อทำกำไรสูงสุด',
  },
  SIGNAL_YELLOW: {
    title: 'สัญญาณไฟเหลือง — เล่นประคองตามจังหวะ',
    desc: 'ไพ่พอสู้ได้ในราคาประหยัด หรือเช็กดูฟรีได้ แนะนำกด CHECK หรือ CALL โดยยังไม่ควรเกทับเกินตัว',
  },
  SIGNAL_RED: {
    title: 'สัญญาณไฟแดง — เสียเปรียบ / ไม่คุ้มต้นทุน (-EV)',
    desc: 'โอกาสชนะต่ำกว่าราคาที่ต้องจ่ายตาม การฝืนสู้ต่อจะขาดทุนในระยะยาว แนะนำกด FOLD หมอบรักษาชิป',
  },
  ASK_AI_BTN: {
    title: 'Ask AI — ให้โปรโค้ช AI อธิบายตานี้เชิงลึก',
    desc: 'ส่งหน้าไพ่ ตำแหน่ง และขนาดกองกลางปัจจุบันให้ AI วิเคราะห์เหตุผลเป็นภาษาไทยแบบละเอียด',
  },
  WIN_EQUITY: {
    title: 'Win Equity (% โอกาสชนะ)',
    desc: 'เปอร์เซ็นต์ที่คุณจะชนะในตานี้จากการจำลองแจกไพ่ที่เหลือหลายร้อยรูปแบบ เทียบกับจำนวนคู่แข่งที่ยังอยู่ในมือ',
  },
  POT_ODDS_METRIC: {
    title: 'Pot Odds (% ต้นทุนความคุ้มค่า)',
    desc: 'เกณฑ์ขั้นต่ำที่ต้องชนะจึงจะคุ้มทุน คำนวณจาก ชิปที่ต้องจ่ายตาม ÷ กองกลางรวม (กฎเหล็ก: ถ้า Win Equity สูงกว่า Pot Odds = กดตามคุ้ม!)',
  },
  EV_METRIC: {
    title: 'Expected Value (EV — กำไร/ขาดทุนคาดหวัง)',
    desc: 'ค่าเฉลี่ยผลลัพธ์ระยะยาวเป็นหน่วย BB • ถ้าเป็นบวก (+EV) แปลว่าเล่นแบบนี้ได้กำไร • ถ้าติดลบ (-EV) แปลว่าเสียเปรียบ',
  },
  SPR_METRIC: {
    title: 'SPR (Stack-to-Pot Ratio — อัตราส่วนหน้าตักต่อพ็อต)',
    desc: 'หน้าตักคงเหลือ ÷ กองกลาง • SPR ต่ำ (< 4) เล่นง่าย ดัน All-In ด้วยคู่ใหญ่ได้สบาย • SPR สูง (> 10) ต้องระวังคู่แข่งถือไพ่ใหญ่กว่าซ่อนอยู่',
  },
  VARIANT_SELECT: {
    title: 'เลือกรูปแบบกติกาเกม',
    desc: 'Cash Game = ชิปคงที่เติมใหม่ได้ • Tournament = แข่งคัดออกบลายด์แพงขึ้นเรื่อยๆ • Short Deck (6+) = ไพ่ 36 ใบ ติดไพ่ใหญ่ไวและฟลัชชนะฟูลเฮาส์',
  },
  BOT_LV_SELECT: {
    title: 'เลือกระดับความเก่งของบอท (Lv.1–10)',
    desc: 'Lv.1–2 มือใหม่เดาง่าย • Lv.3–6 เล่นตามตำแหน่ง • Lv.7–10 ระดับโปรและบอส GTO ที่รู้จักบลัฟและดักทาง',
  },
  SEAT_COUNT_SELECT: {
    title: 'เลือกจำนวนผู้เล่นบนโต๊ะ',
    desc: 'Heads-Up (2 คน) ดวลตัวต่อตัวต้องเล่นไพ่กว้าง • 4-Max (4 คน) กระชับดูง่ายเหมาะฝึกซ้อม • 6-Max (6 คน) โต๊ะมาตรฐานสากล',
  },
  CHEAT_SHEET_BTN: {
    title: 'โพยลำดับไพ่ (Hand Rankings Cheat Sheet)',
    desc: 'เปิดตารางเทียบความใหญ่ของไพ่ทั้ง 10 อันดับตั้งแต่ Royal Flush ลงมาถึง High Card พร้อมตัวอย่างไพ่จริง',
  },
  REPLAYER_BTN: {
    title: 'ย้อนหลัง (Hand Replayer)',
    desc: 'ย้อนดูประวัติตาที่ผ่านมาทีละรอบ (Pre-Flop -> Flop -> Turn -> River) เพื่อทบทวนว่าได้หรือเสียชิปตรงจุดไหน',
  },
  LEAK_AI_BTN: {
    title: 'AI วิเคราะห์จุดรั่ว (Session Leak Reviewer)',
    desc: 'ให้ AI สแกนสถิติการเล่นสะสมของคุณเพื่อตัดเกรดและชี้จุดอ่อนที่ควรปรับปรุงพร้อมแนะนำบทเรียน',
  },
};

export interface HoverTooltipProps {
  termKey?: string;
  title?: string;
  desc?: string;
  children: React.ReactNode;
  className?: string;
}

export const HoverTooltip: React.FC<HoverTooltipProps> = ({
  termKey,
  title,
  desc,
  children,
  className = 'inline-flex',
}) => {
  const settings = useSettingsStore() as unknown as Record<string, unknown>;
  const toggles = (settings.toggles as Record<string, boolean> | undefined) ?? {};
  const enabled = toggles.hoverTooltips !== false;

  const [coords, setCoords] = useState<{ x: number; y: number; placeBelow: boolean } | null>(null);

  const entry = termKey ? POKER_TOOLTIP_DICT[termKey] : undefined;
  const finalTitle = title ?? entry?.title;
  const finalDesc = desc ?? entry?.desc;

  if (!enabled || (!finalTitle && !finalDesc)) {
    return <span className={className}>{children}</span>;
  }

  const handleEnter = (e: React.MouseEvent<HTMLSpanElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const halfWidth = 135;
    const centerX = rect.left + rect.width / 2;
    const clampedX = Math.max(
      halfWidth + 8,
      Math.min(window.innerWidth - halfWidth - 8, centerX)
    );
    const placeBelow = rect.top < 115;
    setCoords({
      x: clampedX,
      y: placeBelow ? rect.bottom + 8 : rect.top - 8,
      placeBelow,
    });
  };

  return (
    <span
      className={className}
      onMouseEnter={handleEnter}
      onMouseLeave={() => setCoords(null)}
    >
      {children}
      {coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{
              left: `${coords.x}px`,
              top: `${coords.y}px`,
              transform: coords.placeBelow
                ? 'translate(-50%, 0)'
                : 'translate(-50%, -100%)',
            }}
            className="pointer-events-none fixed z-[9999] w-[265px] rounded-xl bg-slate-950/95 border border-indigo-400/50 p-2.5 text-left shadow-2xl backdrop-blur-md"
          >
            {finalTitle && (
              <div className="text-[11px] font-extrabold text-amber-300 mb-0.5 leading-snug">
                💡 {finalTitle}
              </div>
            )}
            {finalDesc && (
              <div className="text-[11px] font-normal text-slate-200 leading-relaxed">
                {finalDesc}
              </div>
            )}
          </div>,
          document.body
        )}
    </span>
  );
};

export default HoverTooltip;
