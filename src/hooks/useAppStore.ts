import { useState, useEffect, useCallback } from 'react';
import {
  AIProgressReport,
  AppBackupData,
  ChapterStatus,
  FlashcardReviewStatus,
  OllamaSettings,
  SavedInterviewSession,
} from '../types';

const STORAGE_KEY = 'sds_alex_xu_studio_v1';

export const DEFAULT_OLLAMA_BASE_URL = 'http://154.66.198.247:11434';
export const DEFAULT_OLLAMA_MODEL =
  'huihui_ai/qwen3-coder-abliterated:30b-a3b-instruct-q4_K_M';
export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';

const ENV_GEMINI_KEY =
  (import.meta.env?.VITE_GEMINI_API_KEY as string | undefined)?.trim() ?? '';

export const DEFAULT_AI_SETTINGS: OllamaSettings = {
  baseUrl: DEFAULT_OLLAMA_BASE_URL,
  useViteProxy: true,
  selectedModel: DEFAULT_OLLAMA_MODEL,
  availableModels: [],
  geminiApiKey: ENV_GEMINI_KEY,
  geminiModel: DEFAULT_GEMINI_MODEL,
  availableGeminiModels: [],
  geminiCooldownUntil: 0,
  geminiCooldownReason: '',
};

interface StoredState {
  chapterStatus: Record<number, ChapterStatus>;
  notes: Record<number, string>;
  bookmarks: number[];
  flashcardStatus: Record<string, FlashcardReviewStatus>;
  quizHistory: AppBackupData['quizHistory'];
  interviewSessions: SavedInterviewSession[];
  theme: 'light' | 'dark';
  themeVersion?: number;
  aiSettings: OllamaSettings;
  aiProgressReports: AIProgressReport[];
  lastStudiedAt?: string;
}

const DEFAULT_STATE: StoredState = {
  chapterStatus: {},
  notes: {},
  bookmarks: [],
  flashcardStatus: {},
  quizHistory: [],
  interviewSessions: [],
  theme: 'light',
  themeVersion: 2,
  aiSettings: DEFAULT_AI_SETTINGS,
  aiProgressReports: [],
  lastStudiedAt: undefined,
};

