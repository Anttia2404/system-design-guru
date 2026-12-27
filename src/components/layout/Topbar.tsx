import React, { useRef, useState } from 'react';
import {
  Menu,
  Sun,
  Moon,
  Download,
  Upload,
  X,
  Check,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import { OllamaConnectionState } from '../ai/AISettingsModal';
import { BrandLogoMark } from './Sidebar';

interface TopbarProps {
  breadcrumb: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenMobileSidebar: () => void;
  onExportBackup: () => string;
  onImportBackup: (json: string) => { ok: boolean; error?: string };
  onResetAll: () => void;
  ollamaState: OllamaConnectionState;
  selectedModel: string;
  onOpenAISettings: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  breadcrumb,
  theme,
  onToggleTheme,
  onOpenMobileSidebar,
  onExportBackup,
  onImportBackup,
  onResetAll,
  ollamaState,
  selectedModel,
  onOpenAISettings,
}) => {
  const [backupOpen, setBackupOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDownloadJson = () => {
    const json = onExportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `system-design-guru-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ ok: true, msg: 'Đã xuất file JSON backup thành công.' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportBackup(String(reader.result ?? ''));
      setFeedback(
        res.ok
          ? { ok: true, msg: 'Đã khôi phục dữ liệu từ file JSON.' }
          : { ok: false, msg: res.error ?? 'Lỗi khôi phục file JSON.' }
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      {/* Desktop: crisp 64px white bar with #ecf0f1 hairline; Mobile: Refactoring.Guru #e74c3c bar */}
      <header className="sticky top-0 z-30 h-16 border-b border-[#ecf0f1] dark:border-[#2e3238] bg-[#e74c3c] text-white lg:bg-white lg:text-[#444444] dark:lg:bg-[#1c1e21] dark:lg:text-[#d8dce0] px-4 sm:px-8 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            className="lg:hidden p-1.5 -ml-1.5 rounded text-white hover:bg-white/15 transition-colors"
            aria-label="Mở menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="lg:hidden inline-flex items-center gap-2 text-[15px] font-bold tracking-wider uppercase">
            <BrandLogoMark className="w-7 h-7 shrink-0" />
            <span>System Design Guru</span>
          </span>
          <span className="hidden lg:inline text-[13px] text-[#999999] dark:text-[#8c959f] truncate">
            {breadcrumb}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Live Ollama AI Status Pill */}
          <button
            type="button"
            onClick={onOpenAISettings}
            className="h-8 px-3 rounded border border-white/30 lg:border-[#e5e7eb] dark:lg:border-[#34383f] bg-black/15 lg:bg-[#fafafa] dark:lg:bg-[#25282c] hover:border-[#ea6153] inline-flex items-center gap-2 text-xs font-medium text-white lg:text-[#444444] dark:lg:text-[#d8dce0] transition-colors duration-150"
            title="Cấu hình Ollama AI Coach"
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                ollamaState === 'online'
                  ? 'bg-[#45670d] lg:bg-[#2ecc71]'
                  : ollamaState === 'offline'
                  ? 'bg-[#aa0000] lg:bg-[#e74c3c]'
                  : ollamaState === 'checking'
                  ? 'bg-amber-400 animate-pulse'
                  : 'bg-[#bdc3c7]'
              }`}
            />
            <span className="hidden sm:inline font-mono text-[11px] max-w-[150px] truncate">
              {ollamaState === 'online'
                ? selectedModel || 'Ollama Online'
                : ollamaState === 'checking'
                ? 'Đang kết nối AI...'
                : 'AI Offline'}
            </span>
            <span className="sm:hidden text-[11px]">AI</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFeedback(null);
              setBackupOpen(true);
            }}
            className="h-8 px-3 rounded border border-white/30 lg:border-[#e5e7eb] dark:lg:border-[#34383f] bg-black/15 lg:bg-white dark:lg:bg-[#25282c] hover:border-[#ea6153] text-xs font-medium text-white lg:text-[#444444] dark:lg:text-[#d8dce0] transition-colors duration-150"
          >
            Backup
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="h-8 px-2.5 rounded border border-white/30 lg:border-[#e5e7eb] dark:lg:border-[#34383f] bg-black/15 lg:bg-white dark:lg:bg-[#25282c] hover:border-[#ea6153] inline-flex items-center gap-1.5 text-xs font-medium text-white lg:text-[#444444] dark:lg:text-[#d8dce0] transition-colors duration-150"
            title={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-[#f39c12]" />
                <span className="hidden sm:inline">Sáng</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-white lg:text-[#e74c3c]" />
                <span className="hidden sm:inline">Tối</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Backup Modal */}
      {backupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setBackupOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded bg-white dark:bg-[#25282c] border border-[#ecf0f1] dark:border-[#34383f] p-6 shadow-md space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#ecf0f1] dark:border-[#34383f]">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#e74c3c]">
                  Dữ liệu cục bộ
                </div>
                <h3 className="text-lg font-bold text-[#212529] dark:text-white">
                  Sao lưu &amp; Khôi phục JSON
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBackupOpen(false)}
                className="p-1 text-[#999999] hover:text-[#212529] dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[#444444] dark:text-[#ced4da] leading-relaxed">
              Mọi tiến độ 16 chương, ghi chú Markdown, bookmark, Flashcards và bài Mock Interview đều lưu trong <code className="rg-code">localStorage</code> trên máy bạn.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleDownloadJson}
                className="h-9 px-3 rounded bg-[#e74c3c] hover:bg-[#d63d2d] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" /> Export JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-3 rounded border border-[#bdc3c7] dark:border-[#495057] bg-[#f8f9fa] dark:bg-[#1c1e21] hover:border-[#ea6153] text-sm font-bold text-[#212529] dark:text-white inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Upload className="w-4 h-4 text-[#e74c3c]" /> Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {feedback && (
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded text-xs font-bold ${
                  feedback.ok
                    ? 'bg-[#eafaf1] dark:bg-emerald-950/40 text-[#45670d] dark:text-emerald-300'
                    : 'bg-[#fdedec] dark:bg-red-950/40 text-[#aa0000] dark:text-red-300'
                }`}
              >
                {feedback.ok ? <Check className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                <span>{feedback.msg}</span>
              </div>
            )}

            <div className="pt-3 border-t border-[#ecf0f1] dark:border-[#34383f] flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Xóa toàn bộ tiến độ, ghi chú và lịch sử cục bộ?')) {
                    onResetAll();
                    setFeedback({ ok: true, msg: 'Đã đặt lại toàn bộ dữ liệu.' });
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#aa0000] dark:text-red-400 hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" /> Đặt lại toàn bộ dữ liệu
              </button>
              <button
                type="button"
                onClick={() => setBackupOpen(false)}
                className="h-8 px-3 rounded bg-[#bdc3c7] hover:bg-[#aeb6bc] text-xs font-bold text-[#212529]"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
