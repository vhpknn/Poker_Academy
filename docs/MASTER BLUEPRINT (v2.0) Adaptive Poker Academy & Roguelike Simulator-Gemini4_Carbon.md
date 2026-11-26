# 📘 MASTER BLUEPRINT (v2.0): Adaptive Poker Academy & Roguelike Simulator
*(Hybrid AI & Production-Ready Edition)*

เอกสารพิมพ์เขียวฉบับสมบูรณ์สำหรับการพัฒนาเว็บแอปพลิเคชันฝึกสอนและจำลองสถานการณ์โป๊กเกอร์ครบวงจร (Texas Hold'em & Variants) ออกแบบให้รองรับตั้งแต่ผู้เริ่มต้นจนถึงระดับมืออาชีพ ทำงานแบบ Local-First ได้รวดเร็วแม่นยำ 100% พร้อมเลเยอร์เสริมอัจฉริยะผ่าน OpenRouter API แบบไม่หน่วงจังหวะการเล่น

---

## 1. วิสัยทัศน์และแกนหลักของระบบ (Core Philosophy)

* **Progressive Disclosure:** ปรับระดับความซับซ้อนของข้อมูลได้ตามทักษะผู้เล่น ตั้งแต่โหมดจับมือสอน (Simple View) ไปจนถึงข้อมูลเชิงลึกระดับมืออาชีพ (Pro HUD)
* **Modular Feature Toggles:** แยก "ความฉลาดของบอท" ออกจาก "ตัวช่วยบนหน้าจอ" และ "ระบบ AI เสริม" ผู้เล่นเปิด-ปิดแต่ละฟีเจอร์ได้อย่างอิสระทุกเวลา
* **Local-First & Zero-Latency Core (PWA):** คำนวณคณิตศาสตร์ กติกาเกม และเสียงสังเคราะห์ทั้งหมดบนฝั่ง Client (Browser) เพื่อความเร็วระดับเสี้ยววินาที เล่นแบบออฟไลน์ได้ 100% และติดตั้งลงอุปกรณ์ได้เหมือนแอปพลิเคชัน
* **Optional Hybrid AI Layer (Math-Grounded LLM):** ผสาน OpenRouter API เป็นส่วนเสริมแบบเลือกเปิดได้ (BYOK) โดยให้สมองกลคณิตศาสตร์ในเครื่องคำนวณตัวเลขที่แม่นยำก่อนเสมอ แล้วส่งต่อให้ AI ช่วยอธิบายเชิงกลยุทธ์ วิเคราะห์จุดอ่อน สร้างบทสนทนาบอส และออกโจทย์ฝึกซ้อม
* **Dual-Language Terminology:** แสดงคำศัพท์สากลภาษาอังกฤษควบคู่กับคำอธิบายภาษาไทยที่เข้าใจง่ายในทุกจุด

---

## 2. โครงสร้างโหมดการทำงานหลัก (Core Application Modes)

### โหมดที่ 1: Academy & Interactive Drills (สถาบันฝึกฝนพื้นฐาน)
* **Bite-Sized Lessons:** บทเรียนสั้นกระชับ จบใน 3–5 นาที แบ่งเป็น 4 หมวดหลัก:
  1. ลำดับความใหญ่ของไพ่ (Hand Rankings)
  2. ตำแหน่งบนโต๊ะและรอบการเดินเกม (Positions & Betting Streets)
  3. การตัดสินใจพื้นฐาน (Fold / Check / Call / Raise & Bet Sizing)
  4. คณิตศาสตร์และจิตวิทยาโป๊กเกอร์ (Pot Odds, Equity, EV & Bluffing)
* **Who Wins? Mini-Game:** เกมทายผู้ชนะภายใน 10 วินาทีจากไพ่กองกลางและไพ่ในมือ พร้อมเฉลยเหตุผลและไฮไลต์ชุดไพ่ที่ชนะทันที
* **Pre-Flop Range Trainer:** ตาราง $13 \times 13$ ช่อง แสดงไพ่เริ่มต้นที่ควรเล่นในแต่ละตำแหน่ง (UTG, MP, CO, BTN, SB, BB) พร้อมโหมดทดสอบความจำ
* **AI Dynamic Quiz Generator (ใหม่):** ระบบสั่งให้ AI ออกแบบโจทย์สถานการณ์สมมติตามหัวข้อที่ผู้เล่นยังไม่แม่นยำ แล้วตรวจยืนยันความถูกต้องของเฉลยซ้ำด้วยสมองกลคณิตศาสตร์ในเครื่อง 100%

### โหมดที่ 2: Guided & Roguelike Simulator (โต๊ะจำลองอัจฉริยะ)
* **Game Variants (รูปแบบกติกา):**
  * **Cash Game:** ชิปมูลค่าคงที่ เติมชิป (Rebuy/Top-up) ได้ตลอด เน้นการบริหารหน้าตักและทำกำไรระยะยาว ($+EV$)
  * **Tournament (Sit & Go):** ชิปเริ่มต้นเท่ากัน ค่า Blind เพิ่มขึ้นตามรอบเวลา/จำนวนมือ เน้นการเอาตัวรอดและจังหวะ Push/Fold
  * **Short Deck ($6+$ Hold'em):** ตัดไพ่ $2$–$5$ ออก เหลือสำรับ 36 ใบ (กติกาพิเศษ: Flush ชนะ Full House และ $A$-$6$-$7$-$8$-$9$ นับเป็นสเตรทต่ำสุด)
* **10-Level Difficulty Progression (ระดับความยาก 1–10):**
  * **Lv. 1–2 (Rookie):** บอทเล่นซื่อตรงตามหน้าไพ่ ไม่ลักไก่ เหมาะสำหรับผู้เริ่มต้นหัดเดินเกม
  * **Lv. 3–4 (Amateur):** บอทเริ่มคัดไพ่ก่อนเข้าเล่นตามตำแหน่งพื้นฐาน (ABC Poker)
  * **Lv. 5–6 (Regular):** บอทมีบุคลิกชัดเจน 4 สไตล์ ได้แก่ *The Rock* (เหนียวแน่น), *Calling Station* (ตามทุกราคา), *Maniac* (ดุดันเกทับบ่อย) และ *TAG* (คัดไพ่แต่เล่นดุดัน)
  * **Lv. 7–8 (Shark):** บอทอ่านเกมเป็น เริ่มลักไก่ (Bluff / Semi-Bluff) และโจมตีจุดอ่อนเมื่อเห็นสถิติว่าผู้เล่นหมอบบ่อยเกินไป
  * **Lv. 9–10 (GTO Boss):** บอทระดับเซียน คำนวณอัตราส่วนคณิตศาสตร์แม่นยำ ผสมจังหวะ Value Bet กับ Bluff อย่างสมดุล และปรับแผนแก้เกมตามสถิติ VPIP/PFR ของผู้เล่นแบบเรียลไทม์
* **Roguelike Mechanics (โหมดไต่หอคอยและสุ่มสถานการณ์):**
  * **The Poker Run:** ไต่ระดับจาก Lv.1 ไปถึงบอส Lv.10 ด้วยชิปตั้งต้นก้อนเดียว เมื่อชนะแต่ละด่านจะสุ่มเลือกการ์ดบัฟ (Perks) เช่น ส่องไพ่บอท 1 ใบ (X-Ray Peek), ประกันภัยชิปเมื่อแพ้ All-in ครั้งแรก (Chip Shield) หรือโบนัส Pot พิเศษ
  * **Dynamic Scenario Generator:** สุ่มสถานการณ์บีบหัวใจกลางเกมมาให้แก้โจทย์ (เช่น เหลือ $8\text{ BB}$ ในรอบ Final Table) พร้อมโหมดฝึกซ้ำเฉพาะจุด
  * **Table Modifiers:** กฎท้าทายประจำโต๊ะ เช่น *Turbo Blind* (ค่า Blind ขึ้นไวพิเศษ) หรือ *Fog of War* (ซ่อนตัวเลขชิปคู่แข่งเพื่อฝึกกะขนาดหน้าตัก)
  * **Roguelike Boss Table Talk (ใหม่):** บอลลูนข้อความทักทาย กดดัน หรือบลัฟจากบอทตามบุคลิกจริงและจังหวะเกม ทำงานแบบเบื้องหลังไม่ขวางเทิร์นการเล่น

### โหมดที่ 3: Spot & Hand Analyzer (เครื่องมือวิเคราะห์สถานการณ์จริง)
* **Zero-Typing Fast Input:** แผงจิ้มเลือกไพ่ความเร็วสูง (Quick Card Picker) และปุ่มกดบริบทเกม (จำนวนคู่แข่ง, ตำแหน่ง, สไตล์คู่แข่ง, ขนาด Pot และยอดเดิมพัน) กรอกข้อมูลครบภายใน 3 วินาที
* **Instant Tactical Output:**
  * **Action Signal:** สัญญาณไฟจราจรแนะนำการตัดสินใจทันที (สีเขียว = Raise/Bet, สีเหลือง = Call/Check, สีแดง = Fold)
  * **Key Math:** คำนวณโอกาสชนะ ($\text{Win Equity } \%$) ด้วย Monte Carlo Simulation ฝั่ง Client เปรียบเทียบกับค่า $\text{Pot Odds } (\%)$ และค่าคาดหวัง $\text{EV}$
  * **Counter-Strategy & Ask AI Coach:** คำแนะนำแผนแก้เกมเบื้องต้นทันที พร้อมปุ่มกดขอคำอธิบายเชิงลึกเป็นภาษาไทยธรรมชาติจาก OpenRouter AI
* **Hand Replayer & AI Session Leak Reviewer:** บันทึกประวัติการเล่นย้อนหลังรายตา (Hand History) พร้อมเครื่องมือให้ AI สรุปภาพรวมจุดรั่วไหลที่ทำให้เสียชิปบ่อยที่สุดเมื่อจบเซสชัน และชี้เป้าบทเรียนที่ควรกลับไปทบทวน

---

## 3. สถาปัตยกรรม Hybrid AI ผ่าน OpenRouter API

ออกแบบภายใต้กฎเหล็ก 4 ข้อ เพื่อให้ผสานพลังของ LLM เข้ากับเกมโป๊กเกอร์ได้อย่างปลอดภัยและเสถียรสูงสุด:

| บทบาทของ AI | รูปแบบการทำงาน | กลไกควบคุมความแม่นยำและประสิทธิภาพ |
| :--- | :--- | :--- |
| **1. Ask AI Coach**<br>*(โค้ชอธิบายเชิงลึก)* | ผู้เล่นกดปุ่มถามเพิ่มเฉพาะตาที่สงสัยในหน้า Simulator หรือ Analyzer | แนบค่า $\text{Equity}$, $\text{Pot Odds}$, $\text{EV}$ และอันดับไพ่ที่คำนวณจาก `core/` ไปใน Prompt เสมอ ป้องกัน AI คำนวณเลขผิด พร้อมระบบ Cache จำคำตอบประจำหน้าไพ่ |
| **2. Session Leak Reviewer**<br>*(นักวิเคราะห์จุดอ่อน)* | กดสรุปภาพรวมจากสถิติ VPIP/PFR และรายการตาที่เล่นพลาด (Blunders) | ส่งเฉพาะสรุปสถิติและตัวอย่างมือสำคัญ ไม่ส่งข้อมูลขยะ ช่วยประหยัด Token และให้คำแนะนำตรงจุด 3 อันดับแรก |
| **3. Roguelike Table Talk**<br>*(บทสนทนาบอทมีชีวิต)* | สร้างคำพูดสั้นๆ แสดงเหนือที่นั่งบอทตามจังหวะสำคัญ (All-in, ชนะกองใหญ่, บลัฟ) | ทำงานแบบ Asynchronous 100% ไม่บล็อกปุ่มกดของผู้เล่น มีระบบ Cooldown กันการยิง API ถี่เกินไปเมื่อผู้เล่นกดข้ามตาเร็วๆ |
| **4. Dynamic Quiz Generator**<br>*(ผู้สร้างโจทย์ฝึกซ้อม)* | สร้างสถานการณ์ฝึกซ้อมใหม่ตามหัวข้อที่เลือกในโหมด Academy | สกัดข้อมูลด้วยตัวกรอง JSON นิรภัย แล้วนำไพ่ที่ AI สุ่มให้มาคำนวณตรวจคำตอบซ้ำด้วย `evaluator` และ `equityCalculator` ในเครื่องก่อนแสดงผล |

* **Bring Your Own Key (BYOK) & Model Selector:** ผู้ใช้กรอก OpenRouter API Key เก็บไว้ใน `localStorage` ของเบราว์เซอร์ตนเอง พร้อมรายการโมเดลแนะนำทั้งกลุ่มโมเดลฟรีและกลุ่มความเร็วสูงประหยัดค่าใช้จ่าย รวมถึงปุ่มทดสอบการเชื่อมต่อ
* **Zero-Crash Graceful Fallback:** หากไม่ได้ใส่ API Key, ปิดสวิตช์ AI, อินเทอร์เน็ตหลุด หรือ API ตอบช้าเกินเวลาที่กำหนด (Timeout $8$ วินาทีด้วย `AbortController`) ระบบจะสลับไปใช้คำอธิบายมาตรฐานและคลังบทสนทนาออฟไลน์ในเครื่องทันทีโดยแอปไม่ค้าง

---

## 4. ระบบสวิตช์เปิด-ปิดอิสระ (Modular Feature Toggles)

ผู้เล่นสามารถเปิดหน้าต่างตั้งค่าด่วน (Quick Settings Drawer) เพื่อสลับเปิด-ปิดฟีเจอร์ได้ตลอดเวลาแม้กำลังเล่นอยู่ พร้อมปุ่มตั้งค่าด่วน 1-Click Presets (*Guided*, *Test Yourself*, *Custom*):

| หมวดหมู่ | รายการสวิตช์เปิด-ปิดและการตั้งค่า |
| :--- | :--- |
| **AI Coach (Local)** | • คำแนะนำการตัดสินใจพร้อมเหตุผลสองภาษา<br>• ระบบล็อกปุ่มกันพลาด (Blunder Guardrails)<br>• ป้ายแจ้งเตือนจังหวะกลยุทธ์ (*C-Bet*, *Slow Play*, *Semi-Bluff*, *Pot Odds Call*) |
| **OpenRouter Hybrid AI** | • ช่องกรอก API Key, ตัวเลือกโมเดล และปุ่มทดสอบสัญญาณ<br>• สวิตช์แยกเปิด-ปิดอิสระทั้ง 4 บทบาท (*Ask AI Coach*, *Leak Reviewer*, *Bot Table Talk*, *Dynamic Quiz*) |
| **Math & Pro HUD** | • แถบวัดเปอร์เซ็นต์ชนะ ($\text{Win Equity Meter}$)<br>• ตัวคำนวณ $\text{Pot Odds}$ และค่าคาดหวัง ($\text{EV}$)<br>• ป้ายสถิติพฤติกรรมคู่แข่งเหนือที่นั่ง ($\text{VPIP}$, $\text{PFR}$, $\text{SPR}$) |
| **Visual Helpers** | • กรอบเรืองแสงไฮไลต์ไพ่ที่ติดคู่/ตอง/สเตรท/ฟลัช บนโต๊ะ<br>• ปุ่มเปิดโพยลำดับความใหญ่ของไพ่ (Hand Rank Cheat Sheet ปรับตามกติกาอัตโนมัติ)<br>• สลับหน่วยแสดงผลชิประหว่างตัวเลขปกติ กับหน่วย Big Blind ($\text{BB}$) |
| **Audio, Theme & UI** | • โหมดสี Dark Mode / Light Mode<br>• เปิด-ปิดเสียงเอฟเฟกต์สังเคราะห์ (Web Audio SFX)<br>• ความเร็วแอนิเมชันการแจกไพ่และเทิร์นบอท (*Normal* / *Fast* / *Instant*) |

---

## 5. การเก็บรายละเอียดเชิงเทคนิคระดับโปรดักชัน (Production Refinements)

เพื่อป้องกันบั๊กหน้างานและทำให้ประสบการณ์ใช้งานลื่นไหลระดับ 60 FPS บนทุกอุปกรณ์ ระบบฝังกลไกสำคัญ 4 จุดไว้ในแกนหลักดังนี้:

1. **Multi-Way Side Pot Engine:** ระบบแยกกองชิปหลัก (Main Pot) และกองชิปรอง (Side Pots) อัตโนมัติอย่างแม่นยำ เมื่อมีผู้เล่นหลายขาเทหน้าตัก (All-in) ด้วยจำนวนชิปไม่เท่ากัน รองรับการแบ่งชิปกรณีแต้มเสมอกัน (Split Pot) ครบทุกกรณี
2. **Debounced & Pre-Flop Optimized Equity Simulation:** ใช้ตารางค่าความแข็งแกร่งมาตรฐานความเร็วสูงในจังหวะ Pre-Flop ร่วมกับระบบหน่วงเวลาสั้นๆ (Debounce $150\text{ ms}$) และปรับจำนวนรอบสุ่ม Monte Carlo อัตโนมัติเมื่อเปิดไพ่กองกลาง ป้องกันหน้าจอมือถือกระตุกขณะเลื่อนสไลเดอร์เดิมพัน
3. **Spot-Hash Caching & Safe JSON Extractor:** ผูกแคชคำตอบของ AI เข้ากับรหัสสถานะหน้าไพ่ (Spot Hash) เพื่อให้พับเก็บหรือกดดูคำอธิบายซ้ำในตาเดิมได้ทันทีโดยไม่เสียโควตา API ซ้ำ พร้อมตัวสกัด JSON ที่ทนทานต่อข้อความส่วนเกินจากโมเดลฟรี
4. **Offline Web Audio Synthesizer:** สังเคราะห์เสียงแจกไพ่ เสียงวางชิป เสียงเคาะโต๊ะ (Check) เสียงชนะกองกลาง และเสียงเตือนจังหวะสำคัญด้วย Web Audio API ล้วน ไม่พึ่งพาไฟล์เสียงภายนอก โหลดไวและทำงานออฟไลน์ได้ 100%

---

## 6. สถาปัตยกรรมหน้าจอสำหรับทุกอุปกรณ์ (Adaptive Responsive UX/UI)

ออกแบบด้วย Tailwind CSS, CSS Grid และ Dynamic Viewport (`dvh`) เพื่อปรับโครงสร้างตามขนาดจอและแนวการถือเครื่องอัตโนมัติ:
* **มือถือแนวตั้ง (Mobile Portrait):** โต๊ะทรงวงรีแนวตั้ง วางที่นั่งผู้เล่นด้านล่างสุด ปุ่มกดหลัก (*Fold*, *Check/Call*, *Raise*) และสไลเดอร์ชิปอยู่ในระยะนิ้วโป้ง (Thumb Zone) ส่วนการ์ดคำแนะนำของโค้ชพับเก็บ/กางออกได้ด้านบนเพื่อไม่ให้บังหน้าโต๊ะ
* **มือถือแนวนอน และ แท็บเล็ต (Landscape & Tablet):** โต๊ะทรงวงรีแนวนอนมาตรฐานด้านซ้าย ($70\%$) คู่กับแผงวิเคราะห์โค้ชและสถิติคณิตศาสตร์ด้านขวา ($30\%$)
* **คอมพิวเตอร์ (PC / Desktop):** หน้าจอแบบ Single-Screen 3-Column Dashboard ประกอบด้วยแถบเลือกโหมดและสถานะด่านด้านซ้าย ($15\%$), โต๊ะโป๊กเกอร์หลักตรงกลาง ($65\%$) และแผงวิเคราะห์เชิงลึกพร้อมตาราง Range ด้านขวา ($20\%$) รองรับคีย์ลัดคีย์บอร์ด (`F` = Fold, `C` = Check/Call, `R` = Raise)

---

## 7. โครงสร้างไฟล์ทั้งหมดของโปรเจกต์ (Complete Project Folder Tree)

พัฒนาด้วย **React + Vite + TypeScript + Tailwind CSS + Zustand + Lucide Icons**:

```text
poker-academy-simulator/
├── package.json                          # รายการ Dependencies และสคริปต์รันโปรเจกต์
├── tsconfig.json                         # ตั้งค่า TypeScript Compiler
├── vite.config.ts                        # ตั้งค่า Vite Bundler
├── tailwind.config.js                    # ตั้งค่า Tailwind CSS & Dark/Light Mode
├── postcss.config.js                     # ตั้งค่า PostCSS
├── index.html                            # ไฟล์ HTML หลักของเว็บแอปพลิเคชัน
└── src/
    ├── main.tsx                          # จุดเริ่มต้นเชื่อมต่อ React เข้ากับ DOM
    ├── index.css                         # Tailwind Directives, Custom Scrollbar & Animations
    ├── App.tsx                           # โครงสร้างหลัก แถบสลับโหมด ธีมสี และตัวจัดการ Modal กลาง
    │
    ├── types/
    │   └── poker.ts                      # กำหนด Type & Interface ทั้งหมดของเกมและระบบ AI
    │
    ├── core/                             # สมองกลคณิตศาสตร์ กติกา และเสียงออฟไลน์ 100% (Pure TS)
    │   ├── deck.ts                       # สร้างสำรับไพ่ 52 ใบ / 36 ใบ (Short Deck) และสับไพ่ยุติธรรม
    │   ├── evaluator.ts                  # ตรวจจับไพ่ดีที่สุด 5 จาก 7 ใบ (ปกติ & Short Deck) + ไฮไลต์ใบชนะ
    │   ├── equityCalculator.ts           # Monte Carlo Equity (พร้อม Debounce/Lookup), Pot Odds & EV
    │   ├── botEngine.ts                  # สมองกล AI 10 ระดับ + บุคลิก 4 สไตล์ + Adaptive Memory
    │   ├── coachEngine.ts                # วิเคราะห์หน้าไพ่ สัญญาณไฟจราจร กลยุทธ์ & Fallback ออฟไลน์
    │   └── soundEngine.ts                # สังเคราะห์เสียงเอฟเฟกต์ชิป ไพ่ และแจ้งเตือนด้วย Web Audio API
    │
    ├── services/                         # เลเยอร์เชื่อมต่อ OpenRouter Hybrid AI ทั้ง 4 บทบาท
    │   ├── aiPrompts.ts                  # สร้าง System & User Prompts แบบฝังค่าคณิตศาสตร์ที่แม่นยำแล้ว
    │   └── openRouterService.ts          # จัดการ HTTP Request, Timeout, Spot Cache, Cooldown & Safe JSON
    │
    ├── store/                            # จัดการ State กลางด้วย Zustand + LocalStorage Persistence
    │   ├── useSettingsStore.ts           # สวิตช์ตัวช่วย, ธีม, เสียง, ตั้งค่า OpenRouter Key & โมเดล
    │   ├── useProfileStore.ts            # สถิติผู้เล่น (VPIP/PFR), Hand History, จุดรั่วไหล & Export/Import JSON
    │   └── useGameStore.ts               # ลูปเกม, Multi-Way Side Pots, โหมด Roguelike & คิว Table Talk
    │
    ├── components/                       # ส่วนประกอบหน้าจอ (UI Components)
    │   ├── common/
    │   │   ├── CardView.tsx              # วาดหน้าไพ่ SVG/CSS คมชัดทุกจอ พร้อมกรอบเรืองแสงไฮไลต์
    │   │   ├── ChipStack.tsx             # แสดงเหรียญชิป และแปลงค่าเป็นตัวเลขปกติหรือหน่วย BB
    │   │   └── QuickSettingsDrawer.tsx   # ลิ้นชักตั้งค่าสวิตช์ตัวช่วย เสียง และแผงเชื่อมต่อ OpenRouter
    │   ├── table/
    │   │   ├── PokerTable.tsx            # กระดานโต๊ะโป๊กเกอร์ Adaptive (ปรับวงรีแนวตั้ง/แนวนอนอัตโนมัติ)
    │   │   ├── PlayerSeat.tsx            # ที่นั่งผู้เล่น/บอท, ป้าย Action, Pro HUD และบอลลูน Table Talk
    │   │   └── CommunityCards.tsx        # แผงไพ่กองกลาง 5 ใบ ยอดรวม Main Pot และรายการ Side Pots
    │   ├── controls/
    │   │   ├── ActionControls.tsx        # ปุ่ม Fold/Check/Call/Raise, สไลเดอร์ชิป, Guardrails & คีย์ลัด
    │   │   └── QuickCardPicker.tsx       # แผงจิ้มเลือกไพ่ความเร็วสูงแบบไม่ต้องพิมพ์
    │   ├── coach/
    │   │   ├── CoachBanner.tsx           # การ์ดคำแนะนำ AI Coach + สัญญาณไฟจราจร + ปุ่ม Ask AI Coach
    │   │   ├── EquityMeter.tsx           # แถบกราฟิกแสดง % Win Equity เทียบกับ Pot Odds และ EV
    │   │   └── HandRankCheatSheet.tsx    # หน้าต่างโพยลำดับไพ่ (สลับลำดับอัตโนมัติเมื่อเล่น Short Deck)
    │   └── pro-tools/
    │       ├── RangeChart13x13.tsx       # ตาราง 13x13 แสดงไพ่เริ่มต้นตามตำแหน่ง + โหมดทดสอบความจำ
    │       ├── RoguelikePerkModal.tsx    # หน้าต่างสุ่มเลือกการ์ดบัฟ (Perks) เมื่อผ่านด่านใน The Poker Run
    │       ├── HandReplayerModal.tsx     # ตัวเปิดดูประวัติการเล่นย้อนหลังทีละรอบเดิมพัน
    │       ├── AILeakReviewerModal.tsx   # หน้าต่างวิเคราะห์จุดอ่อนรายเซสชันและแผนพัฒนาด้วย AI
    │       └── DynamicQuizPanel.tsx      # แผงสร้างและทำโจทย์ฝึกซ้อมอัตโนมัติด้วย AI + ตรวจคำตอบคณิตศาสตร์
    │
    └── pages/                            # หน้าจอหลักทั้ง 3 โหมด
        ├── AcademyPage.tsx               # บทเรียน Bite-Sized, เกม Who Wins?, ตาราง Range & Dynamic AI Quiz
        ├── SimulatorPage.tsx             # โต๊ะจำลอง 1-10 ระดับ, กติกา 3 รูปแบบ, โหมด Roguelike & Table Talk
        └── AnalyzerPage.tsx              # เครื่องมือวิเคราะห์สถานการณ์ด่วนใน 3 วินาที + Ask AI Coach
```

---

## 8. รายละเอียดหน้าที่และฟังก์ชันสำคัญในแต่ละโมดูล (Module Specifications)

### 8.1 กลุ่ม Types & Core Engine (`src/types/` & `src/core/`)
* **`src/types/poker.ts`:** นิยามโครงสร้างข้อมูลทั้งหมด ได้แก่ `Suit`, `Rank`, `Card`, `GameVariant`, `BettingStreet`, `HandEvaluation`, `SidePot`, `BotPersona`, `PlayerState`, `CoachAdvice`, `FeatureToggles`, `AISettings`, `AIRoleToggles`, `TableTalkMessage`, `AILeakReport`, `DynamicQuizSpot`, `RoguelikePerk` และ `HandHistoryRecord`
* **`src/core/deck.ts`:** `createDeck(variant)`, `shuffleDeck(deck)` (Fisher-Yates), `formatCard(card)`, `parseCard(code)`, `removeKnownCards(deck, knownCards)`
* **`src/core/evaluator.ts`:** `evaluateHand(cards, variant)` คืนค่าคะแนนจัดอันดับ ชื่อมือสองภาษา และรหัสไพ่ที่ใช้ชนะ 5 ใบ; `compareHands(evalA, evalB)` เปรียบเทียบผู้ชนะหรือเสมอ
* **`src/core/equityCalculator.ts`:** `estimatePreFlopStrength(holeCards, variant)` สำหรับการตอบสนองทันใจรอบแรก; `calculateEquity(heroCards, boardCards, numOpponents, variant, iterations)` จำลองผลลัพธ์ Monte Carlo; `calculatePotOdds(callAmount, potSize)` และ `calculateEV(equityPct, potSize, callAmount)`
* **`src/core/botEngine.ts`:** `decideBotAction(context)` ประมวลผลการเดินหมากของบอทตามระดับ 1–10 บุคลิกประจำตัว ขนาดหน้าตักเทียบกับกองกลาง ($\text{SPR}$) และสถิติการหมอบ/เกทับของผู้เล่น
* **`src/core/coachEngine.ts`:** `analyzeSpot(context)` สร้างสัญญาณไฟจราจร กลยุทธ์แนะนำ คำอธิบายสองภาษา และตัวตรวจจับความผิดพลาดร้ายแรง (`checkIsBlunder`) พร้อมทำหน้าที่เป็นข้อมูลสำรองเมื่อไม่ได้เปิด OpenRouter
* **`src/core/soundEngine.ts`:** `playSound(effectType, enabled)` สังเคราะห์คลื่นเสียงสั้นๆ สำหรับ `'deal'`, `'chip'`, `'check'`, `'fold'`, `'win'` และ `'alert'` ผ่าน `AudioContext`

### 8.2 กลุ่มบริการ AI (`src/services/`)
* **`src/services/aiPrompts.ts`:** `buildCoachPrompt(spotData)`, `buildLeakReviewPrompt(stats, blunders)`, `buildTableTalkPrompt(botInfo, eventContext)` และ `buildQuizGeneratorPrompt(topic, variant)`
* **`src/services/openRouterService.ts`:** `testOpenRouterConnection(apiKey, modelId)`, `askAICoach(spotData, settings)` (พร้อมระบบ Spot-Hash Cache), `generateLeakReview(stats, history, settings)`, `generateBotTableTalk(botInfo, eventContext, settings)` (พร้อมระบบ Cooldown) และ `generateDynamicQuiz(topic, variant, settings)` (พร้อม Safe JSON Extractor และตัวตรวจสอบไพ่ซ้ำ)

### 8.3 กลุ่มจัดการสถานะ (`src/store/`)
* **`src/store/useSettingsStore.ts`:** จัดการ `toggles`, `preset`, `theme`, `soundEnabled`, `dealSpeed`, `aiSettings` (`apiKey`, `modelId`, `roles`) พร้อมฟังก์ชันสลับค่าและบันทึกอัตโนมัติลง `localStorage`
* **`src/store/useProfileStore.ts`:** เก็บสถิติสะสม (`handsPlayed`, `vpipCount`, `pfrCount`, `quizScore`), ประวัติ `handHistory`, ฟังก์ชัน `analyzeLocalLeaks()`, `saveAILeakReport()` และระบบสำรองข้อมูล `exportProfileJSON()` / `importProfileJSON()`
* **`src/store/useGameStore.ts`:** ควบคุมโต๊ะจำลองทั้งหมด ตั้งแต่ `initTable()`, `startNewHand()`, `handlePlayerAction()`, ลูปเทิร์นบอทอัตโนมัติ, ฟังก์ชันคำนวณ `calculateSidePots()` ตอนจบมือ, ระบบการ์ดบัฟในโหมด `The Poker Run`, ตัวสุ่มโจทย์ `generateDynamicScenario()` และคิวข้อความ `triggerBotTableTalk()`

### 8.4 กลุ่มส่วนประกอบหน้าจอและหน้าหลัก (`src/components/` & `src/pages/`)
* **UI Components (14 ไฟล์):** แยกส่วนรับผิดชอบชัดเจนตามโครงสร้างโฟลเดอร์ รองรับทั้งโหมดมืด/สว่าง การแสดงผลหน่วย $\text{BB}$ กรอบไฮไลต์ไพ่ และปุ่มควบคุมแบบ Responsive
* **Main Pages & App Shell (4 ไฟล์):** `AcademyPage.tsx`, `SimulatorPage.tsx`, `AnalyzerPage.tsx` และ `App.tsx` เชื่อมต่อทุกโหมดเข้าด้วยกันเป็นแอปพลิเคชันเดียวที่สมบูรณ์พร้อมใช้งาน

---

## 9. แผนการส่งมอบโค้ดแบบจิ๊กซอว์ (6-Batch Execution Plan)

เมื่อเข้าสู่ขั้นตอนเขียนโค้ดจริง จะส่งมอบ **Full Code ของไฟล์ใหม่ทีละชุด (รวม 6 ชุด)** เรียงตามลำดับการพึ่งพาของไฟล์ เพื่อให้คัดลอกไปวางประกอบได้ครบทุกบรรทัดโดยไม่ถูกตัดกลางคัน และสำหรับการแก้ไขไฟล์ที่มีอยู่แล้วในภายหลังจะใช้กฎ **Jigsaw Patch Rule (`FIND:` / `REPLACE:`)** เท่านั้น:

1. **Batch 1 — Setup, Types & Core Engine:** ไฟล์ตั้งค่าโปรเจกต์ทั้งหมด (`package.json`, `tsconfig.json`, `vite.config.ts`, `tailwind.config.js`, `postcss.config.js`, `index.html`) + `src/types/poker.ts` + โฟลเดอร์ `src/core/` ครบทั้ง 6 ไฟล์ (รวม `soundEngine.ts`)
2. **Batch 2 — OpenRouter Hybrid AI Services:** โฟลเดอร์ `src/services/` ทั้ง 2 ไฟล์ (`aiPrompts.ts` และ `openRouterService.ts`) พร้อมระบบ Cache, Cooldown, Safe JSON และ Fallback ออฟไลน์
3. **Batch 3 — State Management Stores:** โฟลเดอร์ `src/store/` ทั้ง 3 ไฟล์ (`useSettingsStore.ts`, `useProfileStore.ts` และ `useGameStore.ts` พร้อมระบบคำนวณ Multi-Way Side Pots)
4. **Batch 4 — Common, Coach & Pro-Tools UI:** คอมโพเนนต์พื้นฐาน แผงโค้ช และเครื่องมือวิเคราะห์/ฝึกซ้อมระดับโปร (`CardView`, `ChipStack`, `QuickSettingsDrawer`, `CoachBanner`, `EquityMeter`, `HandRankCheatSheet`, `RangeChart13x13`, `AILeakReviewerModal`, `DynamicQuizPanel`)
5. **Batch 5 — Adaptive Table, Controls & Modals UI:** คอมโพเนนต์โต๊ะโป๊กเกอร์ ปุ่มควบคุม และหน้าต่างโต้ตอบในเกม (`PokerTable`, `PlayerSeat`, `CommunityCards`, `ActionControls`, `QuickCardPicker`, `RoguelikePerkModal`, `HandReplayerModal`)
6. **Batch 6 — Main Pages & Final Assembly:** หน้าหลักทั้ง 3 โหมด (`AcademyPage.tsx`, `SimulatorPage.tsx`, `AnalyzerPage.tsx`) + ไฟล์ประกอบร่าง (`App.tsx`, `main.tsx`, `index.css`) พร้อมคำแนะนำการสั่งรันและทดสอบระบบทั้งหมด