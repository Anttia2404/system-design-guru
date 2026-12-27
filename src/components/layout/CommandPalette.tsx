import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, BookOpen, FlaskConical, Timer, Layers, CornerDownLeft } from 'lucide-react';
import { CHAPTERS } from '../../data/chapters';
import { LabId } from '../../types';
import { MainView } from './Sidebar';

interface CommandItem {
  id: string;
  group: 'Chapters' | 'Interactive Labs' | 'Views';
  code?: string;
  title: string;
  subtitle: string;
  keywords: string;
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onOpenChapter: (id: number) => void;
  onOpenLab: (lab: LabId) => void;
  onOpenView: (view: MainView) => void;
}

const LAB_COMMANDS: { id: LabId; code: string; title: string; subtitle: string }[] = [
  { id: 'zero-to-millions', code: 'L1', title: 'Zero to Millions Stepper', subtitle: 'Ch 01 — 10 giai đoạn mở rộng hệ thống' },
  { id: 'back-of-envelope', code: 'L2', title: 'Back-of-the-Envelope Calculator', subtitle: 'Ch 02 — QPS, Storage, Latency, SLA' },
  { id: 'rate-limiter', code: 'L4', title: 'Rate Limiter Playground', subtitle: 'Ch 04 — Token Bucket & Fixed Window 429' },
  { id: 'consistent-hashing', code: 'L5', title: 'Consistent Hashing Ring', subtitle: 'Ch 05 — Vòng tròn Hash Ring & Virtual Nodes' },
  { id: 'snowflake', code: 'L7', title: 'Snowflake 64-bit Inspector', subtitle: 'Ch 07 — Giải phẫu 1+41+5+5+12 bits' },
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  onOpenChapter,
  onOpenLab,
  onOpenView,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items: CommandItem[] = useMemo(() => {
    const viewItems: CommandItem[] = [
      {
        id: 'view-dashboard',
        group: 'Views',
        code: '00',
        title: 'Catalog 16 Chương (Trang chủ)',
        subtitle: 'Danh mục toàn bộ 16 chương theo 3 phần',
        keywords: 'dashboard catalog index home',
        onSelect: () => onOpenView('dashboard'),
      },
      {
        id: 'view-interview',
        group: 'Views',
        code: '45M',
        title: 'Mock Interview 45 phút',
        subtitle: 'Luyện phỏng vấn 4 bước kèm AI chấm bài',
        keywords: 'mock interview timer 45m',
        onSelect: () => onOpenView('interview'),
      },
      {
        id: 'view-flashcards',
        group: 'Views',
        code: 'FC',
        title: 'Flashcards & Quick Quiz',
        subtitle: 'Ôn tập chủ động 24 câu hỏi phỏng vấn',
        keywords: 'flashcards quiz recall',
        onSelect: () => onOpenView('flashcards'),
      },
    ];

    const labItems: CommandItem[] = LAB_COMMANDS.map((l) => ({
      id: `lab-${l.id}`,
      group: 'Interactive Labs',
      code: l.code,
      title: l.title,
      subtitle: l.subtitle,
      keywords: `${l.title} ${l.subtitle} lab`,
      onSelect: () => onOpenLab(l.id),
    }));

    const chapterItems: CommandItem[] = CHAPTERS.map((ch) => ({
      id: `ch-${ch.id}`,
      group: 'Chapters',
      code: String(ch.id).padStart(2, '0'),
      title: ch.title,
      subtitle: ch.vietnameseTitle,
      keywords: `${ch.id} ch ${ch.id} ${ch.title} ${ch.vietnameseTitle} ${ch.tags.join(' ')}`,
      onSelect: () => onOpenChapter(ch.id),
    }));

    return [...chapterItems, ...labItems, ...viewItems];
  }, [onOpenChapter, onOpenLab, onOpenView]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter(
        (it) =>
          it.title.toLowerCase().includes(q) ||
          it.subtitle.toLowerCase().includes(q) ||
          it.keywords.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[selectedIdx]) {
      e.preventDefault();
      filtered[selectedIdx].onSelect();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
      onKeyDown={handleKeyDown}
    >
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded border border-[#ecf0f1] dark:border-[#34383f] bg-white dark:bg-[#25282c] shadow-lg overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 h-12 border-b border-[#ecf0f1] dark:border-[#34383f]">
          <Search className="w-4 h-4 text-[#e74c3c] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm chương, thuật ngữ (Redis, CAP, 301...) hoặc phòng Lab..."
            className="flex-1 bg-transparent text-sm text-[#212529] dark:text-white placeholder:text-[#999999] focus:outline-none"
          />
          <kbd className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#eeeeee] dark:bg-[#34383f] text-[#666666] dark:text-[#ced4da]">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto py-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#999999]">
              Không tìm thấy kết quả cho &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === selectedIdx;
              const Icon =
                item.group === 'Chapters'
                  ? BookOpen
                  : item.group === 'Interactive Labs'
                  ? FlaskConical
                  : item.id === 'view-interview'
                  ? Timer
                  : Layers;

              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => {
                    item.onSelect();
                    onClose();
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors duration-100 ${
                    active ? 'bg-[#fef5f4] dark:bg-[#e74c3c]/15' : 'bg-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#e74c3c]' : 'text-[#999999]'
                    }`}
                  />
                  {item.code && (
                    <span
                      className={`font-mono text-xs w-7 shrink-0 tabular-nums ${
                        active ? 'text-[#e74c3c] font-bold' : 'text-[#999999]'
                      }`}
                    >
                      {item.code}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-sm font-bold truncate ${
                        active ? 'text-[#e74c3c]' : 'text-[#212529] dark:text-white'
                      }`}
                    >
                      {item.title}
                    </div>
                    <div className="text-xs text-[#7f8c8d] truncate">{item.subtitle}</div>
                  </div>
                  {active && <CornerDownLeft className="w-3.5 h-3.5 text-[#e74c3c] shrink-0" />}
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-[#ecf0f1] dark:border-[#34383f] bg-[#f8f9fa] dark:bg-[#1c1e21] flex items-center justify-between text-xs text-[#7f8c8d]">
          <span>↑↓ di chuyển · Enter mở</span>
          <span>16 Chương · 5 Phòng Lab</span>
        </div>
      </div>
    </div>
  );
};
