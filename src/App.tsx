import React, { useCallback, useEffect, useState } from 'react';
import { Sidebar, MainView } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { CommandPalette } from './components/layout/CommandPalette';
import { DashboardView } from './components/dashboard/DashboardView';
import { ChapterReader } from './components/reader/ChapterReader';
import { LabsHub } from './components/labs/LabsHub';
import { MockInterviewMode } from './components/interview/MockInterviewMode';
import { FlashcardsView } from './components/review/FlashcardsView';
import { AISettingsModal, OllamaConnectionState } from './components/ai/AISettingsModal';
import { StudyChatbotWidget } from './components/ai/StudyChatbotWidget';
import { CHAPTERS, getChapterById } from './data/chapters';
import { FLASHCARDS } from './data/flashcards';
import { useAppStore } from './hooks/useAppStore';
import { checkOllamaAndFetchModels, pickRecommendedModel } from './services/ollama';
import { LabId, StudyContextSnapshot } from './types';

export function App() {
  const {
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
  } = useAppStore();

  const [activeView, setActiveView] = useState<MainView>('dashboard');
  const [activeChapterId, setActiveChapterId] = useState<number>(1);
  const [activeLab, setActiveLab] = useState<LabId>('zero-to-millions');
  const [interviewChapterId, setInterviewChapterId] = useState<number | undefined>(8);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  // Ollama connection state
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);
  const [ollamaState, setOllamaState] = useState<OllamaConnectionState>('idle');
  const [ollamaError, setOllamaError] = useState<string | null>(null);

  // Quiet non-blocking Ollama health-check & model auto-discovery on startup
  useEffect(() => {
    let cancelled = false;
    async function probeOllama() {
      setOllamaState('checking');
      const res = await checkOllamaAndFetchModels(state.aiSettings, 8_000);
      if (cancelled) return;
      if (res.ok) {
        const names = res.models.map((m) => m.name);
        const nextSelected = pickRecommendedModel(names, state.aiSettings.selectedModel);
        updateAISettings({
          availableModels: names,
          selectedModel: nextSelected,
        });
        setOllamaState('online');
        setOllamaError(null);
      } else {
        setOllamaState('offline');
        setOllamaError(res.error ?? null);
      }
    }
    probeOllama();
    return () => {
      cancelled = true;
    };
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeChapter = getChapterById(activeChapterId) ?? getChapterById(1)!;

  const openChapter = useCallback((chapterId: number) => {
    const clamped = Math.max(1, Math.min(16, chapterId));
    setActiveChapterId(clamped);
    setActiveView('chapter');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openLab = useCallback((labId: LabId) => {
    setActiveLab(labId);
    setActiveView('labs');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openInterview = useCallback((chapterId?: number) => {
    if (chapterId) setInterviewChapterId(chapterId);
    setActiveView('interview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Global keyboard shortcuts: Cmd/Ctrl+K & Left/Right arrows
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      const isEditing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (isEditing || commandOpen || aiSettingsOpen) return;

      if (activeView === 'chapter') {
        if (e.key === 'ArrowLeft' && activeChapterId > 1) {
          e.preventDefault();
          openChapter(activeChapterId - 1);
        } else if (e.key === 'ArrowRight' && activeChapterId < 16) {
          e.preventDefault();
          openChapter(activeChapterId + 1);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeView, activeChapterId, commandOpen, aiSettingsOpen, openChapter]);

  const partLabel =
    activeChapter.partId === 'part-1'
      ? 'Part 01'
      : activeChapter.partId === 'part-2'
      ? 'Part 02'
      : 'Part 03';

  const breadcrumb =
    activeView === 'dashboard'
      ? 'Index / Overview'
      : activeView === 'chapter'
      ? `${partLabel} / Chapter ${String(activeChapter.id).padStart(2, '0')} — ${activeChapter.title}`
      : activeView === 'labs'
      ? 'Interactive Labs / Simulators'
      : activeView === 'interview'
      ? 'Mock Interview / 45-Minute Mode'
      : 'Review / Flashcards & Quiz';

  const masteredCount = CHAPTERS.filter((c) => state.chapterStatus[c.id] === 'mastered').length;
  const inProgressCount = CHAPTERS.filter((c) => state.chapterStatus[c.id] === 'in_progress').length;
  const weakFlashcardsCount = FLASHCARDS.filter(
    (c) => state.flashcardStatus[c.id] === 'needs_review'
  ).length;

  const studyContext: StudyContextSnapshot = {
    view: activeView,
    chapterId: activeView === 'chapter' ? activeChapter.id : undefined,
    labId: activeView === 'labs' ? activeLab : undefined,
    interviewChapterId: activeView === 'interview' ? interviewChapterId : undefined,
    note: activeView === 'chapter' ? state.notes[activeChapter.id] ?? '' : undefined,
    chapterStatus:
      activeView === 'chapter' ? state.chapterStatus[activeChapter.id] ?? 'not_started' : undefined,
    masteredCount,
    inProgressCount,
    weakFlashcardsCount,
  };

  const hasGeminiKey = Boolean(state.aiSettings.geminiApiKey?.trim());
  const geminiInCooldown =
    hasGeminiKey && (state.aiSettings.geminiCooldownUntil ?? 0) > Date.now();
  const topbarAiLabel = hasGeminiKey
    ? geminiInCooldown
      ? `Ollama (Dự phòng)`
      : `Gemini · ${(state.aiSettings.geminiModel || '4-hydrogen').replace(/^gemini-/, '')}`
    : state.aiSettings.selectedModel || 'Ollama Online';

  return (
    <div className="min-h-screen flex bg-white dark:bg-[#1c1e21] text-[#444444] dark:text-[#d8dce0]">
      <Sidebar
        activeView={activeView}
        activeChapterId={activeChapterId}
        chapterStatus={state.chapterStatus}
        bookmarks={state.bookmarks}
        onSelectView={(v) => {
          setActiveView(v);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectChapter={openChapter}
        onOpenCommandPalette={() => setCommandOpen(true)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          breadcrumb={breadcrumb}
          theme={state.theme}
          onToggleTheme={toggleTheme}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onExportBackup={exportBackup}
          onImportBackup={importBackup}
          onResetAll={resetAllProgress}
          ollamaState={hasGeminiKey && !geminiInCooldown ? 'online' : ollamaState}
          selectedModel={topbarAiLabel}
          onOpenAISettings={() => setAiSettingsOpen(true)}
        />

        <main className="flex-1">
          {activeView === 'dashboard' && (
            <DashboardView
              chapterStatus={state.chapterStatus}
              bookmarks={state.bookmarks}
              flashcardStatus={state.flashcardStatus}
              interviewSessions={state.interviewSessions}
              quizHistory={state.quizHistory}
              lastStudiedAt={state.lastStudiedAt}
              aiSettings={state.aiSettings}
              ollamaState={ollamaState}
              aiProgressReports={state.aiProgressReports}
              onSaveProgressReport={addAIProgressReport}
              onDeleteProgressReport={deleteAIProgressReport}
              onOpenAISettings={() => setAiSettingsOpen(true)}
              onOpenChapter={openChapter}
              onOpenLab={openLab}
              onOpenInterview={openInterview}
              onOpenFlashcards={() => setActiveView('flashcards')}
            />
          )}

          {activeView === 'chapter' && (
            <ChapterReader
              chapter={activeChapter}
              status={state.chapterStatus[activeChapter.id] ?? 'not_started'}
              onStatusChange={(st) => setChapterStatus(activeChapter.id, st)}
              note={state.notes[activeChapter.id] ?? ''}
              onNoteChange={(note) => setChapterNote(activeChapter.id, note)}
              bookmarked={state.bookmarks.includes(activeChapter.id)}
              onToggleBookmark={() => toggleBookmark(activeChapter.id)}
              onOpenLab={openLab}
              onStartInterview={(chId) => openInterview(chId)}
              onNavigateChapter={openChapter}
              onOpenCommandPalette={() => setCommandOpen(true)}
              aiSettings={state.aiSettings}
              onUpdateAISettings={updateAISettings}
              onOpenAISettings={() => setAiSettingsOpen(true)}
              theme={state.theme}
            />
          )}

          {activeView === 'labs' && (
            <LabsHub activeLab={activeLab} onSelectLab={setActiveLab} theme={state.theme} />
          )}

          {activeView === 'interview' && (
            <MockInterviewMode
              initialChapterId={interviewChapterId}
              savedSessions={state.interviewSessions}
              onSaveSession={saveInterviewSession}
              onDeleteSession={deleteInterviewSession}
              aiSettings={state.aiSettings}
              onOpenAISettings={() => setAiSettingsOpen(true)}
              theme={state.theme}
            />
          )}

          {activeView === 'flashcards' && (
            <FlashcardsView
              cardStatus={state.flashcardStatus}
              onSetCardStatus={setFlashcardStatus}
              onSaveQuizResult={addQuizResult}
              quizHistory={state.quizHistory}
            />
          )}
        </main>
      </div>

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onOpenChapter={openChapter}
        onOpenLab={openLab}
        onOpenView={(v) => {
          setActiveView(v);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <AISettingsModal
        open={aiSettingsOpen}
        onClose={() => setAiSettingsOpen(false)}
        settings={state.aiSettings}
        connectionState={ollamaState}
        connectionError={ollamaError}
        onUpdateSettings={updateAISettings}
        onConnectionResult={(st, err) => {
          setOllamaState(st);
          setOllamaError(err);
        }}
      />

      <StudyChatbotWidget
        studyContext={studyContext}
        aiSettings={state.aiSettings}
        onUpdateAISettings={updateAISettings}
        onOpenAISettings={() => setAiSettingsOpen(true)}
      />
    </div>
  );
}

export default App;
