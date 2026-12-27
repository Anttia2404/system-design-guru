import React from 'react';

interface MarkdownRendererProps {
  content: string;
  streaming?: boolean;
  emptyText?: string;
}

function renderMarkdownToHtml(md: string): string {
  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const formatInline = (text: string) =>
    escapeHtml(text)
      .replace(
        /`([^`]+)`/g,
        '<code class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1e2125] border border-[#eeeeee] dark:border-[#34383f] font-mono text-[12px] text-[#e74c3c] dark:text-[#ea6153]">$1</code>'
      )
      .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-[#212529] dark:text-white">$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em class="italic">$1</em>');

  const lines = md.split('\n');
  const html: string[] = [];
  let inCodeBlock = false;
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      html.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      html.push('</ol>');
      inOl = false;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];

    if (rawLine.trim().startsWith('```')) {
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

    const line = rawLine.trim();
    if (!line) {
      closeLists();
      continue;
    }

    if (line === '---' || line === '***') {
      closeLists();
      html.push('<hr class="my-4 border-[#eeeeee] dark:border-[#34383f]" />');
      continue;
    }

    if (line.startsWith('#### ')) {
      closeLists();
      html.push(
        `<h4 class="text-[13.5px] font-semibold mt-4 mb-1 text-[#212529] dark:text-white">${formatInline(line.slice(5))}</h4>`
      );
    } else if (line.startsWith('### ')) {
      closeLists();
      html.push(
        `<h3 class="text-[15px] font-semibold mt-4 mb-1.5 text-[#212529] dark:text-white">${formatInline(line.slice(4))}</h3>`
      );
    } else if (line.startsWith('## ')) {
      closeLists();
      html.push(
        `<h2 class="text-[16px] font-semibold mt-5 mb-2 text-[#e74c3c] dark:text-[#ea6153] border-b border-[#eeeeee] dark:border-[#34383f] pb-1">${formatInline(line.slice(3))}</h2>`
      );
    } else if (line.startsWith('# ')) {
      closeLists();
      html.push(
        `<h1 class="text-[17px] font-semibold mt-4 mb-2 text-[#212529] dark:text-white">${formatInline(line.slice(2))}</h1>`
      );
    } else if (/^[-*•]\s+/.test(line)) {
      if (inOl) {
        html.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        html.push(
          '<ul class="list-disc pl-5 space-y-1.5 my-2 text-[14px] leading-[1.7] text-[#444444] dark:text-[#ced4da]">'
        );
        inUl = true;
      }
      html.push(`<li>${formatInline(line.replace(/^[-*•]\s+/, ''))}</li>`);
    } else if (/^\d+\.\s+/.test(line)) {
      if (inUl) {
        html.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        html.push(
          '<ol class="list-decimal pl-5 space-y-1.5 my-2 text-[14px] leading-[1.7] text-[#444444] dark:text-[#ced4da]">'
        );
        inOl = true;
      }
      html.push(`<li>${formatInline(line.replace(/^\d+\.\s+/, ''))}</li>`);
    } else if (line.startsWith('> ')) {
      closeLists();
      html.push(
        `<blockquote class="border-l-[3px] border-[#e74c3c] bg-[#fef5f4] dark:bg-[#3a2424]/45 pl-3.5 pr-3 py-1.5 my-2.5 text-[13.5px] text-[#444444] dark:text-[#ced4da] rounded-r-md">${formatInline(line.slice(2))}</blockquote>`
      );
    } else {
      closeLists();
      html.push(
        `<p class="text-[14px] leading-[1.7] my-2 text-[#444444] dark:text-[#ced4da]">${formatInline(line)}</p>`
      );
    }
  }

  closeLists();
  if (inCodeBlock) html.push('</code></pre>');

  return html.join('');
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  streaming = false,
  emptyText,
}) => {
  if (!content.trim() && !streaming) {
    return emptyText ? (
      <p className="text-xs text-[#7f8c8d] dark:text-[#9aa3ad]">{emptyText}</p>
    ) : null;
  }

  return (
    <div className="min-w-0 break-words">
      <div dangerouslySetInnerHTML={{ __html: renderMarkdownToHtml(content) }} />
      {streaming && (
        <span className="inline-block w-2 h-4 ml-0.5 align-middle bg-[#e74c3c] dark:bg-blue-400 animate-pulse rounded-[1px]" />
      )}
    </div>
  );
};
