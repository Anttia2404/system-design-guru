import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MessageSquare,
  X,
  Send,
  Square,
  Trash2,
  Settings2,
  Maximize2,
  Minimize2,
  RefreshCw,
  Sparkles,
  BookOpen,
  FlaskConical,
  Timer,
  GraduationCap,
  LayoutGrid,
} from 'lucide-react';
import {
  AIProviderUsed,
  ChatMessage,
  LabId,
  OllamaSettings,
  StudyContextSnapshot,
} from '../../types';
import { getChapterById } from '../../data/chapters';
import { streamSmartAIChat } from '../../services/aiRouter';
import { VIETNAMESE_COACH_SYSTEM_SUFFIX } from '../../services/ollama';
import { DEFAULT_GEMINI_MODEL } from '../../hooks/useAppStore';
import { MarkdownRenderer } from '../common/MarkdownRenderer';

interface StudyChatbotWidgetProps {
  studyContext: StudyContextSnapshot;
  aiSettings: OllamaSettings;
  onUpdateAISettings: (patch: Partial<OllamaSettings>) => void;
  onOpenAISettings: () => void;
}

interface WidgetMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  provider?: AIProviderUsed;
  model?: string;
  switchedFromGemini?: boolean;
  recoveredToGemini?: boolean;
}

const LAB_LABELS: Record<LabId, { name: string; chapterId: number; summary: string }> = {
  'zero-to-millions': {
    name: 'Zero-to-Millions 10-Stage Stepper',
    chapterId: 1,
    summary: 'Mô phỏng mở rộng kiến trúc 10 bước từ Single Server → DB tách riêng → Load Balancer → Replication → Cache → CDN → Stateless → Multi-DC → Message Queue → Sharding.',
  },
  'back-of-envelope': {
    name: 'Back-of-the-Envelope Calculator',
    chapterId: 2,
    summary: 'Máy tính QPS, Peak QPS (2x), Storage 1 ngày / 5 năm, Cache 20%, kèm bảng Power of 2, Latency Numbers và SLA Downtime (99% → 99.9999%).',
  },
  'rate-limiter': {
    name: 'Rate Limiter Playground',
    chapterId: 4,
    summary: 'Mô phỏng gửi request thực tế vào Token Bucket và Fixed Window Counter, quan sát HTTP 200 OK vs 429 Too Many Requests và X-Ratelimit-* headers.',
  },
  'consistent-hashing': {
    name: 'Consistent Hashing Ring',
    chapterId: 5,
    summary: 'Vòng Hash Ring tương tác cho phép thêm/xóa Node, chỉnh số Virtual Nodes và quan sát độ lệch chuẩn (σ) cùng tỷ lệ key di chuyển tối thiểu k/n.',
  },
  snowflake: {
    name: 'Snowflake 64-bit Inspector',
    chapterId: 7,
    summary: 'Bộ sinh và giải mã Twitter Snowflake ID 64-bit theo 5 cụm bit: 1b Sign + 41b Timestamp (~69 năm) + 5b Datacenter + 5b Machine + 12b Sequence (4,096 ID/ms).',
  },
};

