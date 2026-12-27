import React, { useRef, useState } from 'react';
import { Sparkles, Square, Send, Settings2 } from 'lucide-react';
import { ChatMessage, MockInterviewPrompt, OllamaSettings } from '../../types';
import { streamOllamaChat, VIETNAMESE_COACH_SYSTEM_SUFFIX } from '../../services/ollama';
import { MarkdownRenderer } from '../common/MarkdownRenderer';

interface AIInterviewGraderProps {
  prompt: MockInterviewPrompt;
  step1Notes: string;
  step2Notes: string;
  step2Diagram: string;
  step3Notes: string;
  step4Notes: string;
  checkedStep1: number[];
  checkedStep4: number[];
  aiFeedback: string;
  aiGradedAt?: string;
  aiModel?: string;
  followUpMessages: { role: 'user' | 'assistant'; content: string }[];
  aiSettings: OllamaSettings;
  onGraded: (feedback: string, model: string) => void;
  onUpdateFollowUps: (messages: { role: 'user' | 'assistant'; content: string }[]) => void;
  onOpenAISettings: () => void;
}

export const AIInterviewGrader: React.FC<AIInterviewGraderProps> = ({
  prompt,
  step1Notes,
  step2Notes,
  step2Diagram,
  step3Notes,
  step4Notes,
  checkedStep1,
  checkedStep4,
  aiFeedback,
  aiGradedAt,
  aiModel,
  followUpMessages,
  aiSettings,
  onGraded,
  onUpdateFollowUps,
  onOpenAISettings,
}) => {
  const [isGrading, setIsGrading] = useState(false);
  const [liveGrade, setLiveGrade] = useState('');
  const [isReplyingFollowUp, setIsReplyingFollowUp] = useState(false);
  const [liveFollowUp, setLiveFollowUp] = useState('');
  const [followUpInput, setFollowUpInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const buildSubmissionSummary = () => {
    const step1CheckedLabels = checkedStep1
      .map((i) => prompt.step1Checklist[i])
      .filter(Boolean);
    const step4CheckedLabels = checkedStep4
      .map((i) => prompt.step4Checklist[i])
      .filter(Boolean);

    return `Đề bài: Ch ${prompt.chapterId} — ${prompt.title}
Yêu cầu đề: ${prompt.promptStatement}

=== STEP 1: SCOPE & REQUIREMENTS ===
Checklist đã hỏi (${step1CheckedLabels.length}/${prompt.step1Checklist.length}):
${step1CheckedLabels.length ? step1CheckedLabels.map((s) => `- ${s}`).join('\n') : '(Chưa tick câu hỏi nào)'}
Ghi chú Step 1:
${step1Notes.trim() || '(Trống)'}

=== STEP 2: HIGH-LEVEL DESIGN ===
APIs & Estimation:
${step2Notes.trim() || '(Trống)'}
Sơ đồ Mermaid nháp:
\`\`\`mermaid
${step2Diagram.trim()}
\`\`\`

=== STEP 3: DEEP DIVE & TRADE-OFFS ===
${step3Notes.trim() || '(Trống)'}

=== STEP 4: WRAP UP ===
Checklist đã rà soát (${step4CheckedLabels.length}/${prompt.step4Checklist.length}):
${step4CheckedLabels.length ? step4CheckedLabels.map((s) => `- ${s}`).join('\n') : '(Chưa tick mục nào)'}
Ghi chú Step 4:
${step4Notes.trim() || '(Trống)'}`;
  };

  const handleGrade = async () => {
    setError(null);
    if (!aiSettings.selectedModel) {
      setError('Chưa chọn model Ollama. Hãy mở AI Settings để tải và chọn model.');
      return;
    }

    const submission = buildSubmissionSummary();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsGrading(true);
    setLiveGrade('');

    try {
      const result = await streamOllamaChat({
        settings: aiSettings,
        signal: controller.signal,
        timeoutMs: 60_000,
        messages: [
          {
            role: 'system',
            content: `Bạn là Staff Engineer & Bar-Raiser Interviewer chuyên chấm bài phỏng vấn System Design theo đúng khung 4 bước trong sách Alex Xu (2nd Edition).
Hãy chấm bài làm dưới đây công tâm, thẳng thắn nhưng mang tính xây dựng cao theo đúng cấu trúc Markdown sau:

## 1. Bảng điểm 4 bước (Thang 10)
- **Step 1 (Scope & Requirements):** X/10 — nhận xét cụ thể.
- **Step 2 (High-Level Design):** X/10 — nhận xét API, Estimation và sơ đồ.
- **Step 3 (Deep Dive & Trade-offs):** X/10 — nhận xét độ sâu kỹ thuật và phân tích đánh đổi.
- **Step 4 (Wrap Up):** X/10 — nhận xét bottlenecks, error cases, monitoring.
- **Tổng điểm trung bình:** X/10 (Kèm đánh giá: Strong Hire / Hire / Leaning No Hire / No Hire).

## 2. Red Flags cần khắc phục ngay
- Chỉ rõ các lỗi kinh điển nếu có (ví dụ: nhảy vào giải pháp quá sớm, thiếu Back-of-the-Envelope DAU/QPS, thiếu xử lý Single Point of Failure, Race Condition, Hotkey...).

## 3. 3 Câu hỏi vặn (Follow-up Questions)
- Đặt đúng 3 câu hỏi vặn sắc bén sát thực tế (đánh số 1, 2, 3) nhắm vào các điểm yếu hoặc chưa sâu trong bài làm để ứng viên trả lời tiếp ngay bên dưới.

${VIETNAMESE_COACH_SYSTEM_SUFFIX}`,
          },
          {
            role: 'user',
            content: submission,
          },
        ],
        onChunk: (full) => setLiveGrade(full),
      });

      if (result.trim()) {
        onGraded(result, aiSettings.selectedModel);
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setError(err instanceof Error ? err.message : 'Lỗi khi nhờ AI chấm bài.');
      }
    } finally {
      setIsGrading(false);
      abortRef.current = null;
    }
  };

  const handleSendFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = followUpInput.trim();
    if (!text || isReplyingFollowUp || isGrading) return;
    setError(null);

    if (!aiSettings.selectedModel) {
      setError('Chưa chọn model Ollama. Mở AI Settings để chọn model trước khi chat.');
      return;
    }

    const nextHistory = [...followUpMessages, { role: 'user' as const, content: text }];
    onUpdateFollowUps(nextHistory);
    setFollowUpInput('');

    const controller = new AbortController();
    abortRef.current = controller;
    setIsReplyingFollowUp(true);
    setLiveFollowUp('');

    const messages: ChatMessage[] = [
      {
        role: 'system',
        content: `Bạn là Staff Engineer đang phỏng vấn tiếp vòng Follow-up Questions cho đề bài "Ch ${prompt.chapterId}: ${prompt.title}".
Dưới đây là bài làm của ứng viên và phần chấm bài + 3 câu hỏi vặn trước đó. Hãy nhận xét câu trả lời follow-up của ứng viên một cách sâu sắc, chỉ ra điểm đúng, điểm còn thiếu về trade-offs/scalability và gợi mở tiếp nếu cần.
${VIETNAMESE_COACH_SYSTEM_SUFFIX}`,
      },
      {
        role: 'user',
        content: `Tóm tắt bài làm gốc:\n${buildSubmissionSummary()}`,
      },
      {
        role: 'assistant',
        content: aiFeedback || liveGrade,
      },
      ...nextHistory,
    ];

    try {
      const reply = await streamOllamaChat({
        settings: aiSettings,
        signal: controller.signal,
        timeoutMs: 60_000,
        messages,
        onChunk: (full) => setLiveFollowUp(full),
      });

      if (reply.trim()) {
        onUpdateFollowUps([...nextHistory, { role: 'assistant', content: reply }]);
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setError(err instanceof Error ? err.message : 'Lỗi khi phản hồi Follow-up.');
      }
    } finally {
      setIsReplyingFollowUp(false);
      setLiveFollowUp('');
      abortRef.current = null;
    }
  };

  const handleStop = () => abortRef.current?.abort();

  const displayedFeedback = isGrading ? liveGrade : aiFeedback;
  const busy = isGrading || isReplyingFollowUp;

  return (
    <section className="rounded-lg border border-[#eeeeee] dark:border-[#34383f] bg-white dark:bg-[#25282c] overflow-hidden">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125]">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-[#fef5f4] text-[#e74c3c] border border-[#f5c6c1] dark:bg-[#e74c3c]/15 dark:text-[#ea6153] dark:border-[#e74c3c]/30">
            AI INTERVIEWER
          </span>
          <h3 className="text-sm font-semibold text-[#212529] dark:text-white">
            Chấm bài 4 bước &amp; Luyện trả lời Follow-up
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAISettings}
            title="AI Settings"
            className="h-8 px-2.5 rounded-md border border-[#eeeeee] dark:border-[#3f444d] bg-white dark:bg-[#25282c] hover:border-[#ea6153] text-xs text-[#555555] dark:text-[#ced4da] inline-flex items-center"
          >
            <Settings2 className="w-3.5 h-3.5" />
          </button>

          {busy ? (
            <button
              type="button"
              onClick={handleStop}
              className="h-8 px-3 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Square className="w-3 h-3 fill-current" /> Dừng (Stop)
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGrade}
              className="h-8 px-4 rounded bg-[#d12345] hover:bg-[#b81d3b] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" /> Nhờ AI chấm bài
            </button>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-5">
        {error && (
          <div className="pl-3.5 pr-3.5 py-2.5 rounded-r-md border border-rose-200 dark:border-rose-900/60 border-l-[3px] border-l-rose-500 bg-rose-50/70 dark:bg-rose-950/35 text-xs text-rose-800 dark:text-rose-200 flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <button
              type="button"
              onClick={onOpenAISettings}
              className="font-semibold underline"
            >
              Mở AI Settings
            </button>
          </div>
        )}

        {displayedFeedback || isGrading ? (
          <div className="space-y-2">
            {!isGrading && aiGradedAt && (
              <div className="font-mono text-[11px] text-[#7f8c8d] dark:text-[#9aa3ad] pb-2 border-b border-[#eeeeee] dark:border-[#34383f] tabular-nums">
                Đã chấm lúc {new Date(aiGradedAt).toLocaleString('vi-VN')}
                {aiModel ? ` · Model: ${aiModel}` : ''} · Đã tự lưu vào lịch sử Mock Interview
              </div>
            )}
            <MarkdownRenderer content={displayedFeedback} streaming={isGrading} />
          </div>
        ) : (
          <p className="text-[13.5px] text-[#555555] dark:text-[#9aa3ad] leading-relaxed">
            Hoàn thành nháp 4 bước phía trên rồi bấm <strong className="text-[#212529] dark:text-white">&ldquo;Nhờ AI chấm bài&rdquo;</strong>. AI Interviewer sẽ chấm điểm từng bước (thang 10) theo tiêu chí Alex Xu, chỉ ra các Red Flags và đặt 3 câu hỏi vặn để bạn luyện trả lời sâu ngay tại đây.
          </p>
        )}

        {/* Follow-up Interactive Chat (appears after AI grades) */}
        {(aiFeedback || followUpMessages.length > 0) && !isGrading && (
          <div className="pt-4 border-t border-[#eeeeee] dark:border-[#34383f] space-y-3">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#e74c3c] dark:text-[#ea6153]">
              Follow-up Q&amp;A Thread
            </div>

            {followUpMessages.length > 0 && (
              <div className="space-y-3">
                {followUpMessages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-lg border text-sm ${
                      m.role === 'user'
                        ? 'bg-[#fef5f4] dark:bg-[#3a2424]/45 border-[#f5c6c1] dark:border-[#e74c3c]/40/70 ml-6'
                        : 'bg-[#fafafa] dark:bg-[#1e2125] border-[#eeeeee] dark:border-[#34383f] mr-4'
                    }`}
                  >
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad] mb-1">
                      {m.role === 'user' ? 'Câu trả lời của bạn' : 'AI Interviewer'}
                    </div>
                    <MarkdownRenderer content={m.content} />
                  </div>
                ))}
              </div>
            )}

            {isReplyingFollowUp && (
              <div className="p-3.5 rounded-lg border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] mr-4">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#e74c3c] dark:text-[#ea6153] mb-1">
                  AI Interviewer
                </div>
                <MarkdownRenderer content={liveFollowUp} streaming />
              </div>
            )}

            <form onSubmit={handleSendFollowUp} className="flex gap-2">
              <input
                type="text"
                value={followUpInput}
                onChange={(e) => setFollowUpInput(e.target.value)}
                disabled={busy}
                placeholder="Trả lời câu hỏi vặn 1, 2 hoặc 3 của interviewer..."
                className="flex-1 h-9 px-3 rounded-md border border-[#eeeeee] dark:border-[#3f444d] bg-[#fafafa] dark:bg-[#1e2125] text-xs text-[#212529] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#e74c3c]"
              />
              <button
                type="submit"
                disabled={busy || !followUpInput.trim()}
                className="h-9 px-3.5 rounded-md bg-[#e74c3c] hover:bg-[#d63d2d] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors duration-150"
              >
                <Send className="w-3.5 h-3.5" /> Gửi
              </button>
            </form>
          </div>
        )}
      </div>
    </section>
  );
};
