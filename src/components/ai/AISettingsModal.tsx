import React, { useState } from 'react';
import { X, RefreshCw, Check, AlertCircle, Server } from 'lucide-react';
import { OllamaSettings } from '../../types';
import { checkOllamaAndFetchModels, pickRecommendedModel } from '../../services/ollama';
import { DEFAULT_OLLAMA_BASE_URL } from '../../hooks/useAppStore';

export type OllamaConnectionState = 'idle' | 'checking' | 'online' | 'offline';

interface AISettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: OllamaSettings;
  connectionState: OllamaConnectionState;
  connectionError: string | null;
  onUpdateSettings: (patch: Partial<OllamaSettings>) => void;
  onConnectionResult: (state: OllamaConnectionState, error: string | null) => void;
}

export const AISettingsModal: React.FC<AISettingsModalProps> = ({
  open,
  onClose,
  settings,
  connectionState,
  connectionError,
  onUpdateSettings,
  onConnectionResult,
}) => {
  const [testing, setTesting] = useState(false);

  if (!open) return null;

  const handleTestAndLoad = async () => {
    setTesting(true);
    onConnectionResult('checking', null);
    const res = await checkOllamaAndFetchModels(settings);
    setTesting(false);

    if (res.ok) {
      const names = res.models.map((m) => m.name);
      const nextSelected = pickRecommendedModel(names, settings.selectedModel);
      onUpdateSettings({
        availableModels: names,
        selectedModel: nextSelected,
      });
      onConnectionResult('online', null);
    } else {
      onConnectionResult('offline', res.error ?? 'Không thể kết nối Ollama.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#212529]/45 dark:bg-[#191b1f]/75"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg rounded-lg border border-[#eeeeee] dark:border-[#34383f] bg-white dark:bg-[#1e2125] shadow-md overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#25282c] flex items-center justify-between">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#e74c3c] dark:text-[#ea6153]">
              Ollama AI Coach Configuration
            </div>
            <h3 className="text-base font-semibold text-[#212529] dark:text-white">
              AI Settings
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[#7f8c8d] hover:text-[#212529] dark:text-[#9aa3ad] dark:hover:text-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Status Indicator Banner */}
          <div
            className={`px-3.5 py-2.5 rounded-md border text-xs flex items-start gap-2.5 ${
              connectionState === 'online'
                ? 'bg-emerald-50/70 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                : connectionState === 'offline'
                ? 'bg-rose-50/70 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200'
                : 'bg-[#fafafa] dark:bg-[#25282c] border-[#eeeeee] dark:border-[#34383f] text-[#555555] dark:text-[#ced4da]'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full mt-1 shrink-0 ${
                connectionState === 'online'
                  ? 'bg-emerald-500'
                  : connectionState === 'offline'
                  ? 'bg-rose-500'
                  : 'bg-slate-400'
              }`}
            />
            <div className="space-y-0.5 min-w-0">
              <div className="font-semibold">
                {connectionState === 'online'
                  ? `Online · ${settings.selectedModel || 'Chưa chọn model'}`
                  : connectionState === 'offline'
                  ? 'Offline · Không kết nối được tới Ollama server'
                  : connectionState === 'checking'
                  ? 'Đang kiểm tra kết nối tới Ollama...'
                  : 'Chưa kiểm tra kết nối'}
              </div>
              {connectionError && (
                <p className="text-[11px] opacity-90 leading-relaxed">{connectionError}</p>
              )}
            </div>
          </div>

          {/* Base URL Input */}
          <div className="space-y-1.5">
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad]">
              Ollama Base URL
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={settings.baseUrl}
                onChange={(e) => onUpdateSettings({ baseUrl: e.target.value })}
                placeholder={DEFAULT_OLLAMA_BASE_URL}
                className="flex-1 h-9 px-3 rounded-md border border-[#eeeeee] dark:border-[#3f444d] bg-[#fafafa] dark:bg-[#25282c] font-mono text-xs text-[#212529] dark:text-white focus:outline-none focus:border-[#e74c3c]"
              />
              {settings.baseUrl !== DEFAULT_OLLAMA_BASE_URL && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ baseUrl: DEFAULT_OLLAMA_BASE_URL, useViteProxy: true })
                  }
                  className="h-9 px-2.5 rounded-md border border-[#eeeeee] dark:border-[#3f444d] text-xs text-[#555555] dark:text-[#ced4da] hover:border-[#ea6153]"
                >
                  Mặc định
                </button>
              )}
            </div>
          </div>

          {/* Vite Proxy Toggle */}
          <label className="flex items-start gap-2.5 p-3 rounded-md border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#25282c]/50 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.useViteProxy}
              onChange={(e) => onUpdateSettings({ useViteProxy: e.target.checked })}
              className="mt-0.5 accent-blue-600"
            />
            <div className="text-xs leading-relaxed">
              <div className="font-medium text-[#212529] dark:text-white">
                Dùng Vite Local Proxy (<code className="font-mono text-[#e74c3c] dark:text-[#ea6153]">/api/ollama</code>) để tránh lỗi CORS
              </div>
              <div className="text-[11px] text-[#7f8c8d] dark:text-[#9aa3ad]">
                Khuyến nghị bật khi chạy trên localhost với server mặc định <code className="font-mono">{DEFAULT_OLLAMA_BASE_URL}</code>.
              </div>
            </div>
          </label>

          {/* Test Connection & Fetch Models Button */}
          <button
            type="button"
            disabled={testing}
            onClick={handleTestAndLoad}
            className="w-full h-9 px-4 rounded bg-[#e74c3c] hover:bg-[#d63d2d] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
            {testing ? 'Đang kết nối & tải danh sách model...' : 'Kiểm tra kết nối & Tải Model'}
          </button>

          {/* Available Models List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7f8c8d] dark:text-[#9aa3ad]">
              <span>Available Models ({settings.availableModels.length})</span>
              {settings.selectedModel && (
                <span className="text-[#e74c3c] dark:text-[#ea6153] normal-case">
                  Đang chọn: {settings.selectedModel}
                </span>
              )}
            </div>

            {settings.availableModels.length === 0 ? (
              <div className="p-4 rounded-md border border-dashed border-[#e5e5e5] dark:border-[#3f444d] text-center text-xs text-[#7f8c8d] dark:text-[#9aa3ad] space-y-1">
                <Server className="w-4 h-4 mx-auto text-slate-400" />
                <div>Bấm &ldquo;Kiểm tra kết nối &amp; Tải Model&rdquo; để lấy danh sách từ server.</div>
              </div>
            ) : (
              <div className="max-h-44 overflow-y-auto border border-[#eeeeee] dark:border-[#34383f] rounded-md divide-y divide-[#eeeeee] dark:divide-[#34383f]">
                {settings.availableModels.map((modelName) => {
                  const selected = settings.selectedModel === modelName;
                  return (
                    <button
                      key={modelName}
                      type="button"
                      onClick={() => onUpdateSettings({ selectedModel: modelName })}
                      className={`w-full px-3 py-2 text-left flex items-center justify-between text-xs font-mono transition-colors duration-150 ${
                        selected
                          ? 'bg-[#fef5f4] dark:bg-[#e74c3c]/20 text-[#e74c3c] dark:text-[#fef5f4] font-semibold'
                          : 'bg-white dark:bg-[#25282c] text-[#444444] dark:text-[#ced4da] hover:bg-[#fafafa] dark:hover:bg-[#2c3035]'
                      }`}
                    >
                      <span className="truncate">{modelName}</span>
                      {selected && <Check className="w-3.5 h-3.5 text-[#e74c3c] dark:text-[#ea6153] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-[#7f8c8d] dark:text-[#9aa3ad] pt-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            <span>Khi Ollama offline, toàn bộ sách 16 chương, 5 Lab và Flashcards vẫn chạy 100% offline.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