export const StudyChatbotWidget: React.FC<StudyChatbotWidgetProps> = ({
  studyContext,
  aiSettings,
  onUpdateAISettings,
  onOpenAISettings,
}) => {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [messages, setMessages] = useState<WidgetMessage[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [liveReply, setLiveReply] = useState('');
  const [liveProvider, setLiveProvider] = useState<{
    provider: AIProviderUsed;
    model: string;
    notice?: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Live 1-second tick only while Gemini cooldown is active so countdown stays fresh
  const cooldownUntil = aiSettings.geminiCooldownUntil ?? 0;
  const cooldownSecondsLeft = Math.max(0, Math.ceil((cooldownUntil - nowTick) / 1000));
  const hasGeminiKey = Boolean(aiSettings.geminiApiKey?.trim());
  const geminiInCooldown = hasGeminiKey && cooldownSecondsLeft > 0;

  useEffect(() => {
    if (!hasGeminiKey || cooldownUntil <= Date.now()) return;
    setNowTick(Date.now());
    const id = window.setInterval(() => {
      const t = Date.now();
      setNowTick(t);
      if (t >= cooldownUntil) {
        window.clearInterval(id);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [hasGeminiKey, cooldownUntil]);

  // Global shortcut Ctrl/Cmd + / to toggle study chatbot
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, liveReply, open]);

  // Derive live human-readable learning context + smart quick prompts
  const contextMeta = useMemo(() => {
    if (studyContext.view === 'chapter' && studyContext.chapterId) {
      const ch = getChapterById(studyContext.chapterId);
      if (ch) {
        return {
          icon: BookOpen,
          badge: `Ch ${String(ch.id).padStart(2, '0')} · ${ch.title}`,
          quickPrompts: [
            `Giải thích dễ hiểu trọng tâm Chương ${ch.id} bằng ví dụ đời thường`,
            `Hỏi tôi 2 câu vặn phỏng vấn hay gặp nhất ở Chương ${ch.id}`,
            studyContext.note?.trim()
              ? 'Kiểm tra ghi chú Markdown hiện tại của tôi xem có thiếu ý nào không'
              : `Tóm tắt nhanh Trade-offs quan trọng nhất của Chương ${ch.id}`,
          ],
        };
      }
    }

    if (studyContext.view === 'labs' && studyContext.labId) {
      const lab = LAB_LABELS[studyContext.labId];
      return {
        icon: FlaskConical,
        badge: `Lab · ${lab.name}`,
        quickPrompts: [
          `Giải thích ý nghĩa các thông số trong ${lab.name}`,
          'Bài học thực chiến nào cần nhớ từ Lab này khi đi phỏng vấn?',
          'Cho tôi 1 kịch bản sự cố thực tế để thử mô phỏng trong Lab này',
        ],
      };
    }

    if (studyContext.view === 'interview') {
      const ch = studyContext.interviewChapterId
        ? getChapterById(studyContext.interviewChapterId)
        : undefined;
      return {
        icon: Timer,
        badge: ch ? `Mock 45p · ${ch.title}` : 'Mock Interview 45p',
        quickPrompts: [
          'Gợi ý các câu hỏi cần hỏi lại Interviewer ở Step 1 (không spoil bài giải)',
          'Ước lượng Back-of-the-Envelope nhanh cho đề bài này thế nào?',
          'Các Red Flags cần tránh khi thiết kế đề này là gì?',
        ],
      };
    }

    if (studyContext.view === 'flashcards') {
      return {
        icon: GraduationCap,
        badge: `Flashcards (${studyContext.weakFlashcardsCount} thẻ cần ôn)`,
        quickPrompts: [
          'Đố nhanh tôi 3 câu hỏi tình huống System Design ngẫu nhiên',
          'So sánh nhanh các Trade-off dễ nhầm nhất trong 16 chương',
          'Mẹo ghi nhớ bảng Latency Numbers và SLA Nines nhanh nhất',
        ],
      };
    }

    return {
      icon: LayoutGrid,
      badge: `Catalog · Đã nắm vững ${studyContext.masteredCount}/16`,
      quickPrompts: [
        'Tôi mới bắt đầu học System Design, nên đi theo lộ trình nào?',
        'Dựa trên tiến độ hiện tại của tôi, hôm nay tôi nên học chương nào?',
        'Tóm tắt bản đồ liên kết giữa 3 phần của cuốn sách Alex Xu',
      ],
    };
  }, [studyContext]);

  const buildDynamicSystemPrompt = (): string => {
    const baseIntro = `Bạn là Trợ lý Học tập AI (Study Chatbot) tích hợp trực tiếp trong ứng dụng "System Design Guru" dựa trên cuốn sách "System Design Interview (2nd Edition)" của Alex Xu.
Tiến độ tổng hiện tại của người học: ${studyContext.masteredCount}/16 chương đã nắm vững, ${studyContext.inProgressCount} chương đang học, ${studyContext.weakFlashcardsCount} flashcard cần ôn lại.`;

    let screenContext = '';

    if (studyContext.view === 'chapter' && studyContext.chapterId) {
      const ch = getChapterById(studyContext.chapterId);
      if (ch) {
        const concepts = ch.keyConcepts
          .map((k) => `- ${k.term}: ${k.explanation}`)
          .join('\n');
        const tradeoffs = ch.tradeoffs
          .map((t) => `- ${t.title}: ${t.rows.map((r) => r.aspect).join(', ')}`)
          .join('\n');

        screenContext = `
NGỮ CẢNH HIỆN TẠI — NGƯỜI HỌC ĐANG ĐỌC CHƯƠNG ${ch.id}: ${ch.title} (${ch.vietnameseTitle})
- Trạng thái học chương này: ${studyContext.chapterStatus ?? 'not_started'}
- Tổng quan: ${ch.overview}
- Ví dụ đời thường trong bài: ${ch.beginnerAnalogy ? `${ch.beginnerAnalogy.title} — ${ch.beginnerAnalogy.story}` : 'Không có'}
- 4 bước chính của chương:
  * Step 1 (Scope): ${ch.steps.step1.summary}
  * Step 2 (High-Level): ${ch.steps.step2.summary}
  * Step 3 (Deep Dive): ${ch.steps.step3.summary}
  * Step 4 (Wrap Up): ${ch.steps.step4.summary}
- Từ khóa cốt lõi:
${concepts}
${tradeoffs ? `- Bảng Trade-offs trong bài:\n${tradeoffs}` : ''}
- Ghi chú Markdown cá nhân của người học ở chương này:
${studyContext.note?.trim() ? `\`\`\`markdown\n${studyContext.note.trim().slice(0, 2000)}\n\`\`\`` : '(Chưa có ghi chú)'}`;
      }
    } else if (studyContext.view === 'labs' && studyContext.labId) {
      const lab = LAB_LABELS[studyContext.labId];
      const ch = getChapterById(lab.chapterId);
      screenContext = `
NGỮ CẢNH HIỆN TẠI — NGƯỜI HỌC ĐANG THỰC HÀNH PHÒNG LAB TƯƠNG TÁC: ${lab.name} (thuộc Chương ${lab.chapterId}${ch ? `: ${ch.title}` : ''})
- Mô tả Lab: ${lab.summary}
- Hãy giải thích trực quan gắn với các nút bấm, tham số và kết quả mô phỏng mà người học đang tương tác.`;
    } else if (studyContext.view === 'interview') {
      const ch = studyContext.interviewChapterId
        ? getChapterById(studyContext.interviewChapterId)
        : undefined;
      screenContext = `
NGỮ CẢNH HIỆN TẠI — NGƯỜI HỌC ĐANG Ở CHẾ ĐỘ MOCK INTERVIEW 45 PHÚT${ch ? ` (Đề bài: Chương ${ch.id} — ${ch.title})` : ''}
- Vai trò của bạn: Huấn luyện viên phỏng vấn (Coach). Ưu tiên gợi mở tư duy theo khung 4 bước (Scope → High-Level → Deep Dive → Wrap Up), chỉ đưa đáp án đầy đủ khi người học yêu cầu trực tiếp.`;
    } else if (studyContext.view === 'flashcards') {
      screenContext = `
NGỮ CẢNH HIỆN TẠI — NGƯỜI HỌC ĐANG ÔN TẬP FLASHCARDS & QUIZ (có ${studyContext.weakFlashcardsCount} thẻ đánh dấu cần ôn lại).
- Hãy trả lời ngắn gọn, súc tích theo kiểu Active Recall để người học dễ thuộc và phản xạ nhanh khi phỏng vấn.`;
    } else {
      screenContext = `
NGỮ CẢNH HIỆN TẠI — NGƯỜI HỌC ĐANG Ở TRANG CATALOG TỔNG QUAN (16 chương).
- Giúp người học chọn chương tiếp theo hợp lý, giải đáp câu hỏi tổng quan về kiến trúc hệ thống hoặc cách dùng ứng dụng.`;
    }

    return `${baseIntro}\n${screenContext}\n\n${VIETNAMESE_COACH_SYSTEM_SUFFIX}`;
  };

  const handleSend = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isStreaming) return;
    setError(null);

    if (!hasGeminiKey && !aiSettings.selectedModel) {
      setError('Chưa có Gemini API Key và chưa chọn model Ollama. Hãy mở Cài đặt AI để cấu hình.');
      return;
    }

    const userMsg: WidgetMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');

    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);
    setLiveReply('');
    setLiveProvider(null);

    const apiMessages: ChatMessage[] = [
      { role: 'system', content: buildDynamicSystemPrompt() },
      ...nextHistory.slice(-12).map((m) => ({ role: m.role, content: m.content })),
    ];

    try {
      const result = await streamSmartAIChat({
        settings: aiSettings,
        messages: apiMessages,
        signal: controller.signal,
        timeoutMs: 60_000,
        onChunk: (full) => setLiveReply(full),
        onSettingsPatch: onUpdateAISettings,
        onProviderEvent: (ev) => {
          let notice: string | undefined;
          if (ev.switchedFromGemini) {
            const sec = ev.cooldownUntil
              ? Math.max(1, Math.ceil((ev.cooldownUntil - Date.now()) / 1000))
              : 60;
            notice = `${ev.reason || 'Gemini hết lượt miễn phí'} → đã tự động chuyển sang Ollama (${ev.model}), sẽ tự thử lại Gemini sau ~${sec}s.`;
          } else if (ev.recoveredToGemini) {
            notice = `Gemini đã có lượt trở lại — tự động chuyển về ${ev.model}!`;
          }
          setLiveProvider({
            provider: ev.provider,
            model: ev.model,
            notice,
          });
        },
      });

      if (result.text.trim()) {
        setMessages([
          ...nextHistory,
          {
            id: `a_${Date.now()}`,
            role: 'assistant',
            content: result.text,
            provider: result.provider,
            model: result.model,
            switchedFromGemini: result.switchedFromGemini,
            recoveredToGemini: result.recoveredToGemini,
          },
        ]);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        if (liveReply.trim()) {
          setMessages([
            ...nextHistory,
            {
              id: `a_${Date.now()}`,
              role: 'assistant',
              content: liveReply,
              provider: liveProvider?.provider,
              model: liveProvider?.model,
            },
          ]);
        }
      } else {
        setError(err instanceof Error ? err.message : 'Lỗi kết nối AI.');
      }
    } finally {
      setIsStreaming(false);
      setLiveReply('');
      setLiveProvider(null);
      abortRef.current = null;
    }
  };

  const handleResetGeminiCooldownNow = () => {
    onUpdateAISettings({ geminiCooldownUntil: 0, geminiCooldownReason: '' });
    setNowTick(Date.now());
  };

  const ContextIcon = contextMeta.icon;

  return (
    <>
      {/* Floating Launcher Button (Refactoring.Guru Coral Pill) */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="Mở Trợ lý AI học tập (Ctrl+/)"
          className="fixed bottom-5 right-5 z-40 h-12 px-4 rounded-full bg-[#e74c3c] hover:bg-[#d63d2d] text-white shadow-lg border-2 border-white/25 inline-flex items-center gap-2.5 text-sm font-bold transition-transform duration-150 hover:scale-[1.03]"
        >
          <span className="relative flex items-center justify-center">
            <MessageSquare className="w-4 h-4" />
            <span
              className={`absolute -top-1 -right-1 w-2 h-2 rounded-full border border-[#e74c3c] ${
                hasGeminiKey && !geminiInCooldown
                  ? 'bg-[#b8f28b]'
                  : geminiInCooldown
                  ? 'bg-[#ffe082]'
                  : 'bg-white'
              }`}
            />
          </span>
          <span>Hỏi AI</span>
          <span className="hidden sm:inline font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/20 text-white/90">
            Ctrl+/
          </span>
        </button>
      )}

      {/* Floating Study Chatbot Window */}
      {open && (
        <div
          className={`fixed z-40 bottom-4 right-4 flex flex-col rounded-lg border border-[#e5e5e5] dark:border-[#34383f] bg-white dark:bg-[#25282c] shadow-2xl overflow-hidden transition-all duration-150 ${
            expanded
              ? 'w-[calc(100vw-2rem)] sm:w-[640px] h-[min(82vh,760px)]'
              : 'w-[calc(100vw-2rem)] sm:w-[420px] h-[min(76vh,620px)]'
          }`}
        >
          {/* Crimson Refactoring.Guru Header */}
          <div className="px-4 py-3 bg-[#e74c3c] dark:bg-[#b53226] text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded bg-black/20 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <div className="text-[14.5px] font-bold leading-tight truncate">
                  Trợ lý học System Design
                </div>
                <div className="text-[11px] text-white/85 truncate flex items-center gap-1 mt-0.5">
                  <ContextIcon className="w-3 h-3 shrink-0" />
                  <span className="truncate">{contextMeta.badge}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={onOpenAISettings}
                title="Cài đặt Gemini API & Ollama"
                className="p-1.5 rounded text-white/85 hover:text-white hover:bg-white/15"
              >
                <Settings2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setExpanded((e) => !e)}
                title={expanded ? 'Thu gọn khung chat' : 'Mở rộng khung chat'}
                className="hidden sm:inline-flex p-1.5 rounded text-white/85 hover:text-white hover:bg-white/15"
              >
                {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              {messages.length > 0 && !isStreaming && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  title="Xóa lịch sử trò chuyện"
                  className="p-1.5 rounded text-white/85 hover:text-white hover:bg-white/15"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Đóng chatbot"
                className="p-1.5 rounded text-white/85 hover:text-white hover:bg-white/15"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live Smart Provider Status Bar (Gemini Primary <-> Ollama Auto-Fallback) */}
          <div className="px-3.5 py-2 border-b border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
            {hasGeminiKey && !geminiInCooldown ? (
              <div className="flex items-center gap-1.5 text-[#45670d] dark:text-emerald-400 font-bold min-w-0">
                <span className="w-2 h-2 rounded-full bg-[#45670d] dark:bg-emerald-400 shrink-0" />
                <span className="truncate">
                  Ưu tiên: {aiSettings.geminiModel || DEFAULT_GEMINI_MODEL}
                </span>
                <span className="text-[#999999] font-normal hidden sm:inline">
                  (Dự phòng: Ollama)
                </span>
              </div>
            ) : geminiInCooldown ? (
              <div className="flex items-center justify-between gap-2 w-full">
                <div className="flex items-center gap-1.5 text-[#b45309] dark:text-amber-400 font-bold min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#f39c12] animate-pulse shrink-0" />
                  <span className="truncate tabular-nums">
                    Ollama dự phòng · Thử lại Gemini sau {cooldownSecondsLeft}s
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleResetGeminiCooldownNow}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#f39c12]/50 bg-[#fef9f0] dark:bg-[#352e21] text-[10px] font-bold text-[#b45309] dark:text-amber-300 hover:border-[#e74c3c] shrink-0"
                >
                  <RefreshCw className="w-2.5 h-2.5" /> Thử ngay
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 w-full">
                <div className="flex items-center gap-1.5 text-[#555555] dark:text-[#ced4da] min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#e74c3c] shrink-0" />
                  <span className="truncate font-mono text-[10.5px]">
                    Ollama: {aiSettings.selectedModel || 'Chưa chọn'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenAISettings}
                  className="px-2 py-0.5 rounded bg-[#fef5f4] dark:bg-[#e74c3c]/20 border border-[#f5c6c1] dark:border-[#e74c3c]/40 text-[10.5px] font-bold text-[#e74c3c] hover:bg-[#e74c3c] hover:text-white transition-colors shrink-0"
                >
                  + Nhập Gemini Key
                </button>
              </div>
            )}
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {error && (
              <div className="p-2.5 rounded border border-[#f5c6c1] dark:border-[#e74c3c]/40 border-l-[3px] border-l-[#e74c3c] bg-[#fef5f4] dark:bg-[#3a2424]/50 text-xs text-[#aa0000] dark:text-red-300 space-y-1">
                <div>{error}</div>
                <button
                  type="button"
                  onClick={onOpenAISettings}
                  className="font-bold underline"
                >
                  Mở Cài đặt AI
                </button>
              </div>
            )}

            {messages.length === 0 && !isStreaming && (
              <div className="space-y-3 py-1">
                <div className="p-3 rounded border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] text-xs text-[#444444] dark:text-[#ced4da] leading-relaxed">
                  Mình đang theo dõi trực tiếp màn hình học hiện tại của bạn (
                  <strong className="text-[#212529] dark:text-white">{contextMeta.badge}</strong>
                  ). Cứ hỏi bất cứ chỗ nào chưa rõ — hệ thống ưu tiên gọi{' '}
                  <strong>Gemini API</strong>, tự động chuyển sang <strong>Ollama</strong> nếu hết lượt miễn phí và tự quay lại Gemini khi có lượt!
                </div>

                <div className="space-y-1.5">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#999999]">
                    Gợi ý câu hỏi theo bài đang xem
                  </div>
                  {contextMeta.quickPrompts.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleSend(q)}
                      className="w-full text-left px-3 py-2 rounded border border-[#eeeeee] dark:border-[#34383f] bg-white dark:bg-[#1e2125] hover:border-[#ea6153] hover:text-[#e74c3c] text-xs text-[#444444] dark:text-[#e5e7eb] transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-3 rounded border ${
                  m.role === 'user'
                    ? 'bg-[#fef5f4] dark:bg-[#3a2424]/45 border-[#f5c6c1] dark:border-[#e74c3c]/40 ml-7'
                    : 'bg-[#fafafa] dark:bg-[#1e2125] border-[#eeeeee] dark:border-[#34383f] mr-2'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad]">
                    {m.role === 'user' ? 'Bạn' : 'AI Coach'}
                  </span>
                  {m.role === 'assistant' && m.provider && (
                    <span
                      className={`font-mono text-[9.5px] font-bold px-1.5 py-0.5 rounded ${
                        m.provider === 'gemini'
                          ? 'bg-[#eef7ee] dark:bg-[#233126] text-[#45670d] dark:text-emerald-400'
                          : 'bg-[#fef9f0] dark:bg-[#352e21] text-[#b45309] dark:text-amber-300'
                      }`}
                    >
                      {m.provider === 'gemini' ? `Gemini · ${m.model}` : `Ollama · ${m.model}`}
                    </span>
                  )}
                </div>

                {m.switchedFromGemini && (
                  <div className="mb-2 px-2 py-1 rounded bg-[#fef9f0] dark:bg-[#352e21] border border-[#f39c12]/40 text-[10.5px] text-[#b45309] dark:text-amber-300">
                    Gemini tạm hết lượt miễn phí → tự động trả lời bằng Ollama (sẽ tự quay lại Gemini sau cooldown).
                  </div>
                )}
                {m.recoveredToGemini && (
                  <div className="mb-2 px-2 py-1 rounded bg-[#eef7ee] dark:bg-[#233126] border border-[#45670d]/40 text-[10.5px] text-[#45670d] dark:text-emerald-300">
                    ✓ Đã có lượt Gemini trở lại — tự động chuyển về Gemini!
                  </div>
                )}

                <MarkdownRenderer content={m.content} />
              </div>
            ))}

            {isStreaming && (
              <div className="p-3 rounded border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] mr-2 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#e74c3c]">
                    AI Coach đang trả lời...
                  </span>
                  {liveProvider && (
                    <span
                      className={`font-mono text-[9.5px] font-bold px-1.5 py-0.5 rounded ${
                        liveProvider.provider === 'gemini'
                          ? 'bg-[#eef7ee] dark:bg-[#233126] text-[#45670d] dark:text-emerald-400'
                          : 'bg-[#fef9f0] dark:bg-[#352e21] text-[#b45309] dark:text-amber-300'
                      }`}
                    >
                      {liveProvider.provider === 'gemini'
                        ? `Gemini · ${liveProvider.model}`
                        : `Ollama · ${liveProvider.model}`}
                    </span>
                  )}
                </div>
                {liveProvider?.notice && (
                  <div className="px-2 py-1 rounded bg-[#fef9f0] dark:bg-[#352e21] border border-[#f39c12]/40 text-[10.5px] text-[#b45309] dark:text-amber-300">
                    {liveProvider.notice}
                  </div>
                )}
                <MarkdownRenderer content={liveReply} streaming />
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="p-3 border-t border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isStreaming}
              placeholder="Hỏi bất cứ điều gì về bài đang học..."
              className="flex-1 h-9 px-3 rounded border border-[#e5e5e5] dark:border-[#3f444d] bg-white dark:bg-[#25282c] text-xs text-[#212529] dark:text-white placeholder:text-[#999999] focus:outline-none focus:border-[#e74c3c]"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="h-9 px-3 rounded bg-[#212529] hover:bg-black text-white text-xs font-bold inline-flex items-center gap-1"
              >
                <Square className="w-3 h-3 fill-current" /> Dừng
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="h-9 px-3.5 rounded bg-[#e74c3c] hover:bg-[#d63d2d] disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" /> Gửi
              </button>
            )}
          </form>
        </div>
      )}
    </>
  );
};
