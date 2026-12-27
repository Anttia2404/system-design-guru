import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCw } from 'lucide-react';
import { FLASHCARDS } from '../../data/flashcards';
import { CHAPTERS } from '../../data/chapters';
import { FlashcardReviewStatus } from '../../types';
import { PART_COLORS, getPartIdForChapter } from '../../utils/partColors';

interface FlashcardsViewProps {
  cardStatus: Record<string, FlashcardReviewStatus>;
  onSetCardStatus: (cardId: string, status: FlashcardReviewStatus) => void;
  onSaveQuizResult: (score: number, total: number, filter: number | 'all') => void;
  quizHistory: {
    date: string;
    score: number;
    total: number;
    chapterFilter: number | 'all';
  }[];
}

function renderInline(text: string): React.ReactNode {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-100 dark:bg-[#1e2125] border border-[#eeeeee] dark:border-[#34383f] font-mono text-[0.85em] text-[#e74c3c] dark:text-[#ea6153]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#212529] dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  cardStatus,
  onSetCardStatus,
  onSaveQuizResult,
  quizHistory,
}) => {
  const [mode, setMode] = useState<'flashcards' | 'quiz'>('flashcards');
  const [chapterFilter, setChapterFilter] = useState<number | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'needs_review' | 'known'>('all');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const filteredCards = useMemo(() => {
    return FLASHCARDS.filter((c) => {
      if (chapterFilter !== 'all' && c.chapterId !== chapterFilter) return false;
      const st = cardStatus[c.id] ?? 'new';
      if (statusFilter === 'needs_review' && st !== 'needs_review') return false;
      if (statusFilter === 'known' && st !== 'known') return false;
      return true;
    });
  }, [chapterFilter, statusFilter, cardStatus]);

  const safeIdx = Math.min(currentIdx, Math.max(0, filteredCards.length - 1));
  const currentCard = filteredCards[safeIdx];

  const quizCards = useMemo(
    () =>
      FLASHCARDS.filter(
        (c) =>
          c.quizOptions &&
          c.correctOptionIndex !== undefined &&
          (chapterFilter === 'all' || c.chapterId === chapterFilter)
      ),
    [chapterFilter]
  );

  const needsReviewCount = FLASHCARDS.filter((c) => cardStatus[c.id] === 'needs_review').length;
  const knownCount = FLASHCARDS.filter((c) => cardStatus[c.id] === 'known').length;

  const handleNextCard = () => {
    setFlipped(false);
    setCurrentIdx((i) => (i + 1 >= filteredCards.length ? 0 : i + 1));
  };

  const handlePrevCard = () => {
    setFlipped(false);
    setCurrentIdx((i) => (i - 1 < 0 ? Math.max(0, filteredCards.length - 1) : i - 1));
  };

  const handleMarkAndNext = (st: FlashcardReviewStatus) => {
    if (!currentCard) return;
    onSetCardStatus(currentCard.id, st);
    handleNextCard();
  };

  const startQuiz = () => {
    setMode('quiz');
    setQuizIndex(0);
    setSelectedOption(null);
    setQuizScore(0);
    setQuizFinished(false);
  };

  const handleAnswerOption = (optIdx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(optIdx);
    const activeQ = quizCards[quizIndex];
    if (activeQ && optIdx === activeQ.correctOptionIndex) {
      setQuizScore((s) => s + 1);
      onSetCardStatus(activeQ.id, 'known');
    } else if (activeQ) {
      onSetCardStatus(activeQ.id, 'needs_review');
    }
  };

  const handleNextQuestion = () => {
    if (quizIndex + 1 >= quizCards.length) {
      setQuizFinished(true);
      onSaveQuizResult(quizScore, quizCards.length, chapterFilter);
    } else {
      setQuizIndex((i) => i + 1);
      setSelectedOption(null);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-8 space-y-6">
      <header className="space-y-1.5">
        <div className="text-xs font-bold uppercase tracking-wider text-[#e74c3c]">
          Ôn tập chủ động · {FLASHCARDS.length} Thẻ
        </div>
        <h1 className="text-[32px] sm:text-[40px] font-bold leading-tight text-[#212529] dark:text-white">
          Flashcards &amp; Quick Quiz
        </h1>
      </header>

      {/* Coral Underline Mode Tabs + Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ecf0f1] dark:border-[#34383f]">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setMode('flashcards')}
            className={`relative pb-3 text-[15px] font-bold transition-colors ${
              mode === 'flashcards'
                ? 'text-[#e74c3c]'
                : 'text-[#7f8c8d] hover:text-[#212529] dark:hover:text-white'
            }`}
          >
            Flashcards <span className="font-mono text-xs opacity-75 tabular-nums">({filteredCards.length})</span>
            {mode === 'flashcards' && (
              <span className="absolute left-0 right-0 -bottom-px h-[3px] bg-[#e74c3c]" />
            )}
          </button>
          <button
            type="button"
            onClick={startQuiz}
            className={`relative pb-3 text-[15px] font-bold transition-colors ${
              mode === 'quiz'
                ? 'text-[#e74c3c]'
                : 'text-[#7f8c8d] hover:text-[#212529] dark:hover:text-white'
            }`}
          >
            Quick Quiz <span className="font-mono text-xs opacity-75 tabular-nums">({quizCards.length})</span>
            {mode === 'quiz' && (
              <span className="absolute left-0 right-0 -bottom-px h-[3px] bg-[#e74c3c]" />
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pb-2">
          <select
            value={chapterFilter}
            onChange={(e) => {
              const val = e.target.value === 'all' ? 'all' : Number(e.target.value);
              setChapterFilter(val);
              setCurrentIdx(0);
              setFlipped(false);
              setQuizIndex(0);
              setSelectedOption(null);
              setQuizFinished(false);
            }}
            className="h-7 px-2 rounded-md border border-[#eeeeee] dark:border-[#3f444d] bg-white dark:bg-[#1e2125] text-xs text-slate-800 dark:text-[#e5e7eb]"
          >
            <option value="all">All Chapters</option>
            {CHAPTERS.filter((ch) => FLASHCARDS.some((f) => f.chapterId === ch.id)).map((ch) => (
              <option key={ch.id} value={ch.id}>
                Ch {String(ch.id).padStart(2, '0')}: {ch.title}
              </option>
            ))}
          </select>

          {mode === 'flashcards' && (
            <div className="inline-flex rounded-md border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] p-0.5 text-[11px] font-mono">
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setCurrentIdx(0);
                }}
                className={`px-2 py-0.5 rounded-sm ${
                  statusFilter === 'all'
                    ? 'bg-white dark:bg-slate-700 text-[#212529] dark:text-white font-semibold'
                    : 'text-[#7f8c8d] dark:text-[#9aa3ad]'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('needs_review');
                  setCurrentIdx(0);
                }}
                className={`px-2 py-0.5 rounded-sm tabular-nums ${
                  statusFilter === 'needs_review'
                    ? 'bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 font-semibold'
                    : 'text-[#7f8c8d] dark:text-[#9aa3ad]'
                }`}
              >
                Review ({needsReviewCount})
              </button>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('known');
                  setCurrentIdx(0);
                }}
                className={`px-2 py-0.5 rounded-sm tabular-nums ${
                  statusFilter === 'known'
                    ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-semibold'
                    : 'text-[#7f8c8d] dark:text-[#9aa3ad]'
                }`}
              >
                Known ({knownCount})
              </button>
            </div>
          )}
        </div>
      </div>

      {/* FLASHCARD VIEW */}
      {mode === 'flashcards' && (
        <>
          {filteredCards.length === 0 ? (
            <div className="rounded-lg border border-[#eeeeee] dark:border-[#34383f] py-12 text-center space-y-3">
              <p className="text-sm text-[#7f8c8d] dark:text-[#9aa3ad]">
                Không có thẻ nào khớp bộ lọc hiện tại.
              </p>
              <button
                type="button"
                onClick={() => {
                  setChapterFilter('all');
                  setStatusFilter('all');
                }}
                className="h-8 px-3 rounded-md bg-[#e74c3c] hover:bg-[#d63d2d] text-white text-xs font-medium"
              >
                Reset filter
              </button>
            </div>
          ) : (
            currentCard &&
            (() => {
              const partStyle = PART_COLORS[getPartIdForChapter(currentCard.chapterId)];
              return (
                <div className="space-y-4">
                  <div
                    onClick={() => setFlipped((f) => !f)}
                    className="cursor-pointer min-h-[280px] rounded border border-[#eeeeee] dark:border-[#34383f] hover:border-[#ea6153] bg-white dark:bg-[#25282c] p-6 sm:p-8 flex flex-col justify-between transition-colors duration-150 select-none"
                  >
                    <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider tabular-nums">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded border font-semibold ${partStyle.badge}`}>
                          CH {String(currentCard.chapterId).padStart(2, '0')}
                        </span>
                        <span className="text-[#7f8c8d] dark:text-[#9aa3ad]">{currentCard.category}</span>
                      </div>
                      <span className="text-[#7f8c8d] dark:text-[#9aa3ad]">
                        {safeIdx + 1} / {filteredCards.length}
                      </span>
                    </div>

                    <div className="my-6">
                      {!flipped ? (
                        <div className="space-y-2.5">
                          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#e74c3c] dark:text-[#ea6153]">
                            Question
                          </div>
                          <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-tight leading-[1.35] text-[#212529] dark:text-white">
                            {currentCard.question}
                          </h2>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                            Answer
                          </div>
                          <p className="text-[15px] leading-[1.75] text-slate-800 dark:text-[#e5e7eb]">
                            {renderInline(currentCard.answer)}
                          </p>
                          <div className="pl-3.5 pr-3.5 py-2.5 rounded-r-md border border-[#f5c6c1]/80 dark:border-blue-900/60 border-l-[3px] border-l-[#e74c3c] bg-[#fef5f4] dark:bg-[#3a2424]/45 font-mono text-xs text-[#444444] dark:text-[#ced4da]">
                            <span className="text-[#e74c3c] dark:text-[#ea6153] font-semibold uppercase mr-2">
                              Takeaway:
                            </span>
                            {currentCard.keyTakeaway}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#7f8c8d] dark:text-[#9aa3ad]">
                      <RotateCw className="w-3 h-3 text-[#e74c3c] dark:text-[#ea6153]" />
                      <span>{flipped ? 'Click to show question' : 'Click card to reveal answer'}</span>
                    </div>
                  </div>

                  {/* Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handlePrevCard}
                        className="h-8 px-3 rounded-md border border-[#eeeeee] dark:border-[#3f444d] bg-white dark:bg-[#1e2125] hover:border-[#ea6153] text-xs font-medium text-[#444444] dark:text-[#e5e7eb] inline-flex items-center gap-1 transition-colors duration-150"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" /> Prev
                      </button>
                      <button
                        type="button"
                        onClick={handleNextCard}
                        className="h-8 px-3 rounded-md border border-[#eeeeee] dark:border-[#3f444d] bg-white dark:bg-[#1e2125] hover:border-[#ea6153] text-xs font-medium text-[#444444] dark:text-[#e5e7eb] inline-flex items-center gap-1 transition-colors duration-150"
                      >
                        Next <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleMarkAndNext('needs_review')}
                        className="h-8 px-3 rounded-md border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/25 text-xs font-semibold transition-colors duration-150"
                      >
                        Needs Review
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMarkAndNext('known')}
                        className="h-8 px-3 rounded-md border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-xs font-semibold transition-colors duration-150"
                      >
                        Mark Known
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()
          )}
        </>
      )}

      {/* QUIZ VIEW */}
      {mode === 'quiz' && (
        <div className="rounded-lg border border-[#eeeeee] dark:border-[#34383f] bg-white dark:bg-[#1e2125] p-6">
          {quizCards.length === 0 ? (
            <p className="text-xs text-[#7f8c8d] dark:text-[#9aa3ad] text-center py-6">
              Chương này chưa có câu trắc nghiệm — hãy chọn All Chapters.
            </p>
          ) : quizFinished ? (
            <div className="py-6 space-y-3">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#e74c3c] dark:text-[#ea6153]">
                Quiz Complete
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-[#212529] dark:text-white font-mono tabular-nums">
                Score: <span className="text-emerald-600 dark:text-emerald-400">{quizScore}</span> / {quizCards.length}
              </h2>
              <p className="text-sm text-[#555555] dark:text-[#9aa3ad]">
                Các câu trả lời sai đã tự động đánh dấu &ldquo;Needs Review&rdquo; trong bộ Flashcards.
              </p>
              <button
                type="button"
                onClick={startQuiz}
                className="h-8 px-3.5 rounded-md bg-[#e74c3c] hover:bg-[#d63d2d] text-white text-xs font-medium"
              >
                Retry Quiz
              </button>
            </div>
          ) : (
            (() => {
              const q = quizCards[quizIndex];
              return (
                <div className="space-y-5">
                  <div className="flex items-center justify-between font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad] tabular-nums">
                    <span className="text-[#e74c3c] dark:text-[#ea6153]">
                      CH {String(q.chapterId).padStart(2, '0')} · Question {quizIndex + 1}/{quizCards.length}
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400">Score {quizScore}</span>
                  </div>

                  <h2 className="text-[18px] font-semibold tracking-tight text-[#212529] dark:text-white leading-snug">
                    {q.question}
                  </h2>

                  <div className="space-y-2">
                    {q.quizOptions?.map((opt, idx) => {
                      const answered = selectedOption !== null;
                      const isCorrect = idx === q.correctOptionIndex;
                      const isPicked = idx === selectedOption;
                      let cls =
                        'border-[#eeeeee] dark:border-[#34383f] bg-white dark:bg-[#25282c] hover:border-[#ea6153] text-slate-800 dark:text-[#e5e7eb]';
                      if (answered) {
                        if (isCorrect) {
                          cls =
                            'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 font-semibold';
                        } else if (isPicked) {
                          cls =
                            'border-rose-500 bg-rose-50 dark:bg-rose-500/15 text-rose-800 dark:text-rose-200';
                        } else {
                          cls = 'border-[#eeeeee] dark:border-[#34383f] opacity-45';
                        }
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={answered}
                          onClick={() => handleAnswerOption(idx)}
                          className={`w-full text-left px-3.5 py-2.5 rounded-md border text-[13.5px] transition-colors duration-150 ${cls}`}
                        >
                          <span className="font-mono text-xs mr-2.5 text-[#7f8c8d] dark:text-[#9aa3ad]">
                            {String.fromCharCode(65 + idx)}.
                          </span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {selectedOption !== null && (
                    <div className="space-y-3 pt-2 border-t border-[#eeeeee] dark:border-[#34383f]">
                      <p className="text-[13.5px] leading-relaxed text-[#444444] dark:text-[#ced4da] bg-[#fef5f4] dark:bg-[#3a2424]/40 border-l-[3px] border-l-[#e74c3c] pl-3.5 pr-3.5 py-2.5 rounded-r-md">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#e74c3c] dark:text-[#ea6153] mr-2">
                          Explanation
                        </span>
                        {renderInline(q.answer)}
                      </p>
                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="h-8 px-3.5 rounded-md bg-[#e74c3c] hover:bg-[#d63d2d] text-white text-xs font-medium"
                      >
                        {quizIndex + 1 >= quizCards.length ? 'View Score' : 'Next Question →'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* Recent Quiz Scores */}
      {quizHistory.length > 0 && (
        <div className="pt-2 space-y-2">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad]">
            Recent Quiz Runs
          </div>
          <div className="flex flex-wrap gap-2">
            {quizHistory.slice(0, 8).map((h, i) => (
              <span
                key={i}
                className="px-2.5 py-1 rounded-md border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] font-mono text-xs text-[#212529] dark:text-white tabular-nums"
              >
                <span className="font-semibold text-[#e74c3c] dark:text-[#ea6153]">
                  {h.score}/{h.total}
                </span>{' '}
                <span className="text-[#7f8c8d] dark:text-[#9aa3ad]">
                  ({new Date(h.date).toLocaleDateString('vi-VN')})
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