function loadInitialState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_STATE };
    }
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    const resolvedTheme: 'light' | 'dark' =
      parsed.themeVersion === 2 && parsed.theme === 'dark' ? 'dark' : 'light';
    return {
      chapterStatus: parsed.chapterStatus ?? {},
      notes: parsed.notes ?? {},
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      flashcardStatus: parsed.flashcardStatus ?? {},
      quizHistory: Array.isArray(parsed.quizHistory) ? parsed.quizHistory : [],
      interviewSessions: Array.isArray(parsed.interviewSessions)
        ? parsed.interviewSessions
        : [],
      theme: resolvedTheme,
      themeVersion: 2,
      aiSettings: {
        baseUrl: parsed.aiSettings?.baseUrl || DEFAULT_OLLAMA_BASE_URL,
        useViteProxy: parsed.aiSettings?.useViteProxy ?? true,
        selectedModel:
          parsed.aiSettings?.selectedModel &&
          parsed.aiSettings.selectedModel !== 'pool-qwen3:latest'
            ? parsed.aiSettings.selectedModel
            : DEFAULT_OLLAMA_MODEL,
        availableModels: Array.isArray(parsed.aiSettings?.availableModels)
          ? parsed.aiSettings.availableModels
          : [],
        geminiApiKey: parsed.aiSettings?.geminiApiKey?.trim() || ENV_GEMINI_KEY,
        geminiModel:
          parsed.aiSettings?.geminiModel &&
          parsed.aiSettings.geminiModel !== 'gemini-2.5-flash' &&
          parsed.aiSettings.geminiModel !== 'gemini-4-hydrogen'
            ? parsed.aiSettings.geminiModel
            : DEFAULT_GEMINI_MODEL,
        availableGeminiModels: Array.isArray(parsed.aiSettings?.availableGeminiModels)
          ? parsed.aiSettings.availableGeminiModels
          : [],
        geminiCooldownUntil:
          typeof parsed.aiSettings?.geminiCooldownUntil === 'number'
            ? parsed.aiSettings.geminiCooldownUntil
            : 0,
        geminiCooldownReason: parsed.aiSettings?.geminiCooldownReason ?? '',
      },
      aiProgressReports: Array.isArray(parsed.aiProgressReports)
        ? parsed.aiProgressReports
        : [],
      lastStudiedAt: parsed.lastStudiedAt,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useAppStore() {
  const [state, setState] = useState<StoredState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
      themeVersion: 2,
    }));
  }, []);

  const setChapterStatus = useCallback((chapterId: number, status: ChapterStatus) => {
    setState((prev) => ({
      ...prev,
      chapterStatus: {
        ...prev.chapterStatus,
        [chapterId]: status,
      },
      lastStudiedAt: new Date().toISOString(),
    }));
  }, []);

  const setChapterNote = useCallback((chapterId: number, note: string) => {
    setState((prev) => ({
      ...prev,
      notes: {
        ...prev.notes,
        [chapterId]: note,
      },
      lastStudiedAt: new Date().toISOString(),
    }));
  }, []);

  const toggleBookmark = useCallback((chapterId: number) => {
    setState((prev) => {
      const exists = prev.bookmarks.includes(chapterId);
      return {
        ...prev,
        bookmarks: exists
          ? prev.bookmarks.filter((id) => id !== chapterId)
          : [...prev.bookmarks, chapterId],
      };
    });
  }, []);

  const setFlashcardStatus = useCallback(
    (cardId: string, status: FlashcardReviewStatus) => {
      setState((prev) => ({
        ...prev,
        flashcardStatus: {
          ...prev.flashcardStatus,
          [cardId]: status,
        },
        lastStudiedAt: new Date().toISOString(),
      }));
    },
    []
  );

  const addQuizResult = useCallback(
    (score: number, total: number, chapterFilter: number | 'all') => {
      setState((prev) => ({
        ...prev,
        quizHistory: [
          {
            date: new Date().toISOString(),
            score,
            total,
            chapterFilter,
          },
          ...prev.quizHistory,
        ].slice(0, 50),
        lastStudiedAt: new Date().toISOString(),
      }));
    },
    []
  );

  const saveInterviewSession = useCallback((session: SavedInterviewSession) => {
    setState((prev) => {
      const idx = prev.interviewSessions.findIndex((s) => s.id === session.id);
      const next = [...prev.interviewSessions];
      if (idx >= 0) {
        next[idx] = session;
      } else {
        next.unshift(session);
      }
      return {
        ...prev,
        interviewSessions: next,
        lastStudiedAt: new Date().toISOString(),
      };
    });
  }, []);

  const deleteInterviewSession = useCallback((sessionId: string) => {
    setState((prev) => ({
      ...prev,
      interviewSessions: prev.interviewSessions.filter((s) => s.id !== sessionId),
    }));
  }, []);

  const updateAISettings = useCallback((patch: Partial<OllamaSettings>) => {
    setState((prev) => ({
      ...prev,
      aiSettings: {
        ...prev.aiSettings,
        ...patch,
      },
    }));
  }, []);

  const addAIProgressReport = useCallback((report: AIProgressReport) => {
    setState((prev) => ({
      ...prev,
      aiProgressReports: [report, ...prev.aiProgressReports].slice(0, 30),
    }));
  }, []);

  const deleteAIProgressReport = useCallback((reportId: string) => {
    setState((prev) => ({
      ...prev,
      aiProgressReports: prev.aiProgressReports.filter((r) => r.id !== reportId),
    }));
  }, []);

  const exportBackup = useCallback((): string => {
    const payload: AppBackupData = {
      version: 2,
      exportedAt: new Date().toISOString(),
      chapterStatus: state.chapterStatus,
      notes: state.notes,
      bookmarks: state.bookmarks,
      flashcardStatus: state.flashcardStatus,
      quizHistory: state.quizHistory,
      interviewSessions: state.interviewSessions,
      theme: state.theme,
      // Strip private Gemini API key from exported backup JSON for safety
      aiSettings: {
        ...state.aiSettings,
        geminiApiKey: '',
      },
      aiProgressReports: state.aiProgressReports,
      lastStudiedAt: state.lastStudiedAt,
    };
    return JSON.stringify(payload, null, 2);
  }, [state]);

  const importBackup = useCallback((jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<AppBackupData>;
      if (typeof parsed !== 'object' || parsed === null) {
        return { ok: false, error: 'Định dạng JSON không hợp lệ.' };
      }
      setState((prev) => ({
        chapterStatus: parsed.chapterStatus ?? prev.chapterStatus,
        notes: parsed.notes ?? prev.notes,
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : prev.bookmarks,
        flashcardStatus: parsed.flashcardStatus ?? prev.flashcardStatus,
        quizHistory: Array.isArray(parsed.quizHistory)
          ? parsed.quizHistory
          : prev.quizHistory,
        interviewSessions: Array.isArray(parsed.interviewSessions)
          ? parsed.interviewSessions
          : prev.interviewSessions,
        theme: parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : prev.theme,
        themeVersion: 2,
        aiSettings: parsed.aiSettings
          ? { ...prev.aiSettings, ...parsed.aiSettings }
          : prev.aiSettings,
        aiProgressReports: Array.isArray(parsed.aiProgressReports)
          ? parsed.aiProgressReports
          : prev.aiProgressReports,
        lastStudiedAt: parsed.lastStudiedAt ?? prev.lastStudiedAt,
      }));
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Không thể phân tích file JSON.',
      };
    }
  }, []);

  const resetAllProgress = useCallback(() => {
    setState((prev) => ({
      ...DEFAULT_STATE,
      theme: prev.theme,
      aiSettings: prev.aiSettings,
    }));
  }, []);

  return {
    state,
    toggleTheme,
    setChapterStatus,
    setChapterNote,
    toggleBookmark,
    setFlashcardStatus,
    addQuizResult,
    saveInterviewSession,
    deleteInterviewSession,
    updateAISettings,
    addAIProgressReport,
    deleteAIProgressReport,
    exportBackup,
    importBackup,
    resetAllProgress,
  };
}
