import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  PanelRightOpen,
  X,
  ArrowLeft,
  ArrowRight,
  Target,
  Layers,
  Wrench,
  Flag,
  Lightbulb,
  BookOpen,
  Scale,
  Sparkles,
  Check,
  XCircle,
} from 'lucide-react';
import { Chapter, ChapterStatus, ChapterStepContent, LabId, OllamaSettings } from '../../types';
import { MermaidDiagram } from '../common/MermaidDiagram';
import { MarkdownNotes } from '../common/MarkdownNotes';
import { AIChapterTutorDrawer } from '../ai/AIChapterTutorDrawer';
import { ChapterVisual } from '../visuals/ChapterVisuals';
import { CHAPTER_ILLUSTRATIONS, ChapterCardIcon } from '../visuals/ChapterCardIcons';
import { ZeroToMillionsStepper } from '../labs/ZeroToMillionsStepper';
import { BackOfEnvelopeCalc } from '../labs/BackOfEnvelopeCalc';
import { RateLimiterPlayground } from '../labs/RateLimiterPlayground';
import { ConsistentHashingRing } from '../labs/ConsistentHashingRing';
import { SnowflakeInspector } from '../labs/SnowflakeInspector';

interface ChapterReaderProps {
  chapter: Chapter;
  status: ChapterStatus;
  onStatusChange: (status: ChapterStatus) => void;
  note: string;
  onNoteChange: (note: string) => void;
  bookmarked: boolean;
  onToggleBookmark: () => void;
  onOpenLab: (lab: LabId) => void;
  onStartInterview: (chapterId: number) => void;
  onNavigateChapter: (chapterId: number) => void;
  onOpenCommandPalette: () => void;
  aiSettings: OllamaSettings;
  onUpdateAISettings: (patch: Partial<OllamaSettings>) => void;
  onOpenAISettings: () => void;
  theme: 'light' | 'dark';
}

const STEP_META = [
  { key: 'step1' as const, id: 'step-1', num: '01', title: 'Phạm vi & Yêu cầu (Scope)', time: '3–10 phút', icon: Target },
  { key: 'step2' as const, id: 'step-2', num: '02', title: 'Thiết kế tổng thể (High-Level)', time: '10–15 phút', icon: Layers },
  { key: 'step3' as const, id: 'step-3', num: '03', title: 'Đào sâu cấu trúc (Deep Dive)', time: '10–25 phút', icon: Wrench },
  { key: 'step4' as const, id: 'step-4', num: '04', title: 'Tổng kết & Mở rộng (Wrap Up)', time: '3–5 phút', icon: Flag },
];

const PART_NAMES: Record<string, string> = {
  'part-1': 'Phần 1 · Nền tảng',
  'part-2': 'Phần 2 · Building Blocks',
  'part-3': 'Phần 3 · Hệ thống thực tế',
};

