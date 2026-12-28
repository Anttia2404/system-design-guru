const DEFAULT_OLLAMA_BASE_URL = 'http://154.66.198.247:11434';
const ALLOWED_PATH_RE = /^\/api\/(tags|chat|generate|show|ps|version)$/;

function getBaseUrl(): string {
  const envBase = (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process?.env?.OLLAMA_BASE_URL;
  return (envBase || DEFAULT_OLLAMA_BASE_URL).trim().replace(/\/+$/, '');
}

function resolveTargetPath(request: Request): string | null {
  const url = new URL(request.url);
  const rawParam = url.searchParams.get('path');
  const rawPath = rawParam
    ? `/${rawParam.replace(/^\/+/, '')}`
    : url.pathname.replace(/^\/api\/ollama/, '');

  if (!ALLOWED_PATH_RE.test(rawPath)) {
    return null;
  }
  return rawPath;
}

async function proxyToOllama(request: Request, method: 'GET' | 'POST'): Promise<Response> {
  const targetPath = resolveTargetPath(request);
  if (!targetPath) {
    return Response.json(
      { error: 'Unsupported Ollama API endpoint.' },
      { status: 400 }
    );
  }

  const targetUrl = `${getBaseUrl()}${targetPath}`;

  try {
    const init: RequestInit = {
      method,
      signal: request.signal,
      headers: {
        Accept: 'application/json, application/x-ndjson, text/plain, */*',
      },
    };

    if (method === 'POST') {
      const bodyText = await request.text();
      init.body = bodyText;
      init.headers = {
        ...init.headers,
        'Content-Type': request.headers.get('content-type') || 'application/json',
      };
    }

    const upstream = await fetch(targetUrl, init);
    const responseHeaders = new Headers();
    const contentType = upstream.headers.get('content-type');
    if (contentType) {
      responseHeaders.set('Content-Type', contentType);
    }
    responseHeaders.set('Cache-Control', 'no-cache, no-transform');

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch (err) {
    console.error('[ollama-proxy] Upstream request failed:', targetUrl, err);
    return Response.json(
      {
        error: 'Không thể kết nối tới Ollama server từ Vercel proxy.',
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 502 }
    );
  }
}

export async function GET(request: Request): Promise<Response> {
  return proxyToOllama(request, 'GET');
}

export async function POST(request: Request): Promise<Response> {
  return proxyToOllama(request, 'POST');
}

export function OPTIONS(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      Allow: 'GET, POST, OPTIONS',
    },
  });
}
