import React, { useRef, useState } from 'react';
import { Sparkles, Square, History, Trash2, Settings2 } from 'lucide-react';
import { CHAPTERS } from '../../data/chapters';
import { FLASHCARDS } from '../../data/flashcards';
import {
  AIProgressReport,
  ChapterStatus,
  FlashcardReviewStatus,
  OllamaSettings,
  SavedInterviewSession,
} from '../../types';
import { streamOllamaChat, VIETNAMESE_COACH_SYSTEM_SUFFIX } from '../../services/ollama';
import { MarkdownRenderer } from '../common/MarkdownRenderer';
import { OllamaConnectionState } from './AISettingsModal';

interface AIProgressAnalystProps {
  chapterStatus: Record<number, ChapterStatus>;
  flashcardStatus: Record<string, FlashcardReviewStatus>;
  interviewSessions: SavedInterviewSession[];
  quizHistory: { date: string; score: number; total: number; chapterFilter: number | 'all' }[];
  lastStudiedAt?: string;
  aiSettings: OllamaSettings;
  connectionState: OllamaConnectionState;
  reports: AIProgressReport[];
  onSaveReport: (report: AIProgressReport) => void;
  onDeleteReport: (id: string) => void;
  onOpenAISettings: () => void;
}

export const AIProgressAnalyst: React.FC<AIProgressAnalystProps> = ({
  chapterStatus,
  flashcardStatus,
  interviewSessions,
  quizHistory,
  lastStudiedAt,
  aiSettings,
  connectionState,
  reports,
  onSaveReport,
  onDeleteReport,
  onOpenAISettings,
}) => {
  const [isStreaming, setIsStreaming] = useState(false);
  const [liveOutput, setLiveOutput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const displayedReport = selectedReportId
    ? reports.find((r) => r.id === selectedReportId) ?? reports[0]
    : reports[0];

  const handleAnalyze = async () => {
    setError(null);
    if (!aiSettings.selectedModel) {
      setError('Chưa chọn model Ollama. Hãy mở AI Settings để kiểm tra kết nối và chọn model.');
      return;
    }

    const chaptersSummary = CHAPTERS.map((ch) => ({
      ch: ch.id,
      part: ch.partId,
      title: ch.title,
      status: chapterStatus[ch.id] ?? 'not_started',
      hasLab: Boolean(ch.linkedLab),
    }));

    const weakCards = FLASHCARDS.filter((c) => flashcardStatus[c.id] === 'needs_review').map((c) => ({
      ch: c.chapterId,
      question: c.question,
    }));

    const masteredCount = chaptersSummary.filter((c) => c.status === 'mastered').length;
    const inProgressCount = chaptersSummary.filter((c) => c.status === 'in_progress').length;

    const telemetry = {
      generatedAt: new Date().toISOString(),
      lastStudiedAt: lastStudiedAt ?? 'Chưa có hoạt động gần đây',
      summaryCounts: {
        totalChapters: CHAPTERS.length,
        mastered: masteredCount,
        inProgress: inProgressCount,
        notStarted: CHAPTERS.length - masteredCount - inProgressCount,
        weakFlashcardsCount: weakCards.length,
        knownFlashcardsCount: FLASHCARDS.filter((c) => flashcardStatus[c.id] === 'known').length,
        totalFlashcards: FLASHCARDS.length,
        mockInterviewsCompleted: interviewSessions.length,
      },
      chapters: chaptersSummary,
      weakFlashcards: weakCards.slice(0, 12),
      recentMockInterviews: interviewSessions.slice(0, 6).map((s) => ({
        chapterId: s.chapterId,
        title: s.chapterTitle,
        date: s.createdAt,
        selfScore: s.selfScore,
        hasAIGrade: Boolean(s.aiFeedback),
        aiFeedbackExcerpt: s.aiFeedback ? s.aiFeedback.slice(0, 350) : undefined,
      })),
      recentQuizzes: quizHistory.slice(0, 5),
    };

    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);
    setLiveOutput('');
    setSelectedReportId(null);

    try {
      const finalContent = await streamOllamaChat({
        settings: aiSettings,
        signal: controller.signal,
        timeoutMs: 60_000,
        messages: [
          {
            role: 'system',
            content: `Bạn là Senior System Design Coach chuyên luyện phỏng vấn theo cuốn sách "System Design Interview: An Insider's Guide (2nd Edition)" của Alex Xu.
Hãy phân tích JSON tiến độ học tập dưới đây và trả về báo cáo có đúng 3 mục rõ ràng bằng Markdown:

## 1. Đánh giá hiện tại
- Ước lượng mức độ sẵn sàng phỏng vấn (%) dựa trên dữ liệu thực tế và nhận xét ngắn gọn, khách quan.

## 2. Lỗ hổng kiến thức
- Chỉ rõ các mảng nền tảng hoặc hệ thống phân tán đang thiếu/yếu (ví dụ: đã học chương Real-world nhưng chưa nắm Consistent Hashing, Back-of-the-Envelope hay Rate Limiter; hoặc các flashcard yếu).

## 3. Kế hoạch phiên học tiếp theo
- Đề xuất cụ thể: **1 chương nên học tiếp** + **1 phòng Lab nên thực hành** (trong số Ch 1 Zero-to-Millions, Ch 2 Estimation Calc, Ch 4 Rate Limiter, Ch 5 Consistent Hashing, Ch 7 Snowflake) + **1 bài Mock Interview** cụ thể (Ch 4–15) kèm lý do ngắn gọn.

${VIETNAMESE_COACH_SYSTEM_SUFFIX}`,
          },
          {
            role: 'user',
            content: `Đây là dữ liệu tiến độ học tập hiện tại của tôi:\n\`\`\`json\n${JSON.stringify(telemetry, null, 2)}\n\`\`\``,
          },
        ],
        onChunk: (full) => setLiveOutput(full),
      });

      if (finalContent.trim()) {
        const saved: AIProgressReport = {
          id: `rep_${Date.now()}`,
          createdAt: new Date().toISOString(),
          model: aiSettings.selectedModel,
          content: finalContent,
          snapshot: {
            mastered: masteredCount,
            inProgress: inProgressCount,
            weakCards: weakCards.length,
            mockCount: interviewSessions.length,
          },
        };
        onSaveReport(saved);
        setSelectedReportId(saved.id);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        // User stopped generation manually
      } else {
        setError(err instanceof Error ? err.message : 'Lỗi khi gọi Ollama API.');
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const activeContent = isStreaming ? liveOutput : displayedReport?.content ?? '';

  return (
    <section className="rounded border border-[#eeeeee] dark:border-[#34383f] bg-white dark:bg-[#25282c] overflow-hidden">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#ecf0f1] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#22252a]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#fef5f4] text-[#e74c3c] border border-[#f5c6c1] dark:bg-[#e74c3c]/15 dark:border-[#e74c3c]/30 shrink-0">
            AI COACH
          </span>
          <h2 className="text-[16px] font-bold text-[#212529] dark:text-white truncate">
            Phân tích tiến độ học tập bằng AI
          </h2>
          <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[11px] text-[#7f8c8d]">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                connectionState === 'online'
                  ? 'bg-[#2ecc71]'
                  : connectionState === 'offline'
                  ? 'bg-[#e74c3c]'
                  : 'bg-[#bdc3c7]'
              }`}
            />
            {aiSettings.selectedModel || 'Chưa chọn model'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {reports.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory((s) => !s)}
              className="h-8 px-2.5 rounded border border-[#e5e5e5] dark:border-[#34383f] bg-white dark:bg-[#1c1e21] hover:border-[#ea6153] text-xs font-bold text-[#444444] dark:text-[#d8dce0] inline-flex items-center gap-1.5 font-mono tabular-nums"
            >
              <History className="w-3.5 h-3.5" /> Lịch sử ({reports.length})
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAISettings}
            title="Cấu hình Ollama"
            className="h-8 px-2.5 rounded border border-[#e5e5e5] dark:border-[#34383f] bg-white dark:bg-[#1c1e21] hover:border-[#ea6153] text-xs text-[#7f8c8d] hover:text-[#e74c3c] inline-flex items-center"
          >
            <Settings2 className="w-3.5 h-3.5" />
          </button>

          {isStreaming ? (
            <button
              key="btn-stop-progress"
              type="button"
              onClick={handleStop}
              className="h-8 px-3.5 rounded bg-[#aa0000] hover:bg-[#880000] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Square className="w-3 h-3 fill-current" /> Dừng (Stop)
            </button>
          ) : (
            <button
              key="btn-start-progress"
              type="button"
              onClick={handleAnalyze}
              className="h-8 px-4 rounded bg-[#e74c3c] hover:bg-[#d63d2d] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" /> Phân tích tiến độ học tập
            </button>
          )}
        </div>
      </div>

      {/* History Drawer Strip */}
      {showHistory && reports.length > 0 && (
        <div className="border-b border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] px-4 py-2.5 space-y-1.5">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad]">
            Các lần AI đánh giá trước đó
          </div>
          <div className="flex flex-wrap gap-1.5">
            {reports.map((rep) => {
              const active = displayedReport?.id === rep.id && !isStreaming;
              return (
                <div
                  key={rep.id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-mono ${
                    active
                      ? 'border-[#e74c3c] bg-[#fef5f4] dark:bg-[#e74c3c]/20 text-[#e74c3c] dark:text-[#fef5f4]'
                      : 'border-[#eeeeee] dark:border-[#34383f] bg-white dark:bg-[#25282c] text-[#555555] dark:text-[#ced4da]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedReportId(rep.id)}
                    className="tabular-nums hover:underline"
                  >
                    {new Date(rep.createdAt).toLocaleString('vi-VN', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    · {rep.snapshot.mastered}/16
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteReport(rep.id)}
                    className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                    title="Xóa báo cáo này"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Body */}
      <div className="p-4 sm:p-5">
        {error && (
          <div className="mb-3 pl-3.5 pr-3.5 py-2.5 rounded-r-md border border-rose-200 dark:border-rose-900/60 border-l-[3px] border-l-rose-500 bg-rose-50/70 dark:bg-rose-950/35 text-xs text-rose-800 dark:text-rose-200 flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <button
              type="button"
              onClick={onOpenAISettings}
              className="font-semibold underline text-rose-900 dark:text-rose-100"
            >
              Mở AI Settings
            </button>
          </div>
        )}

        {activeContent || isStreaming ? (
          <div className="space-y-3">
            {!isStreaming && displayedReport && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#eeeeee] dark:border-[#34383f] font-mono text-[11px] text-[#7f8c8d] dark:text-[#9aa3ad] tabular-nums">
                <span>
                  Đánh giá lúc {new Date(displayedReport.createdAt).toLocaleString('vi-VN')} · Model:{' '}
                  <strong className="text-[#444444] dark:text-[#e5e7eb]">{displayedReport.model}</strong>
                </span>
                <span>
                  Snapshot: {displayedReport.snapshot.mastered}/16 mastered · {displayedReport.snapshot.weakCards} weak cards · {displayedReport.snapshot.mockCount} mocks
                </span>
              </div>
            )}
            <MarkdownRenderer content={activeContent} streaming={isStreaming} />
          </div>
        ) : (
          <div className="text-[13.5px] text-[#555555] dark:text-[#9aa3ad] leading-relaxed">
            Bấm <strong className="text-[#212529] dark:text-white">&ldquo;Phân tích tiến độ học tập&rdquo;</strong> để AI System Design Coach tổng hợp trạng thái 16 chương, thẻ Flashcard yếu và lịch sử Mock Interview của bạn, chỉ ra lỗ hổng kiến thức và đề xuất kế hoạch phiên học kế tiếp.
          </div>
        )}
      </div>
    </section>
  );
};
