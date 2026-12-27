import { AIProviderUsed, ChatMessage, OllamaSettings } from '../types';
import { DEFAULT_GEMINI_MODEL } from '../hooks/useAppStore';
import { streamOllamaChat } from './ollama';

export const GEMINI_MODELS = [
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Mặc định · Free Tier mạnh & mới nhất)' },
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Free Tier · Mạnh về System Design & Code)' },
  { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite (Free Tier · Nhiều lượt gọi/ngày nhất)' },
  { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro Preview (Suy luận sâu · Giới hạn free thấp hơn)' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Tự định tuyến sang dòng mới nhất)' },
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Legacy · Tương thích cũ)' },
  { id: 'gemini-4-neon', label: 'Gemini 4 Neon (Paid Tier · Frontier tốc độ cao)' },
  { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon (Paid Tier · Suy luận cao cấp nhất)' },
];

const GEMINI_DIRECT_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

function getGeminiApiBase(): string {
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    return '/api/gemini/v1beta/models';
  }
  return GEMINI_DIRECT_BASE;
}

export interface GeminiModelInfo {
  id: string;
  displayName: string;
}

/**
 * Fetch live generateContent-capable Gemini models available for the user's API key
 * so they can always pick the newest & strongest model Google has released.
 */
export async function fetchGeminiModels(
  apiKey: string,
  timeoutMs = 10_000
): Promise<{ ok: boolean; models: GeminiModelInfo[]; error?: string }> {
  const key = apiKey.trim();
  if (!key) return { ok: false, models: [], error: 'Chưa nhập Gemini API Key.' };

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${getGeminiApiBase()}?key=${encodeURIComponent(key)}&pageSize=100`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!res.ok) {
      return { ok: false, models: [], error: `HTTP ${res.status}` };
    }
    const data = (await res.json()) as {
      models?: {
        name?: string;
        displayName?: string;
        supportedGenerationMethods?: string[];
      }[];
    };
    const raw = Array.isArray(data.models) ? data.models : [];
    const filtered = raw
      .filter(
        (m) =>
          m.name &&
          /^models\/gemini-/i.test(m.name) &&
          !/embedding|imagen|veo|tts|audio-only|aqa/i.test(m.name) &&
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent')
      )
      .map((m) => ({
        id: m.name!.replace(/^models\//, ''),
        displayName: m.displayName || m.name!.replace(/^models\//, ''),
      }));

    // Rank strongest free-tier & latest generation models first
    const score = (id: string): number => {
      if (/^gemini-4-hydrogen/i.test(id)) return 100;
      if (/^gemini-3\.8-flash/i.test(id)) return 95;
      if (/^gemini-3\.5-flash/i.test(id)) return 90;
      if (/^gemini-3\.1-pro/i.test(id)) return 88;
      if (/^gemini-3\.1-flash-lite/i.test(id)) return 85;
      if (/^gemini-3/i.test(id)) return 80;
      if (/^gemini-4-neon/i.test(id)) return 76;
      if (/^gemini-4-carbon/i.test(id)) return 74;
      if (/^gemini-2\.5-pro/i.test(id)) return 70;
      if (/^gemini-2\.5-flash/i.test(id)) return 65;
      return 30;
    };

    filtered.sort((a, b) => score(b.id) - score(a.id) || b.id.localeCompare(a.id));
    return { ok: true, models: filtered };
  } catch {
    return { ok: false, models: [], error: 'Không thể tải danh sách model từ Gemini API.' };
  } finally {
    window.clearTimeout(timer);
  }
}

export class GeminiQuotaError extends Error {
  status: number;
  retryAfterMs: number;
  constructor(message: string, status: number, retryAfterMs: number) {
    super(message);
    this.name = 'GeminiQuotaError';
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

/**
 * Parse Google's retryDelay (e.g. "42s" or "15.2s") or choose a sensible cooldown window.
 * RPM limits reset every 60s; RPD (daily) quota limits use a longer 5-min probe interval
 * so we don't hammer 429 on every message while still auto-recovering when quota resets.
 */
function parseGeminiRetryMs(errBody: string, status: number): number {
  const match = errBody.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i);
  if (match) {
    const sec = Math.ceil(Number(match[1]));
    if (isFinite(sec) && sec > 0) {
      return Math.min(300_000, Math.max(30_000, (sec + 3) * 1000));
    }
  }
  const lower = errBody.toLowerCase();
  if (lower.includes('perday') || lower.includes('daily') || lower.includes('day')) {
    return 300_000; // 5 minutes before re-probing daily quota
  }
  if (status === 429) {
    return 65_000; // 65 seconds for standard per-minute RPM limit reset
  }
  return 45_000; // 45 seconds for 503 transient overload
}

export async function testGeminiConnection(
  apiKey: string,
  model = DEFAULT_GEMINI_MODEL
): Promise<{ ok: boolean; error?: string; quotaExhausted?: boolean }> {
  const key = apiKey.trim();
  if (!key) {
    return { ok: false, error: 'Vui lòng nhập Gemini API Key trước khi kiểm tra.' };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 30_000);
  try {
    const url = `${getGeminiApiBase()}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: 'Say OK' }] }],
      }),
      signal: controller.signal,
    });

    if (res.ok) {
      return { ok: true };
    }
    const text = await res.text().catch(() => '');
    if (res.status === 429) {
      return {
        ok: false,
        quotaExhausted: true,
        error: 'API Key hợp lệ nhưng hiện đang hết lượt gọi miễn phí (HTTP 429). Chatbot sẽ tự dùng Ollama và tự chuyển lại Gemini khi có lượt.',
      };
    }
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      return {
        ok: false,
        error: `Gemini API Key không hợp lệ hoặc chưa được cấp quyền (HTTP ${res.status}).`,
      };
    }
    return {
      ok: false,
      error: `Gemini trả về HTTP ${res.status}${text ? `: ${text.slice(0, 120)}` : ''}`,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, error: 'Quá thời gian kết nối tới Gemini API (timeout).' };
    }
    return { ok: false, error: 'Không thể kết nối tới Gemini API (kiểm tra mạng Internet).' };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function streamGeminiChat({
  apiKey,
  model = DEFAULT_GEMINI_MODEL,
  messages,
  signal,
  timeoutMs = 60_000,
  onChunk,
}: {
  apiKey: string;
  model?: string;
  messages: ChatMessage[];
  signal?: AbortSignal;
  timeoutMs?: number;
  onChunk: (fullText: string, delta: string) => void;
}): Promise<string> {
  const key = apiKey.trim();
  if (!key) {
    throw new GeminiQuotaError('Chưa cấu hình Gemini API Key.', 401, 0);
  }

  // Separate system messages from conversation turns
  const systemText = messages
    .filter((m) => m.role === 'system')
    .map((m) => m.content)
    .join('\n\n')
    .trim();

  const contents = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  const internalController = new AbortController();
  let timedOut = false;
  const onExternalAbort = () => internalController.abort();
  if (signal) {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  let idleTimer = window.setTimeout(() => {
    timedOut = true;
    internalController.abort();
  }, timeoutMs);

  const resetIdleTimer = () => {
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => {
      timedOut = true;
      internalController.abort();
    }, timeoutMs);
  };

  try {
    const url = `${getGeminiApiBase()}/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(key)}`;
    const payload: Record<string, unknown> = {
      contents,
      generationConfig: {
        temperature: 0.6,
      },
    };
    if (systemText) {
      payload.systemInstruction = {
        parts: [{ text: systemText }],
      };
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: internalController.signal,
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      // 429 = Quota / RPM / RPD exhausted; 503 = Gemini temporarily overloaded
      if (res.status === 429 || res.status === 503 || res.status === 500) {
        const retryMs = parseGeminiRetryMs(errBody, res.status);
        const reason =
          res.status === 429
            ? 'Gemini tạm hết lượt gọi miễn phí (HTTP 429)'
            : `Gemini đang quá tải tạm thời (HTTP ${res.status})`;
        throw new GeminiQuotaError(reason, res.status, retryMs);
      }
      throw new Error(`Gemini API lỗi HTTP ${res.status}${errBody ? `: ${errBody.slice(0, 140)}` : ''}`);
    }

    if (!res.body) {
      throw new Error('Trình duyệt không hỗ trợ streaming từ Gemini.');
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let accumulated = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      resetIdleTimer();

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const jsonStr = trimmed.slice(5).trim();
        if (!jsonStr || jsonStr === '[DONE]') continue;

        try {
          const parsed = JSON.parse(jsonStr) as {
            candidates?: { content?: { parts?: { text?: string }[] } }[];
            error?: { message?: string; code?: number };
          };
          if (parsed.error) {
            if (parsed.error.code === 429) {
              throw new GeminiQuotaError('Gemini hết lượt gọi miễn phí (429)', 429, 65_000);
            }
            throw new Error(`Gemini error: ${parsed.error.message ?? 'Unknown'}`);
          }
          const parts = parsed.candidates?.[0]?.content?.parts ?? [];
          const delta = parts.map((p) => p.text ?? '').join('');
          if (delta) {
            accumulated += delta;
            onChunk(accumulated, delta);
          }
        } catch (parseErr) {
          if (parseErr instanceof GeminiQuotaError) throw parseErr;
          // Ignore partial SSE chunks
        }
      }
    }

    return accumulated;
  } catch (err) {
    if (timedOut) {
      throw new GeminiQuotaError('Gemini phản hồi chậm quá thời gian chờ', 504, 45_000);
    }
    throw err;
  } finally {
    window.clearTimeout(idleTimer);
    if (signal) signal.removeEventListener('abort', onExternalAbort);
  }
}

