import { AIProviderUsed, ChatMessage, OllamaSettings } from '../types';
import { streamOllamaChat } from './ollama';

export interface SmartAIChatOptions {
  settings: OllamaSettings;
  messages: ChatMessage[];
  signal?: AbortSignal;
  timeoutMs?: number;
  onChunk: (fullText: string, delta: string) => void;
  onSettingsPatch?: (patch: Partial<OllamaSettings>) => void;
  onProviderEvent?: (event: {
    provider: AIProviderUsed;
    model: string;
    switchedFromGemini?: boolean;
    recoveredToGemini?: boolean;
    reason?: string;
    cooldownUntil?: number;
  }) => void;
}

/**
 * Routes all AI chat requests directly to the user's configured Ollama API server.
 */
export async function streamSmartAIChat({
  settings,
  messages,
  signal,
  timeoutMs = 60_000,
  onChunk,
  onProviderEvent,
}: SmartAIChatOptions): Promise<{
  text: string;
  provider: AIProviderUsed;
  model: string;
}> {
  const model = settings.selectedModel || 'Ollama';
  onProviderEvent?.({ provider: 'ollama', model });
  const text = await streamOllamaChat({
    settings,
    messages,
    signal,
    timeoutMs,
    onChunk,
  });
  return { text, provider: 'ollama', model };
}
