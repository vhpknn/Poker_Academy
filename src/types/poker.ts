export type Suit = 's' | 'h' | 'd' | 'c';

export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface Card {
  rank: Rank;
  suit: Suit;
  code: string; // e.g. 'As', 'Td', '7h'
}

export type GameVariant = 'cash' | 'tournament' | 'short_deck';

export type BettingStreet = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';

export type PositionName = 'BTN' | 'SB' | 'BB' | 'UTG' | 'MP' | 'CO';

export type ActionType = 'fold' | 'check' | 'call' | 'raise' | 'allin';

export type HandCategory =
  | 'high_card'
  | 'one_pair'
  | 'two_pair'
  | 'three_of_a_kind'
  | 'straight'
  | 'flush'
  | 'full_house'
  | 'four_of_a_kind'
  | 'straight_flush'
  | 'royal_flush';

export interface HandEvaluation {
  category: HandCategory;
  categoryRank: number;
  score: number;
  nameEn: string;
  nameTh: string;
  bestFiveCodes: string[];
  highlightCodes: string[];
}

export interface EquityResult {
  winPct: number;
  tiePct: number;
  equityPct: number;
  iterations: number;
}

export interface SidePot {
  id: string;
  amount: number;
  eligiblePlayerIds: string[];
  label: string;
}

export type BotPersona =
  | 'Rookie'
  | 'ABC'
  | 'Rock'
  | 'CallingStation'
  | 'Maniac'
  | 'TAG'
  | 'Shark'
  | 'GTO';

export interface PlayerStatsHUD {
  hands: number;
  vpipCount: number;
  pfrCount: number;
  facedBetCount: number;
  foldToBetCount: number;
}

export interface PlayerState {
  id: string;
  name: string;
  isHero: boolean;
  seatIndex: number;
  position: PositionName;
  chips: number;
  currentBet: number;
  totalHandContribution: number;
  holeCards: Card[];
  revealedCardIndices: number[];
  folded: boolean;
  isAllIn: boolean;
  hasActedThisStreet: boolean;
  lastAction?: ActionType;
  lastActionAmount?: number;
  botLevel?: number;
  persona?: BotPersona;
  hud: PlayerStatsHUD;
}

export type TrafficSignal = 'green' | 'yellow' | 'red';

export type TacticalTag =
  | 'Value Bet'
  | 'C-Bet'
  | 'Semi-Bluff'
  | 'Pot Odds Call'
  | 'Slow Play'
  | 'Disciplined Fold'
  | 'Push/Fold'
  | 'Pot Control'
  | 'Standard Play';

export interface CoachAdvice {
  signal: TrafficSignal;
  recommendedAction: ActionType;
  recommendedSizing?: number;
  tacticalTag: TacticalTag;
  headlineEn: string;
  headlineTh: string;
  reasonTh: string;
  counterStrategyTh: string;
  equityPct: number;
  potOddsPct: number;
  ev: number;
  spr: number;
  handEval?: HandEvaluation;
  spotHash: string;
}

export interface SpotContext {
  heroCards: Card[];
  boardCards: Card[];
  street: BettingStreet;
  position: PositionName;
  potSize: number;
  toCall: number;
  heroChips: number;
  bigBlind: number;
  activeOpponents: number;
  variant: GameVariant;
  villainPersona?: BotPersona;
  isPreFlopAggressor?: boolean;
}

export type FeaturePreset = 'guided' | 'test_yourself' | 'custom';

export type DealSpeed = 'normal' | 'fast' | 'instant';

export type ThemeMode = 'dark' | 'light';

export type SoundEffectType = 'deal' | 'chip' | 'check' | 'fold' | 'win' | 'alert';

export interface FeatureToggles {
  coachAdvice: boolean;
  blunderGuardrails: boolean;
  tacticalAlerts: boolean;
  equityMeter: boolean;
  potOddsAndEV: boolean;
  proHUD: boolean;
  highlightBestHand: boolean;
  cheatSheetButton: boolean;
  showChipsInBB: boolean;
}

export interface AIRoleToggles {
  askCoach: boolean;
  leakReviewer: boolean;
  botTableTalk: boolean;
  dynamicQuiz: boolean;
}

export interface AISettings {
  enabled: boolean;
  apiKey: string;
  modelId: string;
  roles: AIRoleToggles;
}

export interface TableTalkMessage {
  id: string;
  playerId: string;
  playerName: string;
  persona: BotPersona;
  text: string;
  createdAt: number;
}

export type RoguelikePerkId =
  | 'xray_peek'
  | 'chip_shield'
  | 'victory_bounty'
  | 'lucky_dealer'
  | 'blind_freeze';

export interface RoguelikePerk {
  id: RoguelikePerkId;
  nameEn: string;
  nameTh: string;
  descriptionTh: string;
  icon: string;
}

export type TableModifier = 'none' | 'turbo_blinds' | 'fog_of_war';

export interface RoguelikeRunState {
  active: boolean;
  currentStage: number;
  handsInStage: number;
  targetChipsForNextStage: number;
  perks: RoguelikePerkId[];
  shieldUsedThisStage: boolean;
  peekUsedThisHand: boolean;
  modifier: TableModifier;
  pendingPerkChoices: RoguelikePerk[];
}

export interface HandActionLog {
  street: BettingStreet;
  playerName: string;
  isHero: boolean;
  action: ActionType;
  amount: number;
  potAfter: number;
}

export interface HandHistoryRecord {
  id: string;
  timestamp: number;
  variant: GameVariant;
  bigBlind: number;
  heroPosition: PositionName;
  heroCards: Card[];
  boardCards: Card[];
  potTotal: number;
  netChips: number;
  winnerNames: string[];
  winningHandName: string;
  actions: HandActionLog[];
  wasBlunder: boolean;
  blunderNoteTh?: string;
  quizAccuracyTag: 'optimal' | 'acceptable' | 'blunder';
}

export interface LeakSummaryItem {
  titleEn: string;
  titleTh: string;
  severity: 'high' | 'medium' | 'low';
  descriptionTh: string;
  recommendedLessonId: string;
}

export interface AILeakReport {
  generatedAt: number;
  source: 'openrouter' | 'local_fallback';
  overallGrade: string;
  summaryTh: string;
  topLeaks: LeakSummaryItem[];
  actionPlanTh: string[];
}

export type QuizTopic =
  | 'pot_odds'
  | 'preflop_position'
  | 'c_betting'
  | 'short_stack_push'
  | 'bluff_catching';

export interface DynamicQuizSpot {
  id: string;
  topic: QuizTopic;
  variant: GameVariant;
  titleTh: string;
  scenarioTh: string;
  heroCards: Card[];
  boardCards: Card[];
  position: PositionName;
  potSize: number;
  toCall: number;
  heroChips: number;
  bigBlind: number;
  activeOpponents: number;
  villainPersona: BotPersona;
  verifiedAdvice: CoachAdvice;
  aiExplanationTh: string;
  source: 'openrouter' | 'local_fallback';
}

export type AppMode = 'academy' | 'simulator' | 'analyzer';
