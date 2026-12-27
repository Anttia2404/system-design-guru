import React from 'react';
import {
  Search,
  X,
  LayoutGrid,
  FlaskConical,
  Timer,
  GraduationCap,
  Compass,
  Boxes,
  Globe,
} from 'lucide-react';
import { CHAPTERS, PARTS, getChaptersByPart } from '../../data/chapters';
import { ChapterStatus } from '../../types';

export type MainView = 'dashboard' | 'chapter' | 'labs' | 'interview' | 'flashcards';

interface SidebarProps {
  activeView: MainView;
  activeChapterId: number;
  chapterStatus: Record<number, ChapterStatus>;
  bookmarks: number[];
  onSelectView: (view: MainView) => void;
  onSelectChapter: (chapterId: number) => void;
  onOpenCommandPalette: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const PART_META: Record<string, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  'part-1': { label: 'Phần 1 · Nền tảng', icon: Compass },
  'part-2': { label: 'Phần 2 · Building Blocks', icon: Boxes },
  'part-3': { label: 'Phần 3 · Hệ thống thực tế', icon: Globe },
};

/**
 * Custom System Design Guru geometric distributed-cluster brand emblem
 */
export const BrandLogoMark: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
    <rect x="2" y="2" width="60" height="60" rx="14" fill="rgba(0,0,0,0.18)" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
    <circle cx="32" cy="32" r="22" stroke="#ffffff" strokeOpacity="0.3" strokeWidth="1.6" strokeDasharray="4 3" />
    <line x1="32" y1="18" x2="18" y2="43" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
    <line x1="32" y1="18" x2="46" y2="43" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
    <line x1="18" y1="43" x2="46" y2="43" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="2.2" strokeDasharray="3 3" strokeLinecap="round" />
    <rect x="24" y="11" width="16" height="12" rx="3" fill="#ffffff" />
    <circle cx="29" cy="17" r="1.8" fill="#e74c3c" />
    <line x1="33" y1="17" x2="37" y2="17" stroke="#e74c3c" strokeWidth="2" strokeLinecap="round" />
    <circle cx="18" cy="44" r="7" fill="#ffffff" />
    <circle cx="18" cy="44" r="2.6" fill="#e74c3c" />
    <ellipse cx="46" cy="40.5" rx="7" ry="3.2" fill="#ffffff" />
    <path d="M39 40.5 V47.5 A7 3.2 0 0 0 53 47.5 V40.5" fill="#ffffff" />
    <path d="M39 44 A7 3.2 0 0 0 53 44" stroke="#e74c3c" strokeWidth="1.6" fill="none" />
  </svg>
);

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  activeChapterId,
  chapterStatus,
  bookmarks,
  onSelectView,
  onSelectChapter,
  onOpenCommandPalette,
  mobileOpen,
  onCloseMobile,
}) => {
  const masteredCount = CHAPTERS.filter((c) => chapterStatus[c.id] === 'mastered').length;
  const pct = Math.round((masteredCount / CHAPTERS.length) * 100);

  const navContent = (
    <div className="flex flex-col h-full w-[250px] shrink-0 bg-[#e74c3c] dark:bg-[#b53226] text-white select-none">
      {/* Refactoring.Guru Brand Header with Custom SVG Emblem */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/15">
        <button
          type="button"
          onClick={() => {
            onSelectView('dashboard');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left group"
        >
          <BrandLogoMark className="w-9 h-9 shrink-0 transition-transform duration-150 group-hover:scale-105" />
          <div className="min-w-0">
            <div className="text-[15.5px] font-bold tracking-wider uppercase leading-none text-white">
              SYSTEM DESIGN
            </div>
            <div className="flex items-center gap-1 mt-1 text-[10.5px] font-mono tracking-widest uppercase text-[#fef6f5]/85">
              <span>•</span>
              <span>GURU · 2ND ED</span>
              <span>•</span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1 rounded text-white/80 hover:text-white hover:bg-white/10"
          aria-label="Đóng menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Subtle Command Search inside Crimson Rail */}
      <div className="px-4 pt-3.5 pb-2">
        <button
          type="button"
          onClick={() => {
            onOpenCommandPalette();
            onCloseMobile();
          }}
          className="w-full h-8 px-2.5 rounded bg-black/15 hover:bg-black/25 flex items-center justify-between text-xs text-[#fef6f5]/90 transition-colors duration-150"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 opacity-80 shrink-0" />
            <span>Tìm nhanh...</span>
          </span>
          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/20 text-white/90">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Top-Level Main Navigation with crisp icons */}
      <div className="py-1.5 border-b border-white/15">
        {[
          { id: 'dashboard' as const, label: 'Catalog (16 Chương)', icon: LayoutGrid },
          { id: 'labs' as const, label: 'Phòng Lab tương tác', icon: FlaskConical },
          { id: 'interview' as const, label: 'Mock Interview 45p', icon: Timer },
          { id: 'flashcards' as const, label: 'Flashcards & Quiz', icon: GraduationCap },
        ].map((item) => {
          const active = activeView === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              className={`w-full px-4 py-2 text-left text-[15px] flex items-center justify-between transition-colors duration-150 ${
                active
                  ? 'bg-black/20 text-white font-bold'
                  : 'text-white/95 hover:bg-white/10 font-normal'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-white/80'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {active && <span className="font-mono text-sm shrink-0">→</span>}
            </button>
          );
        })}
      </div>

      {/* Hierarchical 3-Part 16-Chapter Tree */}
      <nav className="flex-1 overflow-y-auto py-3 space-y-4">
        {PARTS.map((part) => {
          const chapters = getChaptersByPart(part.id);
          const meta = PART_META[part.id];
          const PartIcon = meta?.icon ?? Compass;
          return (
            <div key={part.id}>
              <div className="px-4 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-white/80 flex items-center gap-2">
                <PartIcon className="w-3.5 h-3.5 text-white/75 shrink-0" />
                <span>{meta?.label ?? part.title}</span>
              </div>
              <div>
                {chapters.map((ch) => {
                  const active = activeView === 'chapter' && activeChapterId === ch.id;
                  const status = chapterStatus[ch.id] ?? 'not_started';
                  const isBookmarked = bookmarks.includes(ch.id);

                  const dotClass =
                    status === 'mastered'
                      ? 'bg-[#b8f28b]'
                      : status === 'in_progress'
                      ? 'bg-[#ffe082]'
                      : 'bg-white/25';

                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        onSelectChapter(ch.id);
                        onCloseMobile();
                      }}
                      className={`w-full pl-6 pr-4 py-1.5 text-left text-[14.5px] leading-snug flex items-center gap-2 transition-colors duration-150 ${
                        active
                          ? 'bg-black/20 text-white font-bold'
                          : 'text-[#fef6f5] hover:bg-white/10 font-normal'
                      }`}
                    >
                      <span className="font-mono text-[11px] text-white/65 w-4 shrink-0 tabular-nums">
                        {String(ch.id).padStart(2, '0')}
                      </span>
                      <span className="truncate flex-1">{ch.title}</span>
                      {isBookmarked && (
                        <span className="text-[11px] text-[#ffe082] shrink-0" title="Bookmarked">
                          ★
                        </span>
                      )}
                      {active ? (
                        <span className="font-mono text-xs text-white shrink-0">→</span>
                      ) : (
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`}
                          title={
                            status === 'mastered'
                              ? 'Đã nắm vững'
                              : status === 'in_progress'
                              ? 'Đang học'
                              : 'Chưa học'
                          }
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom Progress Bar inside Crimson Rail */}
      <div className="px-5 py-3.5 border-t border-white/15 bg-black/10">
        <div className="flex items-center justify-between text-[12px] text-white/90 mb-1.5 tabular-nums">
          <span>Tiến độ học</span>
          <span className="font-bold">
            {masteredCount}/{CHAPTERS.length} ({pct}%)
          </span>
        </div>
        <div className="h-1.5 w-full bg-black/25 rounded-full overflow-hidden">
          <div
            className="h-full bg-white transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex h-screen sticky top-0">{navContent}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full opacity-[0.97]">{navContent}</div>
        </div>
      )}
    </>
  );
};
