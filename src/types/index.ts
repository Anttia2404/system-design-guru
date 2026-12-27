export type PartId = 'part-1' | 'part-2' | 'part-3';

export type ChapterStatus = 'not_started' | 'in_progress' | 'mastered';

export type LabId =
  | 'zero-to-millions'
  | 'back-of-envelope'
  | 'rate-limiter'
  | 'consistent-hashing'
  | 'snowflake';

export interface TradeoffRow {
  aspect: string;
  optionA: string;
  optionB: string;
  optionC?: string;
}

export interface TradeoffTable {
  title: string;
  columns: [string, string, string] | [string, string, string, string];
  rows: TradeoffRow[];
}

export interface KeyValueBlock {
  label: string;
  value: string;
  detail?: string;
}

export type StepVisualId =
  | 'ch1-failover'
  | 'ch1-cache-cdn'
  | 'ch1-stateless-sharding'
  | 'ch2-latency-scale'
  | 'ch2-sla-twitter'
  | 'ch3-timeline-dialogue'
  | 'ch4-five-algos'
  | 'ch4-race-condition'
  | 'ch5-modulo-vs-ring'
  | 'ch6-quorum-simulator'
  | 'ch7-snowflake-anatomy'
  | 'ch8-301-vs-302'
  | 'ch8-base62-stepper'
  | 'ch8-hash-collision'
  | 'ch9-frontier-queues'
  | 'ch10-channel-isolation'
  | 'ch11-fanout-hybrid'
  | 'ch12-chat-protocols'
  | 'ch13-trie-topk'
  | 'ch14-dag-cdn'
  | 'ch15-delta-sync'
  | 'ch16-study-matrix';

export interface BeginnerAnalogy {
  title: string;
  story: string;
  mapping: { realWorld: string; systemDesign: string }[];
}

export interface ChapterStepContent {
  summary: string;
  bullets: string[];
  visualId?: StepVisualId;
  inlineDiagram?: {
    title: string;
    caption?: string;
    mermaid: string;
  };
  callouts?: {
    type: 'info' | 'tip' | 'warning';
    title: string;
    content: string;
  }[];
  metrics?: KeyValueBlock[];
  codeOrApi?: string;
}

export interface ChapterDiagram {
  id: string;
  title: string;
  caption?: string;
  mermaid: string;
}

export interface Chapter {
  id: number;
  slug: string;
  partId: PartId;
  title: string;
  subtitle: string;
  vietnameseTitle: string;
  detailed: boolean;
  estimatedMinutes: number;
  tags: string[];
  linkedLab?: LabId;
  interviewEligible: boolean;
  overview: string;
  beginnerAnalogy?: BeginnerAnalogy;
  keyConcepts: { term: string; explanation: string }[];
  steps: {
    step1: ChapterStepContent;
    step2: ChapterStepContent;
    step3: ChapterStepContent;
    step4: ChapterStepContent;
  };
  diagrams: ChapterDiagram[];
  tradeoffs: TradeoffTable[];
}

export interface PartMeta {
  id: PartId;
  title: string;
  englishTitle: string;
  description: string;
  accentColor: string;
}

export interface Flashcard {
  id: string;
  chapterId: number;
  category: 'concept' | 'tradeoff' | 'scenario' | 'estimation';
  question: string;
  answer: string;
  keyTakeaway: string;
  quizOptions?: string[];
  correctOptionIndex?: number;
}

export type FlashcardReviewStatus = 'new' | 'needs_review' | 'known';

export interface MockInterviewPrompt {
  chapterId: number;
  title: string;
  promptStatement: string;
  step1Checklist: string[];
  step1Hints: string[];
  step2Prompt: string;
  step2Hints: string[];
  step3FocusAreas: string[];
  step3Hints: string[];
  step4Checklist: string[];
  step4Hints: string[];
  sampleMermaid: string;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface SavedInterviewSession {
  id: string;
  chapterId: number;
  chapterTitle: string;
  createdAt: string;
  durationSecondsUsed: number;
  step1Notes: string;
  step2Notes: string;
  step2Diagram: string;
  step3Notes: string;
  step4Notes: string;
  checkedStep1: number[];
  checkedStep4: number[];
  selfScore: number | null;
  selfReflection: string;
  aiFeedback?: string;
  aiGradedAt?: string;
  aiModel?: string;
  aiFollowUpMessages?: { role: 'user' | 'assistant'; content: string }[];
}

export type AIProviderUsed = 'gemini' | 'ollama';

export interface OllamaSettings {
  baseUrl: string;
  useViteProxy: boolean;
  selectedModel: string;
  availableModels: string[];
  /** Optional Google AI Studio Gemini API Key (stored locally in browser localStorage only) */
  geminiApiKey?: string;
  /** Preferred Gemini model (default: gemini-4-hydrogen) */
  geminiModel?: string;
  /** Live models discovered from GET /v1beta/models?key=... */
  availableGeminiModels?: string[];
  /** Epoch ms until which Gemini is on cooldown after HTTP 429 / free-quota limit */
  geminiCooldownUntil?: number;
  /** Human-readable reason for the latest Gemini fallback */
  geminiCooldownReason?: string;
}

export interface StudyContextSnapshot {
  view: 'dashboard' | 'chapter' | 'labs' | 'interview' | 'flashcards';
  chapterId?: number;
  labId?: LabId;
  interviewChapterId?: number;
  note?: string;
  chapterStatus?: ChapterStatus;
  masteredCount: number;
  inProgressCount: number;
  weakFlashcardsCount: number;
}

export interface AIProgressReport {
  id: string;
  createdAt: string;
  model: string;
  content: string;
  snapshot: {
    mastered: number;
    inProgress: number;
    weakCards: number;
    mockCount: number;
  };
}

export interface AppBackupData {
  version: number;
  exportedAt: string;
  chapterStatus: Record<number, ChapterStatus>;
  notes: Record<number, string>;
  bookmarks: number[];
  flashcardStatus: Record<string, FlashcardReviewStatus>;
  quizHistory: {
    date: string;
    score: number;
    total: number;
    chapterFilter: number | 'all';
  }[];
  interviewSessions: SavedInterviewSession[];
  theme: 'light' | 'dark';
  aiSettings?: OllamaSettings;
  aiProgressReports?: AIProgressReport[];
  lastStudiedAt?: string;
}