function renderInlineText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const inner = part.slice(2, -2);
      if (inner.includes('`')) {
        return (
          <strong key={idx} className="font-bold text-[#212529] dark:text-white">
            {renderInlineText(inner)}
          </strong>
        );
      }
      return (
        <strong key={idx} className="font-bold text-[#212529] dark:text-white">
          {inner}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={idx} className="rg-code mx-0.5">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function getColumnHeaderTone(colTitle: string): 'pro' | 'con' | 'neutral' {
  const s = colTitle.toLowerCase();
  if (/ưu điểm|nên làm|do’s|do's/.test(s)) return 'pro';
  if (/nhược điểm|tránh|don’ts|don'ts|lưu ý/.test(s)) return 'con';
  return 'neutral';
}

export const ChapterReader: React.FC<ChapterReaderProps> = ({
  chapter,
  status,
  onStatusChange,
  note,
  onNoteChange,
  bookmarked,
  onToggleBookmark,
  onStartInterview,
  onNavigateChapter,
  onOpenCommandPalette,
  aiSettings,
  onUpdateAISettings,
  onOpenAISettings,
  theme,
}) => {
  const [activeTab, setActiveTab] = useState<'lesson' | 'lab' | 'notes'>('lesson');
  const [notesDrawerOpen, setNotesDrawerOpen] = useState(false);
  const [aiTutorOpen, setAiTutorOpen] = useState(false);
  const [activeHeadingId, setActiveHeadingId] = useState<string>('analogy');

  useEffect(() => {
    setActiveTab('lesson');
    setActiveHeadingId(chapter.beginnerAnalogy ? 'analogy' : 'step-1');
  }, [chapter.id, chapter.beginnerAnalogy]);

  const tocItems = useMemo(() => {
    const items: { id: string; label: string }[] = [];
    if (chapter.beginnerAnalogy) {
      items.push({ id: 'analogy', label: 'Ví dụ đời thường' });
    }
    items.push(
      ...STEP_META.map((s) => ({ id: s.id, label: `${s.num}. ${s.title.split(' (')[0]}` })),
      { id: 'key-concepts', label: 'Từ điển nhanh' }
    );
    if (chapter.tradeoffs.length > 0) {
      items.push({ id: 'tradeoffs', label: 'Ưu & Nhược / Trade-offs' });
    }
    return items;
  }, [chapter]);

  useEffect(() => {
    if (activeTab !== 'lesson') return;
    const ids = tocItems.map((t) => t.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveHeadingId(visible[0].target.id);
        }
      },
      { rootMargin: '-90px 0px -60% 0px', threshold: 0.05 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [tocItems, activeTab, chapter.id]);

  const renderEmbeddedLab = (labId: LabId) => {
    switch (labId) {
      case 'zero-to-millions':
        return <ZeroToMillionsStepper theme={theme} />;
      case 'back-of-envelope':
        return <BackOfEnvelopeCalc />;
      case 'rate-limiter':
        return <RateLimiterPlayground />;
      case 'consistent-hashing':
        return <ConsistentHashingRing />;
      case 'snowflake':
        return <SnowflakeInspector />;
    }
  };

  const renderStepSection = (
    meta: (typeof STEP_META)[number],
    content: ChapterStepContent
  ) => {
    const Icon = meta.icon;
    const fallbackDiagrams =
      meta.key === 'step2' && !content.inlineDiagram && chapter.diagrams.length > 0
        ? chapter.diagrams
        : [];

    return (
      <section
        key={meta.id}
        id={meta.id}
        className="scroll-mt-20 py-9 border-b border-[#ecf0f1] dark:border-[#2e3238]"
      >
        {/* Refactoring.Guru H2 with Section Icon */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-[24px] sm:text-[28px] font-bold leading-tight text-[#212529] dark:text-white flex items-center gap-3">
            <Icon className="w-6 h-6 text-[#e74c3c] shrink-0" />
            <span>{meta.title}</span>
          </h2>
          <span className="font-mono text-xs text-[#999999] tabular-nums">
            Gợi ý phỏng vấn: {meta.time}
          </span>
        </div>

        <p className="text-[16.5px] leading-[1.7] text-[#444444] dark:text-[#d8dce0] mb-5">
          {renderInlineText(content.summary)}
        </p>

        {content.metrics && content.metrics.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#ecf0f1] dark:border-[#34383f] rounded divide-y sm:divide-y-0 sm:divide-x divide-[#ecf0f1] dark:divide-[#34383f] bg-[#fafafa] dark:bg-[#25282c] mb-5">
            {content.metrics.map((m, i) => (
              <div key={i} className="p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#999999]">
                  {m.label}
                </div>
                <div className="text-[17px] font-bold font-mono text-[#e74c3c] mt-0.5 tabular-nums">
                  {m.value}
                </div>
                {m.detail && (
                  <div className="text-xs text-[#7f8c8d] mt-0.5 leading-snug">{m.detail}</div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Inline Interactive / Illustrated Visual */}
        {content.visualId && <ChapterVisual visualId={content.visualId} />}

        {/* Inline Step Mermaid Diagram */}
        {content.inlineDiagram && (
          <div className="my-6">
            <MermaidDiagram
              chart={content.inlineDiagram.mermaid}
              title={content.inlineDiagram.title}
              caption={content.inlineDiagram.caption}
              theme={theme}
            />
          </div>
        )}

        {/* Auto-inline Chapter Diagrams inside Step 2 for Ch 5-7 & 9-16 */}
        {fallbackDiagrams.length > 0 && (
          <div className="my-6 space-y-5">
            {fallbackDiagrams.map((diag) => (
              <MermaidDiagram
                key={diag.id}
                chart={diag.mermaid}
                title={diag.title}
                caption={diag.caption}
                theme={theme}
              />
            ))}
          </div>
        )}

        <ul className="space-y-3 text-[16px] leading-[1.7] text-[#444444] dark:text-[#d8dce0]">
          {content.bullets.map((b, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[#e74c3c] mt-[11px] shrink-0" />
              <span>{renderInlineText(b)}</span>
            </li>
          ))}
        </ul>

        {content.codeOrApi && (
          <pre className="mt-5 p-4 rounded border border-[#e5e5e5] dark:border-[#34383f] bg-[#f8f9fa] dark:bg-[#25282c] text-[#212529] dark:text-[#f1f3f5] font-mono text-[13px] leading-relaxed overflow-x-auto">
            <code>{content.codeOrApi}</code>
          </pre>
        )}

        {/* Refactoring.Guru Signature Dotted Crimson Blockquote / Callout */}
        {content.callouts && content.callouts.length > 0 && (
          <div className="mt-5 space-y-4">
            {content.callouts.map((c, idx) => (
              <blockquote key={idx} className="rg-blockquote">
                <div
                  className={`text-xs font-bold uppercase tracking-wider mb-1 ${
                    c.type === 'warning'
                      ? 'text-[#aa0000] dark:text-red-400'
                      : c.type === 'tip'
                      ? 'text-[#45670d] dark:text-emerald-400'
                      : 'text-[#e74c3c]'
                  }`}
                >
                  {c.type === 'warning'
                    ? 'Lưu ý / Lỗi cần tránh'
                    : c.type === 'tip'
                    ? 'Mẹo thực chiến'
                    : 'Ghi nhớ'} — {c.title}
                </div>
                <p className="text-[15px] leading-[1.65] text-[#444444] dark:text-[#ced4da]">
                  {renderInlineText(c.content)}
                </p>
              </blockquote>
            ))}
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="min-h-full flex flex-col">
      <div className="flex-1 flex justify-center gap-12 px-5 sm:px-10 py-10 max-w-[1220px] w-full mx-auto">
        {/* Main Editorial Book Column */}
        <article
          className={`w-full min-w-0 ${
            activeTab === 'lab' ? 'max-w-[960px]' : 'max-w-[760px]'
          }`}
        >
          {/* Muted Breadcrumb (#cccccc / #999999) */}
          <div className="text-[13px] text-[#999999] mb-3 flex flex-wrap items-center gap-1.5">
            <span>System Design</span>
            <span>/</span>
            <span>{PART_NAMES[chapter.partId] ?? chapter.partId}</span>
            <span>/</span>
            <span className="text-[#7f8c8d]">Chương {String(chapter.id).padStart(2, '0')}</span>
          </div>

          {/* BIG Bold PT Sans H1 */}
          <h1 className="text-[36px] sm:text-[46px] font-bold leading-[1.12] text-[#212529] dark:text-white">
            {chapter.title}
          </h1>

          {/* "Also known as:" line in Refactoring.Guru #7f8c8d */}
          <p className="text-[16px] text-[#7f8c8d] dark:text-[#9aa3ad] mt-2">
            <strong className="text-[#444444] dark:text-[#d8dce0]">Chủ đề:</strong>{' '}
            {chapter.vietnameseTitle} · ~{chapter.estimatedMinutes} phút đọc
          </p>

          {/* Compact Status + Bookmark + Quick Utility Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 mt-5 pb-5 border-b border-[#ecf0f1] dark:border-[#2e3238]">
            <div className="inline-flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[#999999] mr-1">Trạng thái:</span>
              {(
                [
                  { id: 'not_started', label: 'Chưa học', dot: 'bg-[#bdc3c7]' },
                  { id: 'in_progress', label: 'Đang học', dot: 'bg-[#f39c12]' },
                  { id: 'mastered', label: 'Đã nắm vững', dot: 'bg-[#45670d] dark:bg-emerald-400' },
                ] as const
              ).map((opt) => {
                const active = status === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onStatusChange(opt.id)}
                    className={`h-7 px-2.5 rounded border inline-flex items-center gap-1.5 text-xs transition-colors ${
                      active
                        ? 'border-[#e74c3c] bg-[#fef5f4] dark:bg-[#e74c3c]/15 text-[#212529] dark:text-white font-bold'
                        : 'border-[#ecf0f1] dark:border-[#34383f] text-[#7f8c8d] hover:border-[#ea6153]'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setNotesDrawerOpen(false);
                  setAiTutorOpen((o) => !o);
                }}
                className="h-7 px-3 rounded bg-[#d12345] hover:bg-[#b81d3b] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" /> AI Tutor
              </button>
              <button
                type="button"
                onClick={() => {
                  setAiTutorOpen(false);
                  setNotesDrawerOpen(true);
                }}
                className="h-7 px-2.5 rounded border border-[#e5e5e5] dark:border-[#34383f] hover:border-[#ea6153] text-xs font-bold text-[#444444] dark:text-[#d8dce0] inline-flex items-center gap-1.5 transition-colors"
              >
                <PanelRightOpen className="w-3.5 h-3.5 text-[#e74c3c]" /> Ghi chú
              </button>
              <button
                type="button"
                onClick={onToggleBookmark}
                className={`h-7 w-7 rounded border flex items-center justify-center transition-colors ${
                  bookmarked
                    ? 'border-[#e74c3c] bg-[#e74c3c] text-white'
                    : 'border-[#e5e5e5] dark:border-[#34383f] text-[#999999] hover:border-[#ea6153] hover:text-[#e74c3c]'
                }`}
                title={bookmarked ? 'Bỏ đánh dấu' : 'Đánh dấu chương'}
              >
                <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>

          {/* Clean Underline Tabs */}
          <div className="flex items-center gap-7 border-b border-[#ecf0f1] dark:border-[#2e3238] mt-4">
            {(
              [
                { id: 'lesson', label: 'Bài học' },
                ...(chapter.linkedLab ? [{ id: 'lab', label: 'Phòng Lab tương tác' }] : []),
                { id: 'notes', label: note.trim() ? 'Ghi chú của tôi •' : 'Ghi chú của tôi' },
              ] as { id: 'lesson' | 'lab' | 'notes'; label: string }[]
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative pb-3 text-[15px] font-bold transition-colors ${
                    active
                      ? 'text-[#e74c3c]'
                      : 'text-[#7f8c8d] hover:text-[#212529] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-px h-[3px] bg-[#e74c3c]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* TAB 1: LESSON */}
          {activeTab === 'lesson' && (
            <div>
              {/* Intent + Real-World Analogy (Refactoring.Guru Signature Style) */}
              {chapter.beginnerAnalogy && (
                <section
                  id="analogy"
                  className="scroll-mt-20 py-9 border-b border-[#ecf0f1] dark:border-[#2e3238] space-y-5"
                >
                  <h2 className="text-[24px] sm:text-[28px] font-bold leading-tight text-[#212529] dark:text-white flex items-center gap-3">
                    <Lightbulb className="w-6 h-6 text-[#e74c3c] shrink-0" />
                    <span>Ví dụ đời thường &amp; Mục tiêu</span>
                  </h2>

                  <p className="text-[16.5px] leading-[1.7] text-[#444444] dark:text-[#d8dce0]">
                    {renderInlineText(chapter.overview)}
                  </p>

                  {CHAPTER_ILLUSTRATIONS[chapter.id] && (
                    <figure className="my-5 text-center">
                      <div className="inline-block w-full max-w-[560px] mx-auto rounded border border-[#eeeeee] dark:border-[#34383f] bg-white p-2 sm:p-3">
                        <img
                          src={CHAPTER_ILLUSTRATIONS[chapter.id].src}
                          alt={CHAPTER_ILLUSTRATIONS[chapter.id].alt}
                          className="w-full max-h-[320px] object-contain mx-auto"
                        />
                      </div>
                      <figcaption className="mt-2.5 text-[13.5px] italic text-[#999999] max-w-[540px] mx-auto leading-snug">
                        {CHAPTER_ILLUSTRATIONS[chapter.id].caption}
                      </figcaption>
                    </figure>
                  )}

                  <blockquote className="rg-blockquote space-y-2">
                    <div className="text-[16px] font-bold text-[#212529] dark:text-white">
                      {chapter.beginnerAnalogy.title}
                    </div>
                    <p className="text-[15.5px] leading-[1.7] text-[#444444] dark:text-[#ced4da]">
                      {renderInlineText(chapter.beginnerAnalogy.story)}
                    </p>
                  </blockquote>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    {chapter.beginnerAnalogy.mapping.map((m, i) => (
                      <div
                        key={i}
                        className="p-3.5 rounded border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#25282c]"
                      >
                        <div className="text-xs text-[#7f8c8d]">{m.realWorld}</div>
                        <div className="text-[13.5px] font-bold text-[#212529] dark:text-white mt-1.5">
                          <span className="text-[#e74c3c] mr-1">→</span>
                          {m.systemDesign}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 4-Step Illustrated Sections */}
              {STEP_META.map((meta) => renderStepSection(meta, chapter.steps[meta.key]))}

              {/* Quick Glossary / Key Concepts */}
              <section
                id="key-concepts"
                className="scroll-mt-20 py-9 border-b border-[#ecf0f1] dark:border-[#2e3238] space-y-4"
              >
                <h2 className="text-[24px] sm:text-[28px] font-bold leading-tight text-[#212529] dark:text-white flex items-center gap-3">
                  <BookOpen className="w-6 h-6 text-[#e74c3c] shrink-0" />
                  <span>Từ điển nhanh (Key Concepts)</span>
                </h2>
                <dl className="divide-y divide-[#ecf0f1] dark:divide-[#2e3238]">
                  {chapter.keyConcepts.map((kc, i) => (
                    <div key={i} className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-5">
                      <dt className="sm:col-span-4 text-[15px] font-bold text-[#212529] dark:text-white">
                        {kc.term}
                      </dt>
                      <dd className="sm:col-span-8 text-[15px] leading-[1.65] text-[#444444] dark:text-[#ced4da]">
                        {renderInlineText(kc.explanation)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              {/* Trade-offs & Classic Refactoring.Guru Pros (#45670d) / Cons (#aa0000) */}
              {chapter.tradeoffs.length > 0 && (
                <section
                  id="tradeoffs"
                  className="scroll-mt-20 py-9 border-b border-[#ecf0f1] dark:border-[#2e3238] space-y-6"
                >
                  <h2 className="text-[24px] sm:text-[28px] font-bold leading-tight text-[#212529] dark:text-white flex items-center gap-3">
                    <Scale className="w-6 h-6 text-[#e74c3c] shrink-0" />
                    <span>Ưu &amp; Nhược điểm (Trade-offs)</span>
                  </h2>
                  {chapter.tradeoffs.map((table, idx) => {
                    const colTones = table.columns.map(getColumnHeaderTone);
                    return (
                      <div key={idx} className="space-y-2.5">
                        <h3 className="text-[18px] font-bold text-[#212529] dark:text-white">
                          {table.title}
                        </h3>
                        <div className="overflow-x-auto border border-[#ecf0f1] dark:border-[#34383f] rounded">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-[#f8f9fa] dark:bg-[#25282c] border-b border-[#ecf0f1] dark:border-[#34383f]">
                                {table.columns.map((col, ci) => {
                                  const tone = colTones[ci];
                                  return (
                                    <th
                                      key={ci}
                                      className="py-2.5 px-3.5 text-xs font-bold uppercase tracking-wider text-[#212529] dark:text-white"
                                    >
                                      {tone === 'pro' ? (
                                        <span className="inline-flex items-center gap-1 text-[#45670d] dark:text-emerald-400">
                                          <Check className="w-3.5 h-3.5" /> {col}
                                        </span>
                                      ) : tone === 'con' ? (
                                        <span className="inline-flex items-center gap-1 text-[#aa0000] dark:text-red-400">
                                          <XCircle className="w-3.5 h-3.5" /> {col}
                                        </span>
                                      ) : (
                                        col
                                      )}
                                    </th>
                                  );
                                })}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#ecf0f1] dark:divide-[#2e3238] text-[14.5px]">
                              {table.rows.map((r, ri) => (
                                <tr
                                  key={ri}
                                  className="even:bg-[#fafafa] dark:even:bg-[#23262b]"
                                >
                                  <td className="py-3 px-3.5 font-bold text-[#212529] dark:text-white align-top">
                                    {r.aspect}
                                  </td>
                                  <td className="py-3 px-3.5 align-top leading-relaxed text-[#444444] dark:text-[#ced4da]">
                                    {colTones[1] === 'pro' && (
                                      <span className="text-[#45670d] dark:text-emerald-400 font-bold mr-1.5">✓</span>
                                    )}
                                    {colTones[1] === 'con' && (
                                      <span className="text-[#aa0000] dark:text-red-400 font-bold mr-1.5">✕</span>
                                    )}
                                    {renderInlineText(r.optionA)}
                                  </td>
                                  <td className="py-3 px-3.5 align-top leading-relaxed text-[#444444] dark:text-[#ced4da]">
                                    {colTones[2] === 'pro' && (
                                      <span className="text-[#45670d] dark:text-emerald-400 font-bold mr-1.5">✓</span>
                                    )}
                                    {colTones[2] === 'con' && (
                                      <span className="text-[#aa0000] dark:text-red-400 font-bold mr-1.5">✕</span>
                                    )}
                                    {renderInlineText(r.optionB)}
                                  </td>
                                  {table.columns.length === 4 && (
                                    <td className="py-3 px-3.5 font-mono text-xs text-[#e74c3c] font-bold align-top">
                                      {r.optionC ?? '—'}
                                    </td>
                                  )}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })}
                </section>
              )}
            </div>
          )}

          {/* TAB 2: EMBEDDED INTERACTIVE LAB */}
          {activeTab === 'lab' && chapter.linkedLab && (
            <div className="py-6">{renderEmbeddedLab(chapter.linkedLab)}</div>
          )}

          {/* TAB 3: FULL SPLIT-VIEW MARKDOWN NOTES */}
          {activeTab === 'notes' && (
            <div className="py-6">
              <MarkdownNotes
                value={note}
                onChange={onNoteChange}
                chapterTitle={`Ch ${String(chapter.id).padStart(2, '0')}: ${chapter.title}`}
              />
            </div>
          )}

          {/* Classic Refactoring.Guru .prev-next Book Footer (RETURN #bdc3c7 | READ NEXT #e74c3c) */}
          <div className="pt-8 pb-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#bdc3c7] mb-2">
                  RETURN
                </h4>
                <button
                  type="button"
                  disabled={chapter.id <= 1}
                  onClick={() => onNavigateChapter(chapter.id - 1)}
                  className="w-full py-3 px-4 rounded bg-[#bdc3c7] hover:bg-[#aeb6bc] text-[#212529] font-bold text-[15px] inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>
                    {chapter.id > 1
                      ? `Chương ${String(chapter.id - 1).padStart(2, '0')}`
                      : 'Chương đầu tiên'}
                  </span>
                </button>
              </div>

              <div>
                <h4 className="text-[12px] font-bold uppercase tracking-wider text-[#e74c3c] mb-2 sm:text-right">
                  READ NEXT
                </h4>
                <button
                  type="button"
                  disabled={chapter.id >= 16}
                  onClick={() => onNavigateChapter(chapter.id + 1)}
                  className="w-full py-3 px-4 rounded bg-[#e74c3c] hover:bg-[#d63d2d] text-white font-bold text-[15px] inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  <span>
                    {chapter.id < 16
                      ? `Chương ${String(chapter.id + 1).padStart(2, '0')}`
                      : 'Hoàn thành 16 chương'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#999999]">
              <span>[←] Chương trước</span>
              <span>·</span>
              <span>[→] Chương sau</span>
              <span>·</span>
              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="rg-link text-xs"
              >
                [⌘K] Tìm nhanh
              </button>
            </div>
          </div>
        </article>

        {/* Right Editorial Feature Column (230px — inspired by Refactoring.Guru .feature column) */}
        {activeTab === 'lesson' && (
          <aside className="hidden xl:block w-[230px] shrink-0">
            <div className="sticky top-24 space-y-6">
              {/* Chapter Book Cover / Feature Card */}
              <div className="p-4 rounded border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#25282c] text-center space-y-3">
                <div className="flex justify-center text-[#555555] dark:text-[#adb5bd]">
                  <ChapterCardIcon chapterId={chapter.id} className="w-20 h-16" variant="sidebar" />
                </div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#999999]">
                  Thực hành Chương {String(chapter.id).padStart(2, '0')}
                </div>
                <div className="space-y-2">
                  {chapter.linkedLab && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('lab')}
                      className="w-full py-2 px-3 rounded bg-[#e74c3c] hover:bg-[#d63d2d] text-white text-xs font-bold transition-colors"
                    >
                      Mở Phòng Lab →
                    </button>
                  )}
                  {chapter.interviewEligible && (
                    <button
                      type="button"
                      onClick={() => onStartInterview(chapter.id)}
                      className="w-full py-2 px-3 rounded bg-[#d12345] hover:bg-[#b81d3b] text-white text-xs font-bold transition-colors"
                    >
                      Luyện Mock 45 phút
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setNotesDrawerOpen(false);
                      setAiTutorOpen(true);
                    }}
                    className="w-full py-2 px-3 rounded border border-[#e5e5e5] dark:border-[#34383f] bg-white dark:bg-[#1c1e21] hover:border-[#ea6153] text-xs font-bold text-[#444444] dark:text-[#d8dce0] transition-colors"
                  >
                    Hỏi AI Tutor
                  </button>
                </div>
              </div>

              {/* Clean TOC */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#999999]">
                  Trong bài này
                </div>
                <nav className="border-l border-[#ecf0f1] dark:border-[#34383f] space-y-1">
                  {tocItems.map((item) => {
                    const active = activeHeadingId === item.id;
                    return (
                      <a
                        key={item.id}
                        href={`#${item.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          setActiveHeadingId(item.id);
                        }}
                        className={`block pl-3 -ml-px py-1 text-[13px] border-l-2 transition-colors ${
                          active
                            ? 'border-[#e74c3c] text-[#e74c3c] font-bold'
                            : 'border-transparent text-[#7f8c8d] hover:text-[#212529] dark:hover:text-white'
                        }`}
                      >
                        {item.label}
                      </a>
                    );
                  })}
                </nav>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Classic Refactoring.Guru Two-Tone Footer */}
      <footer className="mt-8 border-t border-[#ecf0f1] dark:border-[#2e3238]">
        <div className="bg-[#e9ecef] dark:bg-[#22252a] px-6 sm:px-10 py-4 text-xs text-[#6c757d] dark:text-[#9aa3ad] flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>System Design Guru</strong> · Alex Xu (2nd Edition)
          </span>
          <span>Mọi ghi chú &amp; tiến độ tự động lưu cục bộ</span>
        </div>
      </footer>

      {/* Slide-over Personal Notes Drawer */}
      {notesDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setNotesDrawerOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md h-full bg-white dark:bg-[#1c1e21] border-l border-[#ecf0f1] dark:border-[#34383f] flex flex-col shadow-lg">
            <div className="h-14 px-4 border-b border-[#ecf0f1] dark:border-[#34383f] bg-[#f8f9fa] dark:bg-[#25282c] flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#e74c3c]">
                Ghi chú Chương {String(chapter.id).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => setNotesDrawerOpen(false)}
                className="p-1 text-[#999999] hover:text-[#212529] dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <MarkdownNotes
                value={note}
                onChange={onNoteChange}
                chapterTitle={`Ch ${String(chapter.id).padStart(2, '0')}: ${chapter.title}`}
                compact
              />
            </div>
          </div>
        </div>
      )}

      {/* Slide-over AI Chapter Tutor Drawer */}
      <AIChapterTutorDrawer
        open={aiTutorOpen}
        onClose={() => setAiTutorOpen(false)}
        chapter={chapter}
        userNote={note}
        aiSettings={aiSettings}
        onUpdateAISettings={onUpdateAISettings}
        onOpenAISettings={onOpenAISettings}
      />
    </div>
  );
};
