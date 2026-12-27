import React, { useState } from 'react';

interface MarkdownNotesProps {
  value: string;
  onChange: (next: string) => void;
  chapterTitle: string;
  compact?: boolean;
}

function renderSimpleMarkdown(md: string): string {
  if (!md.trim()) {
    return '<p class="text-[#7f8c8d] dark:text-[#9aa3ad] text-[14px]">Chưa có ghi chú cá nhân cho chương này. Ghi lại công thức, trade-off hoặc câu hỏi phỏng vấn theo cách hiểu của bạn.</p>';
  }

  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const lines = md.split('\n');
  const html: string[] = [];
  let inCodeBlock = false;
  let inList = false;

  const formatInline = (text: string) =>
    escapeHtml(text)
      .replace(
        /`([^`]+)`/g,
        '<code class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1e2125] border border-[#eeeeee] dark:border-[#34383f] font-mono text-[12px] text-[#e74c3c] dark:text-[#ea6153]">$1</code>'
      )
      .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-[#212529] dark:text-white">$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em class="italic">$1</em>');

  for (const rawLine of lines) {
    if (rawLine.trim().startsWith('```')) {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      if (!inCodeBlock) {
        inCodeBlock = true;
        html.push(
          '<pre class="my-3 p-3.5 rounded-md bg-[#fafafa] dark:bg-[#1e2125] border border-[#eeeeee] dark:border-[#34383f] font-mono text-xs text-slate-800 dark:text-white overflow-x-auto leading-relaxed"><code>'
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

    const line = rawLine.trim();
    if (!line) {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      continue;
    }

    if (line.startsWith('### ')) {
      if (inList) { html.push('</ul>'); inList = false; }
      html.push(`<h4 class="text-[14px] font-semibold mt-4 mb-1.5 text-[#212529] dark:text-white">${formatInline(line.slice(4))}</h4>`);
    } else if (line.startsWith('## ')) {
      if (inList) { html.push('</ul>'); inList = false; }
      html.push(`<h3 class="text-[16px] font-semibold mt-5 mb-2 text-[#212529] dark:text-white">${formatInline(line.slice(3))}</h3>`);
    } else if (line.startsWith('# ')) {
      if (inList) { html.push('</ul>'); inList = false; }
      html.push(`<h2 class="text-[18px] font-semibold mt-5 mb-2 text-[#212529] dark:text-white">${formatInline(line.slice(2))}</h2>`);
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      if (!inList) {
        html.push('<ul class="list-disc pl-5 space-y-1.5 my-2 text-[14.5px] leading-[1.7] text-[#444444] dark:text-[#ced4da]">');
        inList = true;
      }
      html.push(`<li>${formatInline(line.slice(2))}</li>`);
    } else if (line.startsWith('> ')) {
      if (inList) { html.push('</ul>'); inList = false; }
      html.push(`<blockquote class="border-l-[3px] border-[#e74c3c] bg-[#fef5f4] dark:bg-[#3a2424]/40 pl-3.5 py-1.5 my-3 text-[14px] text-[#444444] dark:text-[#ced4da] rounded-r-md">${formatInline(line.slice(2))}</blockquote>`);
    } else {
      if (inList) { html.push('</ul>'); inList = false; }
      html.push(`<p class="text-[14.5px] leading-[1.7] my-2 text-[#444444] dark:text-[#ced4da]">${formatInline(line)}</p>`);
    }
  }

  if (inList) html.push('</ul>');
  if (inCodeBlock) html.push('</code></pre>');

  return html.join('');
}

export const MarkdownNotes: React.FC<MarkdownNotesProps> = ({
  value,
  onChange,
  chapterTitle,
  compact = false,
}) => {
  const [mode, setMode] = useState<'write' | 'split' | 'preview'>(compact ? 'write' : 'split');

  return (
    <div className="rounded-lg border border-[#eeeeee] dark:border-[#34383f] bg-white dark:bg-[#25282c] overflow-hidden flex flex-col">
      <div className="flex items-center justify-between gap-2 px-3.5 h-10 border-b border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125]">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#e74c3c] dark:text-[#ea6153]">
            Notes.md
          </span>
          <span className="text-[11px] font-mono text-[#7f8c8d] dark:text-[#9aa3ad] tabular-nums">
            {value.length} chars · Auto-saved
          </span>
        </div>

        <div className="flex items-center gap-1 text-xs">
          {(
            [
              { id: 'write', label: 'Write' },
              ...(!compact ? [{ id: 'split', label: 'Split' }] : []),
              { id: 'preview', label: 'Preview' },
            ] as { id: 'write' | 'split' | 'preview'; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMode(t.id)}
              className={`px-2 py-1 rounded-md text-xs font-medium transition-colors duration-150 ${
                mode === t.id
                  ? 'bg-[#fef5f4] dark:bg-[#e74c3c]/20 text-[#e74c3c] dark:text-[#ea6153] font-semibold'
                  : 'text-[#7f8c8d] dark:text-[#9aa3ad] hover:text-[#212529] dark:hover:text-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`grid ${
          mode === 'split' && !compact
            ? 'grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#eeeeee] dark:divide-[#34383f]'
            : 'grid-cols-1'
        }`}
      >
        {(mode === 'write' || (mode === 'split' && !compact)) && (
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            rows={compact ? 16 : 14}
            placeholder={`# ${chapterTitle}\n\n- Key takeaway:\n- Trade-off cần nhớ:\n- Câu hỏi follow-up:`}
            className="w-full bg-transparent p-4 text-[13.5px] leading-[1.7] font-mono text-[#212529] dark:text-white placeholder:text-slate-400 dark:placeholder:text-[#7f8c8d] focus:outline-none resize-y"
          />
        )}

        {(mode === 'preview' || (mode === 'split' && !compact)) && (
          <div
            className="p-4 sm:p-5 min-h-[260px] overflow-y-auto"
            dangerouslySetInnerHTML={{ __html: renderSimpleMarkdown(value) }}
          />
        )}
      </div>
    </div>
  );
};
