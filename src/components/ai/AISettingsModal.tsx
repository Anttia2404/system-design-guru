import React, { useState } from 'react';
import {
  X,
  RefreshCw,
  Check,
  AlertCircle,
  Server,
  KeyRound,
  Eye,
  EyeOff,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { OllamaSettings } from '../../types';
import { checkOllamaAndFetchModels, pickRecommendedModel } from '../../services/ollama';
import {
  GEMINI_MODELS,
  fetchGeminiModels,
  testGeminiConnection,
} from '../../services/aiRouter';
import { DEFAULT_GEMINI_MODEL, DEFAULT_OLLAMA_BASE_URL } from '../../hooks/useAppStore';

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
  const [testingOllama, setTestingOllama] = useState(false);
  const [testingGemini, setTestingGemini] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [geminiTestFeedback, setGeminiTestFeedback] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);

  if (!open) return null;

  const hasGeminiKey = Boolean(settings.geminiApiKey?.trim());
  const cooldownLeft = Math.max(
    0,
    Math.ceil(((settings.geminiCooldownUntil ?? 0) - Date.now()) / 1000)
  );

  const handleTestGemini = async () => {
    setTestingGemini(true);
    setGeminiTestFeedback(null);
    const key = settings.geminiApiKey ?? '';
    const currentModel = settings.geminiModel || DEFAULT_GEMINI_MODEL;

    // 1. Auto-discover all live Gemini models available for this API key
    const listRes = await fetchGeminiModels(key);
    let modelToTest = currentModel;
    if (listRes.ok && listRes.models.length > 0) {
      const liveIds = listRes.models.map((m) => m.id);
      if (!liveIds.includes(modelToTest)) {
        modelToTest = liveIds[0];
      }
      onUpdateSettings({
        availableGeminiModels: liveIds,
        geminiModel: modelToTest,
      });
    }

    // 2. Run a tiny generateContent ping on the selected model
    const res = await testGeminiConnection(key, modelToTest);
    setTestingGemini(false);
    if (res.ok) {
      onUpdateSettings({ geminiCooldownUntil: 0, geminiCooldownReason: '' });
      setGeminiTestFeedback({
        ok: true,
        msg: `Kết nối Gemini (${modelToTest}) thành công!${listRes.ok && listRes.models.length > 0 ? ` Đã tải ${listRes.models.length} model khả dụng từ Google AI Studio.` : ''}`,
      });
    } else {
      setGeminiTestFeedback({
        ok: false,
        msg: res.error ?? 'Không thể kết nối Gemini API.',
      });
    }
  };

  // Merge curated recommended free-tier models with any extra live-discovered models
  const mergedGeminiOptions = (() => {
    const seen = new Set<string>();
    const list: { id: string; label: string }[] = [];
    for (const m of GEMINI_MODELS) {
      seen.add(m.id);
      list.push(m);
    }
    for (const liveId of settings.availableGeminiModels ?? []) {
      if (!seen.has(liveId)) {
        seen.add(liveId);
        list.push({ id: liveId, label: `${liveId} (Live từ Google AI Studio)` });
      }
    }
    if (settings.geminiModel && !seen.has(settings.geminiModel)) {
      list.unshift({ id: settings.geminiModel, label: settings.geminiModel });
    }
    return list;
  })();

  const handleTestAndLoadOllama = async () => {
    setTestingOllama(true);
    onConnectionResult('checking', null);
    const res = await checkOllamaAndFetchModels(settings);
    setTestingOllama(false);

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
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#212529]/45 dark:bg-[#191b1f]/75"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-xl max-h-[90vh] flex flex-col rounded-lg border border-[#eeeeee] dark:border-[#34383f] bg-white dark:bg-[#1e2125] shadow-md overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#25282c] flex items-center justify-between shrink-0">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#e74c3c]">
              Smart AI Router · Gemini First → Ollama Auto-Fallback
            </div>
            <h3 className="text-base font-bold text-[#212529] dark:text-white">
              Cài đặt AI (Gemini &amp; Ollama)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[#7f8c8d] hover:text-[#212529] dark:text-[#9aa3ad] dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          {/* SECTION 1: GEMINI API (PRIMARY) */}
          <section className="space-y-3 pb-5 border-b border-[#eeeeee] dark:border-[#34383f]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#e74c3c]" />
                <h4 className="text-sm font-bold text-[#212529] dark:text-white">
                  1. Google Gemini API (Ưu tiên sử dụng)
                </h4>
              </div>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#e74c3c] hover:underline"
              >
                Lấy API Key miễn phí <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <p className="text-xs text-[#7f8c8d] dark:text-[#9aa3ad] leading-relaxed">
              API Key chỉ lưu cục bộ trong <code className="rg-code">localStorage</code> trên trình duyệt của bạn (không bao giờ gửi ra ngoài hay đưa vào file JSON backup). Khi hết lượt free (HTTP 429), hệ thống tự động chuyển sang Ollama và tự chuyển lại Gemini ngay khi hồi lượt!
            </p>

            {/* Gemini Key Input */}
            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d]">
                Gemini API Key
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <KeyRound className="w-3.5 h-3.5 text-[#999999] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={settings.geminiApiKey ?? ''}
                    onChange={(e) => {
                      onUpdateSettings({
                        geminiApiKey: e.target.value,
                        geminiCooldownUntil: 0,
                        geminiCooldownReason: '',
                      });
                      setGeminiTestFeedback(null);
                    }}
                    placeholder="AIzaSy..."
                    className="w-full h-9 pl-8 pr-9 rounded border border-[#eeeeee] dark:border-[#3f444d] bg-[#fafafa] dark:bg-[#25282c] font-mono text-xs text-[#212529] dark:text-white focus:outline-none focus:border-[#e74c3c]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#999999] hover:text-[#212529] dark:hover:text-white"
                    title={showKey ? 'Ẩn key' : 'Hiện key'}
                  >
                    {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={testingGemini || !hasGeminiKey}
                  onClick={handleTestGemini}
                  className="h-9 px-3 rounded bg-[#e74c3c] hover:bg-[#d63d2d] disabled:opacity-45 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${testingGemini ? 'animate-spin' : ''}`} />
                  Kiểm tra &amp; Tải Model
                </button>
              </div>
            </div>

            {/* Gemini Model Select + Custom Input Support */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d]">
                  Model Gemini ({mergedGeminiOptions.length} lựa chọn)
                </label>
                <span className="font-mono text-[10px] text-[#e74c3c]">
                  {settings.geminiModel || DEFAULT_GEMINI_MODEL}
                </span>
              </div>
              <select
                value={settings.geminiModel || DEFAULT_GEMINI_MODEL}
                onChange={(e) =>
                  onUpdateSettings({
                    geminiModel: e.target.value,
                    geminiCooldownUntil: 0,
                    geminiCooldownReason: '',
                  })
                }
                className="w-full h-9 px-3 rounded border border-[#eeeeee] dark:border-[#3f444d] bg-[#fafafa] dark:bg-[#25282c] text-xs font-medium text-[#212529] dark:text-white focus:outline-none focus:border-[#e74c3c]"
              >
                {mergedGeminiOptions.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Live Cooldown Banner if currently waiting for Gemini reset */}
            {hasGeminiKey && cooldownLeft > 0 && (
              <div className="p-2.5 rounded border border-[#f39c12]/50 bg-[#fef9f0] dark:bg-[#352e21] flex items-center justify-between gap-2 text-xs text-[#b45309] dark:text-amber-300">
                <span>
                  Gemini tạm hết lượt — đang dùng Ollama dự phòng (tự thử lại sau {cooldownLeft}s).
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ geminiCooldownUntil: 0, geminiCooldownReason: '' })
                  }
                  className="px-2 py-0.5 rounded bg-[#f39c12] text-white font-bold text-[11px] shrink-0"
                >
                  Thử lại ngay
                </button>
              </div>
            )}

            {geminiTestFeedback && (
              <div
                className={`px-3 py-2 rounded border text-xs flex items-start gap-2 ${
                  geminiTestFeedback.ok
                    ? 'bg-[#eef7ee] dark:bg-[#233126] border-[#45670d]/40 text-[#45670d] dark:text-emerald-300'
                    : 'bg-[#fef5f4] dark:bg-[#3a2424] border-[#e74c3c]/40 text-[#aa0000] dark:text-red-300'
                }`}
              >
                {geminiTestFeedback.ok ? (
                  <Check className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{geminiTestFeedback.msg}</span>
              </div>
            )}
          </section>

          {/* SECTION 2: OLLAMA API (FALLBACK / LOCAL) */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-[#7f8c8d]" />
              <h4 className="text-sm font-bold text-[#212529] dark:text-white">
                2. Ollama API (Dự phòng tự động khi Gemini hết lượt)
              </h4>
            </div>

            {/* Ollama Status Indicator Banner */}
            <div
              className={`px-3.5 py-2.5 rounded border text-xs flex items-start gap-2.5 ${
                connectionState === 'online'
                  ? 'bg-[#eef7ee] dark:bg-[#233126] border-[#45670d]/40 text-[#45670d] dark:text-emerald-300'
                  : connectionState === 'offline'
                  ? 'bg-[#fef5f4] dark:bg-[#3a2424] border-[#e74c3c]/40 text-[#aa0000] dark:text-red-300'
                  : 'bg-[#fafafa] dark:bg-[#25282c] border-[#eeeeee] dark:border-[#34383f] text-[#555555] dark:text-[#ced4da]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full mt-1 shrink-0 ${
                  connectionState === 'online'
                    ? 'bg-[#45670d] dark:bg-emerald-400'
                    : connectionState === 'offline'
                    ? 'bg-[#e74c3c]'
                    : 'bg-[#bdc3c7]'
                }`}
              />
              <div className="space-y-0.5 min-w-0">
                <div className="font-bold">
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
              <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d]">
                Ollama Base URL
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={settings.baseUrl}
                  onChange={(e) => onUpdateSettings({ baseUrl: e.target.value })}
                  placeholder={DEFAULT_OLLAMA_BASE_URL}
                  className="flex-1 h-9 px-3 rounded border border-[#eeeeee] dark:border-[#3f444d] bg-[#fafafa] dark:bg-[#25282c] font-mono text-xs text-[#212529] dark:text-white focus:outline-none focus:border-[#e74c3c]"
                />
                {settings.baseUrl !== DEFAULT_OLLAMA_BASE_URL && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ baseUrl: DEFAULT_OLLAMA_BASE_URL, useViteProxy: true })
                    }
                    className="h-9 px-2.5 rounded border border-[#eeeeee] dark:border-[#3f444d] text-xs text-[#555555] dark:text-[#ced4da] hover:border-[#ea6153]"
                  >
                    Mặc định
                  </button>
                )}
              </div>
            </div>

            {/* Vite Proxy Toggle */}
            <label className="flex items-start gap-2.5 p-3 rounded border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#25282c]/50 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.useViteProxy}
                onChange={(e) => onUpdateSettings({ useViteProxy: e.target.checked })}
                className="mt-0.5 accent-[#e74c3c]"
              />
              <div className="text-xs leading-relaxed">
                <div className="font-bold text-[#212529] dark:text-white">
                  Dùng Vite Local Proxy (<code className="font-mono text-[#e74c3c]">/api/ollama</code>) để tránh lỗi CORS
                </div>
                <div className="text-[11px] text-[#7f8c8d] dark:text-[#9aa3ad]">
                  Khuyến nghị bật khi chạy trên localhost với server mặc định <code className="font-mono">{DEFAULT_OLLAMA_BASE_URL}</code>.
                </div>
              </div>
            </label>

            {/* Test Connection & Fetch Models Button */}
            <button
              type="button"
              disabled={testingOllama}
              onClick={handleTestAndLoadOllama}
              className="w-full h-9 px-4 rounded bg-[#2c3e50] hover:bg-[#1e2b37] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${testingOllama ? 'animate-spin' : ''}`} />
              {testingOllama ? 'Đang kết nối & tải danh sách model...' : 'Kiểm tra kết nối Ollama & Tải Model'}
            </button>

            {/* Available Models List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d]">
                <span>Ollama Models ({settings.availableModels.length})</span>
                {settings.selectedModel && (
                  <span className="text-[#e74c3c] normal-case truncate max-w-[220px]">
                    Đang chọn: {settings.selectedModel}
                  </span>
                )}
              </div>

              {settings.availableModels.length === 0 ? (
                <div className="p-4 rounded border border-dashed border-[#e5e5e5] dark:border-[#3f444d] text-center text-xs text-[#7f8c8d] space-y-1">
                  <Server className="w-4 h-4 mx-auto text-[#999999]" />
                  <div>Bấm &ldquo;Kiểm tra kết nối Ollama &amp; Tải Model&rdquo; để lấy danh sách từ server.</div>
                </div>
              ) : (
                <div className="max-h-40 overflow-y-auto border border-[#eeeeee] dark:border-[#34383f] rounded divide-y divide-[#eeeeee] dark:divide-[#34383f]">
                  {settings.availableModels.map((modelName) => {
                    const selected = settings.selectedModel === modelName;
                    return (
                      <button
                        key={modelName}
                        type="button"
                        onClick={() => onUpdateSettings({ selectedModel: modelName })}
                        className={`w-full px-3 py-2 text-left flex items-center justify-between text-xs font-mono transition-colors ${
                          selected
                            ? 'bg-[#fef5f4] dark:bg-[#e74c3c]/20 text-[#e74c3c] dark:text-[#fef5f4] font-bold'
                            : 'bg-white dark:bg-[#25282c] text-[#444444] dark:text-[#ced4da] hover:bg-[#fafafa] dark:hover:bg-[#2c3035]'
                        }`}
                      >
                        <span className="truncate">{modelName}</span>
                        {selected && <Check className="w-3.5 h-3.5 text-[#e74c3c] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
