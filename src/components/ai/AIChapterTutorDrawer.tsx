import React, { useEffect, useRef, useState } from 'react';
import { X, Send, Square, Trash2, Settings2 } from 'lucide-react';
import { Chapter, ChatMessage, OllamaSettings } from '../../types';
import { VIETNAMESE_COACH_SYSTEM_SUFFIX } from '../../services/ollama';
import { streamSmartAIChat } from '../../services/aiRouter';
import { MarkdownRenderer } from '../common/MarkdownRenderer';

interface AIChapterTutorDrawerProps {
  open: boolean;
  onClose: () => void;
  chapter: Chapter;
  userNote: string;
  aiSettings: OllamaSettings;
  onUpdateAISettings: (patch: Partial<OllamaSettings>) => void;
  onOpenAISettings: () => void;
}

const QUICK_ACTIONS = [
  'Kiểm tra ghi chú của tôi xem có hiểu sai chỗ nào không',
  'Hỏi tôi 3 câu hỏi tình huống (scenario) về chương này',
  'Giải thích lại phần Deep Dive bằng ví dụ thực tế dễ hiểu',
];

export const AIChapterTutorDrawer: React.FC<AIChapterTutorDrawerProps> = ({
  open,
  onClose,
  chapter,
  userNote,
  aiSettings,
  onUpdateAISettings,
  onOpenAISettings,
}) => {
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [liveReply, setLiveReply] = useState('');
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Reset conversation when switching chapter
  useEffect(() => {
    abortRef.current?.abort();
    setMessages([]);
    setLiveReply('');
    setError(null);
    setIsStreaming(false);
  }, [chapter.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, liveReply]);

  if (!open) return null;

  const buildSystemPrompt = (): string => {
    const concepts = chapter.keyConcepts.map((k) => `- ${k.term}: ${k.explanation}`).join('\n');
    const step3Summary = `${chapter.steps.step3.summary}\n${chapter.steps.step3.bullets
      .slice(0, 6)
      .map((b) => `- ${b}`)
      .join('\n')}`;

    return `Bạn là Gia sư System Design (AI Chapter Tutor) am hiểu sâu cuốn sách "System Design Interview (2nd Edition)" của Alex Xu.
Người học đang đọc: Chương ${chapter.id} — ${chapter.title} (${chapter.vietnameseTitle}).

Ngữ cảnh chương hiện tại:
- Tổng quan: ${chapter.overview}
- Key Concepts:
${concepts}
- Trọng tâm Deep Dive (Step 3):
${step3Summary}

Ghi chú Markdown cá nhân hiện tại của người học cho chương này:
${userNote.trim() ? `\`\`\`markdown\n${userNote.trim()}\n\`\`\`` : '(Người học chưa viết ghi chú cho chương này — nếu họ hỏi kiểm tra ghi chú, hãy nhắc nhẹ họ ghi vài ý chính vào Notes rồi quay lại kiểm tra, đồng thời gợi ý 3 ý trọng tâm nên ghi chú).'}

${VIETNAMESE_COACH_SYSTEM_SUFFIX}`;
  };

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isStreaming) return;
    setError(null);

    if (!aiSettings.geminiApiKey?.trim() && !aiSettings.selectedModel) {
      setError('Chưa nhập Gemini API Key và chưa chọn model Ollama. Hãy mở Cài đặt AI để cấu hình.');
      return;
    }

    const nextHistory = [...messages, { role: 'user' as const, content: trimmed }];
    setMessages(nextHistory);
    setInput('');

    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);
    setLiveReply('');

    const apiMessages: ChatMessage[] = [
      { role: 'system', content: buildSystemPrompt() },
      ...nextHistory,
    ];

    try {
      const result = await streamSmartAIChat({
        settings: aiSettings,
        signal: controller.signal,
        timeoutMs: 60_000,
        messages: apiMessages,
        onChunk: (full) => setLiveReply(full),
        onSettingsPatch: onUpdateAISettings,
      });

      if (result.text.trim()) {
        setMessages([...nextHistory, { role: 'assistant', content: result.text }]);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        if (liveReply.trim()) {
          setMessages([...nextHistory, { role: 'assistant', content: liveReply }]);
        }
      } else {
        setError(err instanceof Error ? err.message : 'Lỗi kết nối Ollama.');
      }
    } finally {
      setIsStreaming(false);
      setLiveReply('');
      abortRef.current = null;
    }
  };

  const handleStop = () => abortRef.current?.abort();

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-full max-w-[460px] flex flex-col bg-white dark:bg-[#25282c] border-l border-[#eeeeee] dark:border-[#34383f] shadow-lg">
      {/* Drawer Header */}
      <div className="h-14 px-4 border-b border-[#ecf0f1] dark:border-[#34383f] bg-[#e74c3c] text-white flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-white/80 truncate">
            AI Tutor · Chương {String(chapter.id).padStart(2, '0')}
          </div>
          <div className="text-sm font-bold text-white truncate">
            {chapter.title}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenAISettings}
            title="AI Settings"
            className="p-1.5 rounded text-white/85 hover:text-white hover:bg-white/15"
          >
            <Settings2 className="w-4 h-4" />
          </button>
          {messages.length > 0 && !isStreaming && (
            <button
              type="button"
              onClick={() => setMessages([])}
              title="Xóa hội thoại"
              className="p-1.5 rounded text-white/85 hover:text-white hover:bg-white/15"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            title="Đóng AI Tutor"
            className="p-1.5 rounded text-white/85 hover:text-white hover:bg-white/15"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Context Status Strip */}
      <div className="px-4 py-2 border-b border-[#eeeeee] dark:border-[#34383f] bg-[#fef5f4] dark:bg-[#3a2424]/35 flex items-center justify-between text-[11px] font-mono text-[#555555] dark:text-[#ced4da] shrink-0">
        <span>
          Ngữ cảnh: Ch {String(chapter.id).padStart(2, '0')} + Notes ({userNote.trim().length} chars)
        </span>
        <span className="text-[#e74c3c] dark:text-[#ea6153] truncate max-w-[140px]">
          {aiSettings.selectedModel || 'No model'}
        </span>
      </div>

      {/* Quick Actions */}
      <div className="px-4 py-3 border-b border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] space-y-1.5 shrink-0">
        <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad]">
          Quick Actions
        </div>
        <div className="flex flex-col gap-1.5">
          {QUICK_ACTIONS.map((action) => (
            <button
              key={action}
              type="button"
              disabled={isStreaming}
              onClick={() => sendPrompt(action)}
              className="w-full text-left px-3 py-1.5 rounded-md border border-[#eeeeee] dark:border-[#3f444d] bg-white dark:bg-[#25282c] hover:border-[#ea6153] hover:text-[#e74c3c] dark:hover:text-[#ea6153] disabled:opacity-45 text-xs text-[#444444] dark:text-[#e5e7eb] transition-colors duration-150"
            >
              {action}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {error && (
          <div className="pl-3 pr-3 py-2 rounded-r-md border border-rose-200 dark:border-rose-900/60 border-l-[3px] border-l-rose-500 bg-rose-50/70 dark:bg-rose-950/35 text-xs text-rose-800 dark:text-rose-200 space-y-1">
            <div>{error}</div>
            <button
              type="button"
              onClick={onOpenAISettings}
              className="font-semibold underline"
            >
              Mở AI Settings
            </button>
          </div>
        )}

        {messages.length === 0 && !isStreaming && (
          <div className="text-xs text-[#7f8c8d] dark:text-[#9aa3ad] leading-relaxed py-4">
            Chọn một Quick Action phía trên hoặc đặt câu hỏi bất kỳ về <strong className="text-[#444444] dark:text-[#e5e7eb]">{chapter.title}</strong>. Gia sư AI đã đọc sẵn nội dung chương và ghi chú Markdown của bạn.
          </div>
        )}

        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`p-3 rounded-lg border ${
              m.role === 'user'
                ? 'bg-[#fef5f4] dark:bg-[#3a2424]/45 border-[#f5c6c1] dark:border-[#e74c3c]/40/70 ml-6'
                : 'bg-[#fafafa] dark:bg-[#1e2125] border-[#eeeeee] dark:border-[#34383f] mr-2'
            }`}
          >
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad] mb-1">
              {m.role === 'user' ? 'Bạn' : 'AI Tutor'}
            </div>
            <MarkdownRenderer content={m.content} />
          </div>
        ))}

        {isStreaming && (
          <div className="p-3 rounded-lg border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] mr-2">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#e74c3c] dark:text-[#ea6153] mb-1">
              AI Tutor
            </div>
            <MarkdownRenderer content={liveReply} streaming />
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Footer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        className="p-3 border-t border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isStreaming}
          placeholder="Hỏi AI Tutor về chương này..."
          className="flex-1 h-9 px-3 rounded-md border border-[#eeeeee] dark:border-[#3f444d] bg-white dark:bg-[#25282c] text-xs text-[#212529] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#e74c3c]"
        />
        {isStreaming ? (
          <button
            type="button"
            onClick={handleStop}
            className="h-9 px-3 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1"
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
  );
};
