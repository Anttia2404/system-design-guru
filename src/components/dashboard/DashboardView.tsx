import React from 'react';
import { CHAPTERS, PARTS, getChaptersByPart } from '../../data/chapters';
import { FLASHCARDS } from '../../data/flashcards';
import {
  AIProgressReport,
  ChapterStatus,
  FlashcardReviewStatus,
  LabId,
  OllamaSettings,
  SavedInterviewSession,
} from '../../types';
import { AIProgressAnalyst } from '../ai/AIProgressAnalyst';
import { OllamaConnectionState } from '../ai/AISettingsModal';
import { ChapterCardIcon } from '../visuals/ChapterCardIcons';

interface DashboardViewProps {
  chapterStatus: Record<number, ChapterStatus>;
  bookmarks: number[];
  flashcardStatus: Record<string, FlashcardReviewStatus>;
  interviewSessions: SavedInterviewSession[];
  quizHistory: { date: string; score: number; total: number; chapterFilter: number | 'all' }[];
  lastStudiedAt?: string;
  aiSettings: OllamaSettings;
  ollamaState: OllamaConnectionState;
  aiProgressReports: AIProgressReport[];
  onSaveProgressReport: (report: AIProgressReport) => void;
  onDeleteProgressReport: (id: string) => void;
  onOpenAISettings: () => void;
  onOpenChapter: (chapterId: number) => void;
  onOpenLab: (labId: LabId) => void;
  onOpenInterview: (chapterId?: number) => void;
  onOpenFlashcards: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  chapterStatus,
  bookmarks,
  flashcardStatus,
  interviewSessions,
  quizHistory,
  lastStudiedAt,
  aiSettings,
  ollamaState,
  aiProgressReports,
  onSaveProgressReport,
  onDeleteProgressReport,
  onOpenAISettings,
  onOpenChapter,
  onOpenLab,
  onOpenInterview,
  onOpenFlashcards,
}) => {
  const masteredCount = CHAPTERS.filter((c) => chapterStatus[c.id] === 'mastered').length;
  const inProgressCount = CHAPTERS.filter((c) => chapterStatus[c.id] === 'in_progress').length;
  const progressPct = Math.round(((masteredCount + inProgressCount * 0.4) / CHAPTERS.length) * 100);
  const knownCards = FLASHCARDS.filter((c) => flashcardStatus[c.id] === 'known').length;

  return (
    <div className="min-h-full flex flex-col">
      {/* Main Catalog Container (Refactoring.Guru max-w-[1160px] airy white canvas) */}
      <div className="flex-1 max-w-[1160px] w-full mx-auto px-5 sm:px-10 py-10 space-y-12">
        {/* Book-Style Editorial Intro Header */}
        <header className="space-y-4 pb-8 border-b border-[#ecf0f1] dark:border-[#2e3238]">
          <div className="text-[13px] text-[#999999]">
            System Design Interview · Alex Xu (2nd Edition)
          </div>
          <h1 className="text-[36px] sm:text-[48px] font-bold leading-[1.12] text-[#212529] dark:text-white">
            Danh mục System Design
          </h1>
          <p className="text-[17px] leading-[1.65] text-[#444444] dark:text-[#ced4da] max-w-[700px]">
            Học thiết kế hệ thống phân tán qua <strong>16 chương trực quan</strong> có hình minh họa đời thường, sơ đồ kiến trúc, 5 phòng Lab mô phỏng và chế độ luyện phỏng vấn 45 phút cùng AI Coach.
          </p>

          {/* Compact Book Actions & Progress Strip */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenChapter(1)}
                className="px-5 py-2.5 rounded bg-[#e74c3c] hover:bg-[#d63d2d] text-white text-[15px] font-bold transition-colors duration-150"
              >
                Bắt đầu đọc Chương 01 →
              </button>
              <button
                type="button"
                onClick={() => onOpenInterview(8)}
                className="px-4 py-2.5 rounded bg-[#d12345] hover:bg-[#b81d3b] text-white text-[14px] font-bold transition-colors duration-150"
              >
                Luyện Mock 45 phút
              </button>
              <button
                type="button"
                onClick={onOpenFlashcards}
                className="px-4 py-2.5 rounded border border-[#e5e5e5] dark:border-[#34383f] hover:border-[#ea6153] text-[14px] font-bold text-[#444444] dark:text-[#d8dce0] transition-colors duration-150"
              >
                Flashcards ({knownCards}/{FLASHCARDS.length})
              </button>
            </div>

            {/* Clean inline progress meter */}
            <div className="w-full sm:w-56 space-y-1">
              <div className="flex justify-between text-xs text-[#7f8c8d] tabular-nums">
                <span>Tiến độ hoàn thành</span>
                <strong className="text-[#212529] dark:text-white">
                  {masteredCount}/16 ({progressPct}%)
                </strong>
              </div>
              <div className="h-1.5 w-full bg-[#ecf0f1] dark:bg-[#2e3238] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#e74c3c] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>
        </header>

        {/* 3-Part Illustrated Refactoring.Guru Pattern Catalog */}
        <div className="space-y-12">
          {PARTS.map((part, partIndex) => {
            const chapters = getChaptersByPart(part.id);
            return (
              <section key={part.id} className="space-y-5">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#e74c3c]">
                    Phần {partIndex + 1} · {part.englishTitle}
                  </div>
                  <h2 className="text-[26px] sm:text-[30px] font-bold leading-tight text-[#212529] dark:text-white">
                    {part.title.replace(/^Phần \d+:\s*/, '')}
                  </h2>
                  <p className="text-[15px] text-[#7f8c8d] dark:text-[#9aa3ad] max-w-[680px]">
                    {part.description}
                  </p>
                </div>

                {/* Authentic .patterns-catalog Grid (.pattern-card: white bg, #f0f0f0 border, #ea6153 hover, NO shadow/lift!) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {chapters.map((ch) => {
                    const st = chapterStatus[ch.id] ?? 'not_started';
                    const isBookmarked = bookmarks.includes(ch.id);

                    return (
                      <div
                        key={ch.id}
                        onClick={() => onOpenChapter(ch.id)}
                        className="group cursor-pointer rounded bg-white dark:bg-[#25282c] border border-[#eeeeee] dark:border-[#34383f] hover:border-[#ea6153] dark:hover:border-[#ea6153] p-4 flex flex-col justify-between min-h-[212px] transition-colors duration-150"
                      >
                        <div>
                          {/* Top tiny chapter number + status dot */}
                          <div className="flex items-center justify-between text-[11px] font-mono text-[#999999] mb-2">
                            <span className="tabular-nums">CH {String(ch.id).padStart(2, '0')}</span>
                            <div className="flex items-center gap-1.5">
                              {isBookmarked && <span className="text-[#e74c3c]">★</span>}
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  st === 'mastered'
                                    ? 'bg-[#45670d] dark:bg-emerald-400'
                                    : st === 'in_progress'
                                    ? 'bg-[#f39c12]'
                                    : 'bg-[#e0e0e0] dark:bg-[#495057]'
                                }`}
                                title={
                                  st === 'mastered'
                                    ? 'Đã nắm vững'
                                    : st === 'in_progress'
                                    ? 'Đang học'
                                    : 'Chưa học'
                                }
                              />
                            </div>
                          </div>

                          {/* Centered Refactoring.Guru-style Illustration */}
                          <div className="flex items-center justify-center py-1 text-[#555555] dark:text-[#adb5bd]">
                            <ChapterCardIcon chapterId={ch.id} />
                          </div>

                          {/* Bold Centered Card Title (#212529) */}
                          <h3 className="text-[16px] font-bold text-[#212529] dark:text-white text-center leading-snug mt-2 group-hover:text-[#e74c3c] transition-colors duration-150">
                            {ch.title}
                          </h3>
                          <p className="text-[12.5px] text-[#7f8c8d] dark:text-[#9aa3ad] text-center mt-1 line-clamp-2 leading-snug">
                            {ch.vietnameseTitle}
                          </p>
                        </div>

                        {/* Subtle bottom Lab / Mock quick links */}
                        {(ch.linkedLab || ch.interviewEligible) && (
                          <div
                            className="mt-3 pt-2 border-t border-[#f5f5f5] dark:border-[#30343a] flex items-center justify-center gap-4 text-[12px]"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {ch.linkedLab && (
                              <button
                                type="button"
                                onClick={() => onOpenLab(ch.linkedLab!)}
                                className="rg-link text-[12px]"
                              >
                                Mở Lab
                              </button>
                            )}
                            {ch.interviewEligible && (
                              <button
                                type="button"
                                onClick={() => onOpenInterview(ch.id)}
                                className="text-[#7f8c8d] hover:text-[#e74c3c] font-bold transition-colors"
                              >
                                Mock 45p
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* AI Study Coach Section (Styled cleanly in Refactoring.Guru editorial frame) */}
        <div className="pt-4">
          <AIProgressAnalyst
            chapterStatus={chapterStatus}
            flashcardStatus={flashcardStatus}
            interviewSessions={interviewSessions}
            quizHistory={quizHistory}
            lastStudiedAt={lastStudiedAt}
            aiSettings={aiSettings}
            connectionState={ollamaState}
            reports={aiProgressReports}
            onSaveReport={onSaveProgressReport}
            onDeleteReport={onDeleteProgressReport}
            onOpenAISettings={onOpenAISettings}
          />
        </div>
      </div>

      {/* Classic Refactoring.Guru Two-Tone Book Footer (#e9ecef / #dee2e6) */}
      <footer className="mt-12 border-t border-[#ecf0f1] dark:border-[#2e3238]">
        <div className="bg-[#e9ecef] dark:bg-[#22252a] px-6 sm:px-10 py-5 text-xs text-[#6c757d] dark:text-[#9aa3ad] flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>System Design Guru</strong> · Học &amp; Luyện phỏng vấn dựa trên Alex Xu (2nd Edition)
          </span>
          <span>100% Offline-first · LocalStorage + Ollama AI Coach</span>
        </div>
        <div className="bg-[#dee2e6] dark:bg-[#191b1f] px-6 sm:px-10 py-2.5 text-[11px] text-[#6c757d] dark:text-[#8c959f] flex items-center justify-between">
          <span>Phím tắt: ⌘K tìm nhanh · ← / → chuyển chương</span>
          <span>16 Chapters · 5 Interactive Labs</span>
        </div>
      </footer>
    </div>
  );
};
