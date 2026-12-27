import { ChatMessage, OllamaSettings } from '../types';
import { DEFAULT_OLLAMA_BASE_URL } from '../hooks/useAppStore';

export interface OllamaModelInfo {
  name: string;
  size?: number;
  modified_at?: string;
}

export function pickRecommendedModel(modelNames: string[], current?: string): string {
  const isKnownBroken = (m: string) =>
    /^pool-|:cloud$|^\d+\.\d+\.\d+\.\d+|^qwen3-coder:30b$|^medgemma/i.test(m);

  if (current && modelNames.includes(current) && !isKnownBroken(current)) {
    return current;
  }
  if (modelNames.length === 0) return current ?? '';

  const preferredPatterns = [
    /^huihui_ai\/qwen3-coder-abliterated:30b-a3b-instruct-q4_K_M$/i,
    /^gemma3:latest$/i,
    /^llama3\.1:8b$/i,
    /^gemma/i,
    /^llama/i,
  ];
  for (const pat of preferredPatterns) {
    const found = modelNames.find((n) => pat.test(n) && !isKnownBroken(n));
    if (found) return found;
  }
  const cleanFirst = modelNames.find((n) => !isKnownBroken(n));
  return cleanFirst ?? modelNames[0];
}

export function resolveOllamaEndpoint(settings: OllamaSettings, path: string): string {
  const normalizedBase = settings.baseUrl.trim().replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;

  // Use Vite local proxy when enabled and pointing to the configured default server (avoids CORS)
  if (settings.useViteProxy && (!normalizedBase || normalizedBase === DEFAULT_OLLAMA_BASE_URL)) {
    return `/api/ollama${cleanPath}`;
  }
  return `${normalizedBase || DEFAULT_OLLAMA_BASE_URL}${cleanPath}`;
}

export async function checkOllamaAndFetchModels(
  settings: OllamaSettings,
  timeoutMs = 12_000
): Promise<{ ok: boolean; models: OllamaModelInfo[]; error?: string }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = resolveOllamaEndpoint(settings, '/api/tags');
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
    });

    if (!res.ok) {
      return {
        ok: false,
        models: [],
        error: `Ollama trả về HTTP ${res.status}. Kiểm tra lại URL hoặc trạng thái server.`,
      };
    }

    const data = (await res.json()) as { models?: OllamaModelInfo[] };
    const models = Array.isArray(data.models) ? data.models : [];
    return { ok: true, models };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        models: [],
        error: 'Quá thời gian kết nối tới server Ollama (timeout). Các tính năng offline vẫn hoạt động bình thường.',
      };
    }
    return {
      ok: false,
      models: [],
      error:
        'Không thể kết nối tới Ollama server (server đang offline hoặc bị chặn CORS). Các tính năng học offline vẫn dùng bình thường.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export interface StreamChatOptions {
  settings: OllamaSettings;
  messages: ChatMessage[];
  signal?: AbortSignal;
  timeoutMs?: number;
  onChunk: (fullText: string, delta: string) => void;
}

export async function streamOllamaChat({
  settings,
  messages,
  signal,
  timeoutMs = 60_000,
  onChunk,
}: StreamChatOptions): Promise<string> {
  if (!settings.selectedModel) {
    throw new Error(
      'Chưa chọn model Ollama. Hãy mở AI Settings trên góc phải và bấm "Kiểm tra kết nối & Tải Model".'
    );
  }

  const internalController = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => internalController.abort();
  if (signal) {
    if (signal.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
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
    const url = resolveOllamaEndpoint(settings, '/api/chat');
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: settings.selectedModel,
        messages,
        stream: true,
      }),
      signal: internalController.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(
        `Ollama báo lỗi HTTP ${res.status}${errText ? `: ${errText.slice(0, 140)}` : ''}.`
      );
    }

    if (!res.body) {
      throw new Error('Trình duyệt không hỗ trợ streaming response từ Ollama.');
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
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const parsed = JSON.parse(trimmed) as {
            message?: { content?: string };
            response?: string;
            error?: string;
            done?: boolean;
          };
          if (parsed.error) {
            throw new Error(`Ollama error: ${parsed.error}`);
          }
          const delta = parsed.message?.content ?? parsed.response ?? '';
          if (delta) {
            accumulated += delta;
            onChunk(accumulated, delta);
          }
        } catch (parseErr) {
          if (parseErr instanceof Error && parseErr.message.startsWith('Ollama error:')) {
            throw parseErr;
          }
          // Ignore partial/malformed JSON fragments
        }
      }
    }

    // Flush trailing line if present
    const trailing = buffer.trim();
    if (trailing) {
      try {
        const parsed = JSON.parse(trailing) as { message?: { content?: string }; response?: string };
        const delta = parsed.message?.content ?? parsed.response ?? '';
        if (delta) {
          accumulated += delta;
          onChunk(accumulated, delta);
        }
      } catch {
        // ignore
      }
    }

    return accumulated;
  } catch (err) {
    if (timedOut) {
      throw new Error(
        'Hết thời gian chờ (60s). Server Ollama có thể đang bận hoặc model đang được tải lần đầu — hãy thử lại sau giây lát.'
      );
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    if (err instanceof Error) {
      throw err;
    }
    throw new Error('Không thể nhận phản hồi từ Ollama server.');
  } finally {
    window.clearTimeout(idleTimer);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export const VIETNAMESE_COACH_SYSTEM_SUFFIX =
  'Luôn trả lời bằng tiếng Việt rõ ràng, súc tích, có cấu trúc Markdown đẹp mắt. Giữ nguyên các thuật ngữ kỹ thuật System Design chuẩn bằng tiếng Anh (ví dụ: Load Balancer, Sharding, Consistent Hashing, Fanout, Quorum, Cache-Aside, Token Bucket, Back-of-the-Envelope, Single Point of Failure).';
