import React from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface MarkdownRendererProps {
  content: string;
  streaming?: boolean;
  emptyText?: string;
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderLatex(expr: string, displayMode: boolean): string {
  const cleaned = expr.trim();
  if (!cleaned) return '';
  try {
    return katex.renderToString(cleaned, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
  } catch {
    return escapeHtml(cleaned);
  }
}

function formatInline(text: string): string {
  const tokens: string[] = [];
  const stash = (html: string) => {
    const idx = tokens.length;
    tokens.push(html);
    return `\uE000${idx}\uE001`;
  };

  // 1. Protect inline code spans first so `$HOME` / `$1` inside backticks are never treated as math
  let s = text.replace(/`([^`]+)`/g, (_, code: string) =>
    stash(
      `<code class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1e2125] border border-[#eeeeee] dark:border-[#34383f] font-mono text-[12px] text-[#e74c3c] dark:text-[#ea6153]">${escapeHtml(code)}</code>`
    )
  );

  // 2. Inline LaTeX: \( ... \)
  s = s.replace(/\\\((.+?)\\\)/g, (_, expr: string) => stash(renderLatex(expr, false)));

  // 3. Inline LaTeX: $$ ... $$ (if written inline)
  s = s.replace(/\$\$([^$\n]+?)\$\$/g, (_, expr: string) => stash(renderLatex(expr, false)));

  // 4. Inline LaTeX: $ ... $ (skip plain currency like $100)
  s = s.replace(/\$(?!\s)([^$\n]+?)(?<!\s)\$/g, (full, expr: string) => {
    if (/^\d[\d,.]*$/.test(expr.trim())) return full;
    return stash(renderLatex(expr, false));
  });

  // 5. Escape remaining HTML & apply bold/italic
  s = escapeHtml(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-[#212529] dark:text-white">$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em class="italic">$1</em>');

  // 6. Restore stashed HTML tokens
  return s.replace(/\uE000(\d+)\uE001/g, (_, idx) => tokens[Number(idx)] ?? '');
}

function renderMarkdownToHtml(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const html: string[] = [];
  let inCodeBlock = false;
  let inMathBlock: 'dollar' | 'bracket' | null = null;
  let mathBuffer: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) { html.push('</ul>'); inUl = false; }
    if (inOl) { html.push('</ol>'); inOl = false; }
  };

  const flushMathBlock = () => {
    const rendered = renderLatex(mathBuffer.join('\n'), true);
    html.push(
      `<div class="my-3 py-2.5 px-3 rounded-md bg-[#fafafa] dark:bg-[#1e2125] border border-[#eeeeee] dark:border-[#34383f] overflow-x-auto text-center text-[#212529] dark:text-white">${rendered}</div>`
    );
    mathBuffer = [];
    inMathBlock = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    // Handle fenced code blocks
    if (trimmed.startsWith('```') && !inMathBlock) {
      closeLists();
      if (!inCodeBlock) {
        inCodeBlock = true;
        html.push(
          '<pre class="my-3 p-3 rounded-md bg-[#fafafa] dark:bg-[#25282c] border border-[#eeeeee] dark:border-[#34383f] font-mono text-xs text-slate-800 dark:text-white overflow-x-auto leading-relaxed"><code>'
        );
      } else {
        inCodeBlock = false;
        html.push('</code></pre>');
      }
      continue;
    }

    if (inCodeBlock) {
      html.push(escapeHtml(rawLine) + '\n');
      continue;
    }

    // Handle active multi-line display math block
    if (inMathBlock === 'dollar') {
      if (trimmed === '$$' || trimmed.endsWith('$$')) {
        const before = trimmed.replace(/\$\$$/, '').trim();
        if (before) mathBuffer.push(before);
        flushMathBlock();
      } else {
        mathBuffer.push(rawLine);
      }
      continue;
    }

    if (inMathBlock === 'bracket') {
      if (trimmed === '\\]' || trimmed.endsWith('\\]')) {
        const before = trimmed.replace(/\\\]$/, '').trim();
        if (before) mathBuffer.push(before);
        flushMathBlock();
      } else {
        mathBuffer.push(rawLine);
      }
      continue;
    }

    // Single-line display math: $$ ... $$ or \[ ... \]
    if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) {
      closeLists();
      mathBuffer = [trimmed.slice(2, -2)];
      flushMathBlock();
      continue;
    }
    if (trimmed.startsWith('\\[') && trimmed.endsWith('\\]') && trimmed.length > 4) {
      closeLists();
      mathBuffer = [trimmed.slice(2, -2)];
      flushMathBlock();
      continue;
    }

    // Opening multi-line display math: $$ or \[
    if (trimmed === '$$' || (trimmed.startsWith('$$') && !trimmed.slice(2).includes('$$'))) {
      closeLists();
      inMathBlock = 'dollar';
      const rest = trimmed.slice(2).trim();
      mathBuffer = rest ? [rest] : [];
      continue;
    }
    if (trimmed === '\\[' || (trimmed.startsWith('\\[') && !trimmed.includes('\\]'))) {
      closeLists();
      inMathBlock = 'bracket';
      const rest = trimmed.slice(2).trim();
      mathBuffer = rest ? [rest] : [];
      continue;
    }

    if (!trimmed) {
      closeLists();
      continue;
    }

    // Simple Markdown tables
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|?[\s:-]+\|[\s|:-]+$/.test(lines[i + 1].trim())
    ) {
      closeLists();
      const splitRow = (row: string) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = splitRow(trimmed);
      i += 1; // skip separator
      const rows: string[][] = [];
      while (i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
        i += 1;
        rows.push(splitRow(lines[i]));
      }
      html.push(
        '<div class="my-3 overflow-x-auto rounded border border-[#eeeeee] dark:border-[#34383f]"><table class="w-full text-left text-xs border-collapse"><thead><tr class="bg-[#fafafa] dark:bg-[#1e2125] border-b border-[#eeeeee] dark:border-[#34383f]">' +
          headers.map((h) => `<th class="px-3 py-2 font-bold text-[#212529] dark:text-white">${formatInline(h)}</th>`).join('') +
          '</tr></thead><tbody class="divide-y divide-[#eeeeee] dark:divide-[#34383f]">' +
          rows
            .map(
              (r) =>
                '<tr>' +
                r.map((c) => `<td class="px-3 py-2 text-[#444444] dark:text-[#ced4da]">${formatInline(c)}</td>`).join('') +
                '</tr>'
            )
            .join('') +
          '</tbody></table></div>'
      );
      continue;
    }

    if (trimmed === '---' || trimmed === '***') {
      closeLists();
      html.push('<hr class="my-4 border-[#eeeeee] dark:border-[#34383f]" />');
      continue;
    }

    if (trimmed.startsWith('#### ')) {
      closeLists();
      html.push(`<h4 class="text-[13.5px] font-semibold mt-4 mb-1 text-[#212529] dark:text-white">${formatInline(trimmed.slice(5))}</h4>`);
    } else if (trimmed.startsWith('### ')) {
      closeLists();
      html.push(`<h3 class="text-[15px] font-semibold mt-4 mb-1.5 text-[#212529] dark:text-white">${formatInline(trimmed.slice(4))}</h3>`);
    } else if (trimmed.startsWith('## ')) {
      closeLists();
      html.push(`<h2 class="text-[16px] font-semibold mt-5 mb-2 text-[#e74c3c] dark:text-[#ea6153] border-b border-[#eeeeee] dark:border-[#34383f] pb-1">${formatInline(trimmed.slice(3))}</h2>`);
    } else if (trimmed.startsWith('# ')) {
      closeLists();
      html.push(`<h1 class="text-[17px] font-semibold mt-4 mb-2 text-[#212529] dark:text-white">${formatInline(trimmed.slice(2))}</h1>`);
    } else if (/^[-*•]\s+/.test(trimmed)) {
      if (inOl) { html.push('</ol>'); inOl = false; }
      if (!inUl) {
        html.push('<ul class="list-disc pl-5 space-y-1.5 my-2 text-[14px] leading-[1.7] text-[#444444] dark:text-[#ced4da]">');
        inUl = true;
      }
      html.push(`<li>${formatInline(trimmed.replace(/^[-*•]\s+/, ''))}</li>`);
    } else if (/^\d+\.\s+/.test(trimmed)) {
      if (inUl) { html.push('</ul>'); inUl = false; }
      if (!inOl) {
        html.push('<ol class="list-decimal pl-5 space-y-1.5 my-2 text-[14px] leading-[1.7] text-[#444444] dark:text-[#ced4da]">');
        inOl = true;
      }
      html.push(`<li>${formatInline(trimmed.replace(/^\d+\.\s+/, ''))}</li>`);
    } else if (trimmed.startsWith('> ')) {
      closeLists();
      html.push(`<blockquote class="border-l-[3px] border-[#e74c3c] bg-[#fef5f4] dark:bg-[#3a2424]/45 pl-3.5 pr-3 py-1.5 my-2.5 text-[13.5px] text-[#444444] dark:text-[#ced4da] rounded-r-md">${formatInline(trimmed.slice(2))}</blockquote>`);
    } else {
      closeLists();
      html.push(`<p class="text-[14px] leading-[1.7] my-2 text-[#444444] dark:text-[#ced4da]">${formatInline(trimmed)}</p>`);
    }
  }

  closeLists();
  if (inMathBlock && mathBuffer.length > 0) flushMathBlock();
  if (inCodeBlock) html.push('</code></pre>');
  return html.join('');
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  streaming = false,
  emptyText,
}) => {
  if (!content.trim() && !streaming) {
    return emptyText ? <p className="text-xs text-[#7f8c8d] dark:text-[#9aa3ad]">{emptyText}</p> : null;
  }

  return (
    <div className="min-w-0 break-words">
      <div dangerouslySetInnerHTML={{ __html: renderMarkdownToHtml(content) }} />
      {streaming && (
        <span className="inline-block w-2 h-4 ml-0.5 align-middle bg-[#e74c3c] dark:bg-[#ea6153] animate-pulse rounded-[1px]" />
      )}
    </div>
  );
};
