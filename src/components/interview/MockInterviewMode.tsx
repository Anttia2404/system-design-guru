import React, { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, Shuffle, Save, Trash2, Check } from 'lucide-react';
import { INTERVIEW_PROMPTS } from '../../data/interviewPrompts';
import { OllamaSettings, SavedInterviewSession } from '../../types';
import { MermaidDiagram } from '../common/MermaidDiagram';
import { AIInterviewGrader } from '../ai/AIInterviewGrader';

interface MockInterviewModeProps {
  initialChapterId?: number;
  savedSessions: SavedInterviewSession[];
  onSaveSession: (session: SavedInterviewSession) => void;
  onDeleteSession: (id: string) => void;
  aiSettings: OllamaSettings;
  onOpenAISettings: () => void;
  theme: 'light' | 'dark';
}

const TOTAL_SECONDS = 45 * 60;

const PHASES = [
  { id: 1 as const, num: '01', label: 'Scope', range: '3–10m', startMin: 0, endMin: 8 },
  { id: 2 as const, num: '02', label: 'High-Level', range: '10–15m', startMin: 8, endMin: 22 },
  { id: 3 as const, num: '03', label: 'Deep Dive', range: '10–25m', startMin: 22, endMin: 40 },
  { id: 4 as const, num: '04', label: 'Wrap Up', range: '3–5m', startMin: 40, endMin: 45 },
];

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MockInterviewMode: React.FC<MockInterviewModeProps> = ({
  initialChapterId,
  savedSessions,
  onSaveSession,
  onDeleteSession,
  aiSettings,
  onOpenAISettings,
  theme,
}) => {
  const [selectedChapterId, setSelectedChapterId] = useState<number>(() => {
    if (initialChapterId && INTERVIEW_PROMPTS.some((p) => p.chapterId === initialChapterId)) {
      return initialChapterId;
    }
    return 8;
  });

  const prompt =
    INTERVIEW_PROMPTS.find((p) => p.chapterId === selectedChapterId) ?? INTERVIEW_PROMPTS[0];

  const [secondsLeft, setSecondsLeft] = useState(TOTAL_SECONDS);
  const [isRunning, setIsRunning] = useState(false);
  const [activeStep, setActiveStep] = useState<1 | 2 | 3 | 4>(1);
  const [showHints, setShowHints] = useState(false);
  const [showSampleDiagram, setShowSampleDiagram] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const [sessionId, setSessionId] = useState<string>(() => `mock_${Date.now()}`);
  const [checkedStep1, setCheckedStep1] = useState<number[]>([]);
  const [checkedStep4, setCheckedStep4] = useState<number[]>([]);
  const [step1Notes, setStep1Notes] = useState('');
  const [step2Notes, setStep2Notes] = useState('');
  const [step2Diagram, setStep2Diagram] = useState(
    `flowchart LR\n    Client["Client"] --> LB["Load Balancer"]\n    LB --> API["Web / API Servers"]\n    API --> Cache["Redis Cache"]\n    API --> DB["Database"]`
  );
  const [step3Notes, setStep3Notes] = useState('');
  const [step4Notes, setStep4Notes] = useState('');
  const [selfScore, setSelfScore] = useState<number | null>(null);
  const [selfReflection, setSelfReflection] = useState('');
  const [aiFeedback, setAiFeedback] = useState('');
  const [aiGradedAt, setAiGradedAt] = useState<string | undefined>(undefined);
  const [aiModel, setAiModel] = useState<string | undefined>(undefined);
  const [aiFollowUpMessages, setAiFollowUpMessages] = useState<
    { role: 'user' | 'assistant'; content: string }[]
  >([]);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (initialChapterId && INTERVIEW_PROMPTS.some((p) => p.chapterId === initialChapterId)) {
      setSelectedChapterId(initialChapterId);
    }
  }, [initialChapterId]);

  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning]);

  const elapsedMinutes = (TOTAL_SECONDS - secondsLeft) / 60;
  const recommendedPhase =
    PHASES.find((p) => elapsedMinutes >= p.startMin && elapsedMinutes < p.endMin)?.id ?? 4;

  const resetWorkspaceForPrompt = (nextChapterId: number) => {
    setSelectedChapterId(nextChapterId);
    setSessionId(`mock_${Date.now()}`);
    setSecondsLeft(TOTAL_SECONDS);
    setIsRunning(false);
    setActiveStep(1);
    setShowHints(false);
    setShowSampleDiagram(false);
    setCheckedStep1([]);
    setCheckedStep4([]);
    setStep1Notes('');
    setStep2Notes('');
    setStep3Notes('');
    setStep4Notes('');
    setSelfScore(null);
    setSelfReflection('');
    setAiFeedback('');
    setAiGradedAt(undefined);
    setAiModel(undefined);
    setAiFollowUpMessages([]);
  };

  const handleRandomPrompt = () => {
    const others = INTERVIEW_PROMPTS.filter((p) => p.chapterId !== selectedChapterId);
    const pick = others[Math.floor(Math.random() * others.length)];
    if (pick) resetWorkspaceForPrompt(pick.chapterId);
  };

  const toggleCheck = (
    setList: React.Dispatch<React.SetStateAction<number[]>>,
    idx: number
  ) => {
    setList((prev) => (prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]));
  };

  const persistCurrentSession = (overrides?: Partial<SavedInterviewSession>) => {
    onSaveSession({
      id: sessionId,
      chapterId: prompt.chapterId,
      chapterTitle: prompt.title,
      createdAt: new Date().toISOString(),
      durationSecondsUsed: TOTAL_SECONDS - secondsLeft,
      step1Notes,
      step2Notes,
      step2Diagram,
      step3Notes,
      step4Notes,
      checkedStep1,
      checkedStep4,
      selfScore,
      selfReflection,
      aiFeedback: aiFeedback || undefined,
      aiGradedAt,
      aiModel,
      aiFollowUpMessages,
      ...overrides,
    });
  };

  const handleSave = () => {
    persistCurrentSession();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleAIGraded = (feedback: string, model: string) => {
    const gradedAt = new Date().toISOString();
    setAiFeedback(feedback);
    setAiGradedAt(gradedAt);
    setAiModel(model);
    persistCurrentSession({
      aiFeedback: feedback,
      aiGradedAt: gradedAt,
      aiModel: model,
    });
  };

  const handleUpdateFollowUps = (
    msgs: { role: 'user' | 'assistant'; content: string }[]
  ) => {
    setAiFollowUpMessages(msgs);
    persistCurrentSession({ aiFollowUpMessages: msgs });
  };

  const handleLoadSession = (s: SavedInterviewSession) => {
    setSelectedChapterId(s.chapterId);
    setSessionId(s.id);
    setSecondsLeft(Math.max(0, TOTAL_SECONDS - s.durationSecondsUsed));
    setIsRunning(false);
    setStep1Notes(s.step1Notes);
    setStep2Notes(s.step2Notes);
    setStep2Diagram(s.step2Diagram);
    setStep3Notes(s.step3Notes);
    setStep4Notes(s.step4Notes);
    setCheckedStep1(s.checkedStep1);
    setCheckedStep4(s.checkedStep4);
    setSelfScore(s.selfScore);
    setSelfReflection(s.selfReflection);
    setAiFeedback(s.aiFeedback ?? '');
    setAiGradedAt(s.aiGradedAt);
    setAiModel(s.aiModel);
    setAiFollowUpMessages(s.aiFollowUpMessages ?? []);
    setShowHistory(false);
  };

  const currentHints =
    activeStep === 1
      ? prompt.step1Hints
      : activeStep === 2
      ? prompt.step2Hints
      : activeStep === 3
      ? prompt.step3Hints
      : prompt.step4Hints;

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 space-y-6">
      {/* Header + Precision Countdown */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#ecf0f1] dark:border-[#34383f]">
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[#e74c3c]">
            Chương 03 Framework · Mô phỏng 45 phút
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedChapterId}
              onChange={(e) => resetWorkspaceForPrompt(Number(e.target.value))}
              className="h-9 px-3 rounded border border-[#e5e5e5] dark:border-[#34383f] bg-white dark:bg-[#25282c] text-sm font-bold text-[#212529] dark:text-white focus:outline-none focus:border-[#e74c3c]"
            >
              {INTERVIEW_PROMPTS.map((p) => (
                <option key={p.chapterId} value={p.chapterId}>
                  Ch {String(p.chapterId).padStart(2, '0')}: {p.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleRandomPrompt}
              className="h-9 px-3 rounded border border-[#e5e5e5] dark:border-[#34383f] bg-white dark:bg-[#25282c] hover:border-[#ea6153] text-xs font-bold text-[#444444] dark:text-[#d8dce0] inline-flex items-center gap-1.5 transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5 text-[#e74c3c]" /> Chọn ngẫu nhiên
            </button>
            <button
              type="button"
              onClick={() => setShowHistory((h) => !h)}
              className="h-9 px-3 rounded border border-[#e5e5e5] dark:border-[#34383f] bg-white dark:bg-[#25282c] hover:border-[#ea6153] text-xs font-bold text-[#7f8c8d] font-mono tabular-nums transition-colors"
            >
              Đã lưu ({savedSessions.length})
            </button>
          </div>
        </div>

        {/* Countdown Clock */}
        <div className="inline-flex items-center gap-3 px-3.5 py-2 rounded border border-[#ecf0f1] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#25282c] self-start md:self-auto">
          <div>
            <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#999999]">
              Remaining
            </div>
            <div
              className={`font-mono text-2xl font-bold leading-none tabular-nums mt-0.5 ${
                secondsLeft < 300
                  ? 'text-[#aa0000]'
                  : isRunning
                  ? 'text-[#45670d] dark:text-emerald-400'
                  : 'text-[#212529] dark:text-white'
              }`}
            >
              {formatTime(secondsLeft)}
            </div>
          </div>

          <div className="flex items-center gap-1 border-l border-[#ecf0f1] dark:border-[#34383f] pl-3">
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              className="h-8 px-3 rounded bg-[#e74c3c] hover:bg-[#d63d2d] text-white text-xs font-bold inline-flex items-center gap-1 transition-colors"
            >
              {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isRunning ? 'Tạm dừng' : 'Bắt đầu'}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRunning(false);
                setSecondsLeft(TOTAL_SECONDS);
              }}
              title="Reset 45:00"
              className="h-8 w-8 rounded border border-[#e5e5e5] dark:border-[#34383f] bg-white dark:bg-[#1c1e21] hover:border-[#ea6153] flex items-center justify-center text-[#7f8c8d]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Prompt Callout (Dotted Crimson Blockquote) */}
      <blockquote className="rg-blockquote text-[16px] leading-relaxed text-[#212529] dark:text-white">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#e74c3c] block mb-0.5">
          Đề bài phỏng vấn
        </span>
        {prompt.promptStatement}
      </blockquote>

      {/* Saved History */}
      {showHistory && (
        <div className="rounded-lg border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[#eeeeee] dark:border-[#34383f] font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad]">
            Saved Mock Sessions
          </div>
          {savedSessions.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#7f8c8d] dark:text-[#9aa3ad]">
              Chưa có bài phỏng vấn nào được lưu.
            </div>
          ) : (
            <div className="divide-y divide-[#eeeeee] dark:divide-[#34383f]">
              {savedSessions.map((s) => (
                <div
                  key={s.id}
                  className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#25282c]"
                >
                  <div>
                    <div className="text-[13px] font-semibold text-[#212529] dark:text-white">
                      Ch {String(s.chapterId).padStart(2, '0')}: {s.chapterTitle}
                    </div>
                    <div className="font-mono text-[11px] text-[#7f8c8d] dark:text-[#9aa3ad] tabular-nums">
                      {new Date(s.createdAt).toLocaleString('vi-VN')} · Used {formatTime(s.durationSecondsUsed)} · Score{' '}
                      {s.selfScore ? `${s.selfScore}/5` : '—'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleLoadSession(s)}
                      className="h-7 px-2.5 rounded-md bg-[#fef5f4] dark:bg-[#e74c3c]/15 text-[#e74c3c] dark:text-[#ea6153] text-xs font-semibold hover:bg-[#fef5f4] dark:hover:bg-[#d63d2d]/25"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSession(s.id)}
                      className="h-7 w-7 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4-Step Coral Underline Tabs */}
      <div className="flex items-center gap-6 overflow-x-auto overflow-y-hidden border-b border-[#ecf0f1] dark:border-[#34383f]">
        {PHASES.map((ph) => {
          const active = activeStep === ph.id;
          const isRec = recommendedPhase === ph.id && isRunning;
          return (
            <button
              key={ph.id}
              type="button"
              onClick={() => setActiveStep(ph.id)}
              className={`relative pb-3 whitespace-nowrap inline-flex items-baseline gap-2 text-[14.5px] font-bold transition-colors ${
                active
                  ? 'text-[#e74c3c]'
                  : 'text-[#7f8c8d] hover:text-[#212529] dark:hover:text-white'
              }`}
            >
              <span className="font-mono text-[11px] opacity-80">{ph.num}</span>
              <span>{ph.label}</span>
              <span className="font-mono text-[10px] text-[#999999] tabular-nums">{ph.range}</span>
              {isRec && <span className="w-1.5 h-1.5 rounded-full bg-[#45670d]" />}
              {active && (
                <span className="absolute left-0 right-0 -bottom-px h-[3px] bg-[#e74c3c]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-5">
          {activeStep === 1 && (
            <>
              <div className="space-y-2">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad]">
                  Clarification Checklist (3–10 min)
                </div>
                <div className="border border-[#eeeeee] dark:border-[#34383f] rounded-lg divide-y divide-[#eeeeee] dark:divide-[#34383f] bg-white dark:bg-[#25282c] overflow-hidden">
                  {prompt.step1Checklist.map((item, idx) => {
                    const checked = checkedStep1.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleCheck(setCheckedStep1, idx)}
                        className="w-full px-3.5 py-2.5 text-left flex items-start gap-3 hover:bg-[#fafafa] dark:hover:bg-[#2c3035] transition-colors duration-150"
                      >
                        <span
                          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                            checked
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-[#e5e5e5] dark:border-[#3f444d]'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" />}
                        </span>
                        <span
                          className={`text-[13.5px] leading-snug ${
                            checked
                              ? 'line-through text-slate-400 dark:text-[#7f8c8d]'
                              : 'text-slate-800 dark:text-[#e5e7eb]'
                          }`}
                        >
                          {item}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad]">
                  Scope & Assumptions Scratchpad
                </label>
                <textarea
                  rows={7}
                  value={step1Notes}
                  onChange={(e) => setStep1Notes(e.target.value)}
                  placeholder={
                    '- Functional Requirements:\n- Non-Functional Requirements (Latency, Availability, Scale):\n- Assumptions (DAU, Read:Write ratio)...'
                  }
                  className="w-full rounded-lg border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] p-3.5 text-[13px] font-mono leading-relaxed text-[#212529] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#e74c3c]"
                />
              </div>
            </>
          )}

          {activeStep === 2 && (
            <>
              <p className="text-[13.5px] text-[#555555] dark:text-[#9aa3ad]">{prompt.step2Prompt}</p>
              <div className="space-y-1.5">
                <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad]">
                  APIs & Back-of-the-Envelope Estimation
                </label>
                <textarea
                  rows={5}
                  value={step2Notes}
                  onChange={(e) => setStep2Notes(e.target.value)}
                  placeholder={
                    'POST /api/v1/...\nGET /api/v1/...\n\nEstimation:\n- QPS = ...\n- Storage (5 years) = ...'
                  }
                  className="w-full rounded-lg border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] p-3.5 text-[13px] font-mono leading-relaxed text-[#212529] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#e74c3c]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad]">
                  High-Level Mermaid Draft (Live Render)
                </label>
                <textarea
                  rows={5}
                  value={step2Diagram}
                  onChange={(e) => setStep2Diagram(e.target.value)}
                  className="w-full rounded-lg border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] p-3.5 text-xs font-mono leading-relaxed text-[#212529] dark:text-white focus:outline-none focus:border-[#e74c3c]"
                />
              </div>

              <MermaidDiagram
                chart={step2Diagram}
                title="Your High-Level Architecture Draft"
                theme={theme}
                minHeight={210}
              />
            </>
          )}

          {activeStep === 3 && (
            <>
              <div className="space-y-2">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad]">
                  Deep Dive Focus Areas (10–25 min)
                </div>
                <ul className="border border-[#eeeeee] dark:border-[#34383f] rounded-lg divide-y divide-[#eeeeee] dark:divide-[#34383f] bg-[#fafafa] dark:bg-[#1e2125]">
                  {prompt.step3FocusAreas.map((area, i) => (
                    <li
                      key={i}
                      className="px-3.5 py-2.5 text-[13.5px] text-slate-800 dark:text-[#e5e7eb] flex items-baseline gap-2.5"
                    >
                      <span className="font-mono text-[11px] font-semibold text-[#e74c3c] dark:text-[#ea6153]">
                        0{i + 1}
                      </span>
                      <span>{area}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad]">
                  Deep Dive Notes, Data Model & Trade-offs
                </label>
                <textarea
                  rows={10}
                  value={step3Notes}
                  onChange={(e) => setStep3Notes(e.target.value)}
                  placeholder={
                    '1. Thiết kế chi tiết thành phần cốt lõi:\n2. So sánh Phương án A vs Phương án B (Trade-offs):\n3. Cách xử lý Bottleneck & Concurrency...'
                  }
                  className="w-full rounded-lg border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] p-3.5 text-[13px] font-mono leading-relaxed text-[#212529] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#e74c3c]"
                />
              </div>
            </>
          )}

          {activeStep === 4 && (
            <>
              <div className="space-y-2">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad]">
                  Wrap-Up Checklist (3–5 min)
                </div>
                <div className="border border-[#eeeeee] dark:border-[#34383f] rounded-lg divide-y divide-[#eeeeee] dark:divide-[#34383f] bg-white dark:bg-[#25282c] overflow-hidden">
                  {prompt.step4Checklist.map((item, idx) => {
                    const checked = checkedStep4.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleCheck(setCheckedStep4, idx)}
                        className="w-full px-3.5 py-2.5 text-left flex items-start gap-3 hover:bg-[#fafafa] dark:hover:bg-[#2c3035] transition-colors duration-150"
                      >
                        <span
                          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                            checked
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-[#e5e5e5] dark:border-[#3f444d]'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" />}
                        </span>
                        <span
                          className={`text-[13.5px] leading-snug ${
                            checked
                              ? 'line-through text-slate-400 dark:text-[#7f8c8d]'
                              : 'text-slate-800 dark:text-[#e5e7eb]'
                          }`}
                        >
                          {item}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad]">
                  Bottlenecks, Monitoring & Error Handling
                </label>
                <textarea
                  rows={5}
                  value={step4Notes}
                  onChange={(e) => setStep4Notes(e.target.value)}
                  placeholder={
                    '- Bottlenecks còn tồn tại:\n- Error cases & Failover:\n- Key metrics & Alerting:'
                  }
                  className="w-full rounded-lg border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] p-3.5 text-[13px] font-mono leading-relaxed text-[#212529] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#e74c3c]"
                />
              </div>

              {/* Self-Evaluation Strip */}
              <div className="rounded-lg border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#555555] dark:text-[#ced4da]">
                    Self-Grade (1 – 5)
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((score) => (
                      <button
                        key={score}
                        type="button"
                        onClick={() => setSelfScore(score)}
                        className={`w-7 h-7 rounded-md font-mono text-xs tabular-nums transition-colors duration-150 ${
                          selfScore === score
                            ? 'bg-[#e74c3c] text-white font-semibold'
                            : 'border border-[#eeeeee] dark:border-[#3f444d] bg-white dark:bg-[#25282c] text-[#555555] dark:text-[#ced4da] hover:border-[#ea6153]'
                        }`}
                      >
                        {score}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={selfReflection}
                  onChange={(e) => setSelfReflection(e.target.value)}
                  placeholder="Nhận xét sau buổi phỏng vấn (điểm mạnh, điểm hổng cần ôn thêm)..."
                  className="w-full rounded-md border border-[#eeeeee] dark:border-[#3f444d] bg-white dark:bg-[#25282c] p-2.5 text-xs text-[#212529] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#e74c3c]"
                />
              </div>
            </>
          )}
        </div>

        {/* Right Utility Rail */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-lg border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] p-4 space-y-2.5">
            <button
              type="button"
              onClick={handleSave}
              className="w-full h-9 px-3 rounded bg-[#e74c3c] hover:bg-[#d63d2d] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              {savedNotice ? 'Đã lưu bài làm!' : 'Lưu bài làm'}
            </button>

            <button
              type="button"
              onClick={() => setShowHints((h) => !h)}
              className="w-full h-8 px-3 rounded-md border border-amber-300 dark:border-amber-500/40 bg-amber-50/70 dark:bg-amber-500/15 hover:bg-amber-100/70 dark:hover:bg-amber-500/25 text-xs font-semibold text-amber-800 dark:text-amber-300 transition-colors duration-150"
            >
              {showHints ? 'Hide Book Hints' : 'Show Book Hints (Alex Xu)'}
            </button>

            <button
              type="button"
              onClick={() => setShowSampleDiagram((s) => !s)}
              className="w-full h-8 px-3 rounded-md border border-[#eeeeee] dark:border-[#3f444d] bg-white dark:bg-[#25282c] hover:border-[#ea6153] text-xs font-medium text-[#444444] dark:text-[#e5e7eb] transition-colors duration-150"
            >
              {showSampleDiagram ? 'Hide Reference Diagram' : 'Compare Reference Diagram'}
            </button>
          </div>

          {showHints && (
            <div className="pl-3.5 pr-3.5 py-3 border border-amber-200 dark:border-amber-900/60 border-l-[3px] border-l-amber-500 rounded-r-lg bg-amber-50/70 dark:bg-amber-950/35 space-y-2">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-900 dark:text-amber-200">
                Book Hints · Step 0{activeStep}
              </div>
              <ul className="space-y-1.5 text-xs leading-relaxed text-[#444444] dark:text-[#ced4da]">
                {currentHints.map((h, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {showSampleDiagram && (
            <MermaidDiagram
              chart={prompt.sampleMermaid}
              title={`Reference · Ch ${String(prompt.chapterId).padStart(2, '0')}`}
              theme={theme}
              minHeight={180}
            />
          )}
        </aside>
      </div>

      {/* AI Interviewer Grader & Follow-up Chat */}
      <AIInterviewGrader
        prompt={prompt}
        step1Notes={step1Notes}
        step2Notes={step2Notes}
        step2Diagram={step2Diagram}
        step3Notes={step3Notes}
        step4Notes={step4Notes}
        checkedStep1={checkedStep1}
        checkedStep4={checkedStep4}
        aiFeedback={aiFeedback}
        aiGradedAt={aiGradedAt}
        aiModel={aiModel}
        followUpMessages={aiFollowUpMessages}
        aiSettings={aiSettings}
        onGraded={handleAIGraded}
        onUpdateFollowUps={handleUpdateFollowUps}
        onOpenAISettings={onOpenAISettings}
      />
    </div>
  );
};