export interface SmartAIChatOptions {
  settings: OllamaSettings;
  messages: ChatMessage[];
  signal?: AbortSignal;
  timeoutMs?: number;
  onChunk: (fullText: string, delta: string) => void;
  /** Called when Gemini quota is hit (or recovered) so the app updates cooldown in store */
  onSettingsPatch?: (patch: Partial<OllamaSettings>) => void;
  /** Called right when execution starts or switches provider */
  onProviderEvent?: (event: {
    provider: AIProviderUsed;
    model: string;
    switchedFromGemini?: boolean;
    recoveredToGemini?: boolean;
    reason?: string;
    cooldownUntil?: number;
  }) => void;
}

export interface SmartAIChatResult {
  text: string;
  provider: AIProviderUsed;
  model: string;
  switchedFromGemini?: boolean;
  recoveredToGemini?: boolean;
}

/**
 * Primary Smart AI Router:
 * 1. If Gemini API Key exists and cooldown has expired -> try Gemini first.
 * 2. If Gemini hits free-tier limit (HTTP 429) or transient error -> record cooldownUntil,
 *    notify UI, and transparently fall back to the existing Ollama API for the SAME request.
 * 3. While in cooldown -> go straight to Ollama (no wasted 429 roundtrip).
 * 4. As soon as cooldown expires -> next request automatically probes Gemini again, and if
 *    Gemini succeeds, permanently clears cooldown and resumes Gemini!
 */
export async function streamSmartAIChat({
  settings,
  messages,
  signal,
  timeoutMs = 60_000,
  onChunk,
  onSettingsPatch,
  onProviderEvent,
}: SmartAIChatOptions): Promise<SmartAIChatResult> {
  const hasGeminiKey = Boolean(settings.geminiApiKey?.trim());
  const geminiModel = settings.geminiModel || DEFAULT_GEMINI_MODEL;
  const now = Date.now();
  const prevCooldownUntil = settings.geminiCooldownUntil ?? 0;
  const inCooldown = prevCooldownUntil > now;
  const wasInCooldown = prevCooldownUntil > 0 && !inCooldown;

  // Attempt Gemini if key is configured and cooldown has expired
  if (hasGeminiKey && !inCooldown) {
    onProviderEvent?.({
      provider: 'gemini',
      model: geminiModel,
      recoveredToGemini: wasInCooldown,
    });

    try {
      const text = await streamGeminiChat({
        apiKey: settings.geminiApiKey!,
        model: geminiModel,
        messages,
        signal,
        timeoutMs,
        onChunk,
      });

      // Gemini succeeded! Clear any stale cooldown state so UI shows Gemini Active
      if (prevCooldownUntil > 0 || settings.geminiCooldownReason) {
        onSettingsPatch?.({
          geminiCooldownUntil: 0,
          geminiCooldownReason: '',
        });
      }

      return {
        text,
        provider: 'gemini',
        model: geminiModel,
        recoveredToGemini: wasInCooldown,
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }

      // Auto-fallback to Ollama on quota limit / network / server error!
      const isQuota = err instanceof GeminiQuotaError;
      const retryMs = isQuota ? err.retryAfterMs : 60_000;
      const cooldownUntil = Date.now() + retryMs;
      const reason =
        err instanceof Error ? err.message : 'Gemini tạm thời không khả dụng';

      onSettingsPatch?.({
        geminiCooldownUntil: cooldownUntil,
        geminiCooldownReason: reason,
      });

      onProviderEvent?.({
        provider: 'ollama',
        model: settings.selectedModel || 'Ollama',
        switchedFromGemini: true,
        reason,
        cooldownUntil,
      });

      // Reset chunk stream cleanly before Ollama begins
      onChunk('', '');

      try {
        const fallbackText = await streamOllamaChat({
          settings,
          messages,
          signal,
          timeoutMs,
          onChunk,
        });
        return {
          text: fallbackText,
          provider: 'ollama',
          model: settings.selectedModel || 'Ollama',
          switchedFromGemini: true,
        };
      } catch (ollamaErr) {
        if (ollamaErr instanceof DOMException && ollamaErr.name === 'AbortError') {
          throw ollamaErr;
        }
        const ollamaMsg =
          ollamaErr instanceof Error ? ollamaErr.message : 'Ollama không phản hồi';
        throw new Error(`${reason}. Đã thử chuyển sang Ollama nhưng cũng lỗi: ${ollamaMsg}`);
      }
    }
  }

  // Either no Gemini key configured OR currently inside Gemini cooldown -> route directly to Ollama
  onProviderEvent?.({
    provider: 'ollama',
    model: settings.selectedModel || 'Ollama',
    cooldownUntil: inCooldown ? prevCooldownUntil : undefined,
    reason: inCooldown ? settings.geminiCooldownReason : undefined,
  });

  const text = await streamOllamaChat({
    settings,
    messages,
    signal,
    timeoutMs,
    onChunk,
  });

  return {
    text,
    provider: 'ollama',
    model: settings.selectedModel || 'Ollama',
  };
}
