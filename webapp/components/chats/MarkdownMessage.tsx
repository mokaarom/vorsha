'use client';

import React from 'react';
import type { RagSource } from '@/lib/types';

interface MarkdownMessageProps {
  content: string;
  sources?: RagSource[];
  onSourceClick?: (source: RagSource) => void;
  className?: string;
}

const INLINE_TOKEN_RE =
  /(\*\*[\s\S]+?\*\*|__[\s\S]+?__|`[^`\n]+`|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|\[\d+\]|\*(?!\s)([^*\n]+?)(?<!\s)\*)/g;

function renderInline(
  text: string,
  sources: RagSource[],
  onSourceClick?: (source: RagSource) => void,
  keyPrefix = 'in'
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let tokenIdx = 0;
  INLINE_TOKEN_RE.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = INLINE_TOKEN_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${tokenIdx++}`;

    if ((token.startsWith('**') && token.endsWith('**')) || (token.startsWith('__') && token.endsWith('__'))) {
      const inner = token.slice(2, -2);
      nodes.push(
        <strong key={key} className="font-bold text-neutral-950">
          {renderInline(inner, sources, onSourceClick, key)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="rounded-md border border-neutral-200/80 bg-neutral-100 px-1.5 py-0.5 font-mono text-[12px] text-orange-800"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (match[2] && match[3]) {
      nodes.push(
        <a
          key={key}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[#ff5e00] underline decoration-[#ff5e00]/40 underline-offset-2 hover:decoration-[#ff5e00]"
        >
          {match[2]}
        </a>
      );
    } else if (/^\[\d+\]$/.test(token)) {
      const citeNum = Number(token.slice(1, -1));
      const matchedSource = sources[citeNum - 1];
      if (matchedSource && onSourceClick) {
        nodes.push(
          <button
            key={key}
            type="button"
            onClick={() => onSourceClick(matchedSource)}
            title={matchedSource.title}
            className="mx-0.5 inline-flex h-[18px] min-w-[18px] -translate-y-[1px] items-center justify-center rounded-full bg-orange-100 px-1 text-[10px] font-bold text-[#ff5e00] hover:bg-[#ff5e00] hover:text-white transition-colors cursor-pointer align-baseline"
          >
            {citeNum}
          </button>
        );
      } else {
        nodes.push(
          <span
            key={key}
            className="mx-0.5 inline-flex h-[18px] min-w-[18px] -translate-y-[1px] items-center justify-center rounded-full bg-neutral-100 px-1 text-[10px] font-bold text-neutral-500 align-baseline"
          >
            {citeNum}
          </span>
        );
      }
    } else if (token.startsWith('*') && token.endsWith('*') && match[4]) {
      nodes.push(
        <em key={key} className="italic text-neutral-800">
          {renderInline(match[4], sources, onSourceClick, key)}
        </em>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

const ORDERED_RE = /^(\s*)([\d০-৯]+)[.)]\s+(.+)$/;
const UNORDERED_RE = /^(\s*)[-*•]\s+(.+)$/;
const HEADING_RE = /^(#{1,4})\s+(.+)$/;
const HR_RE = /^\s*(?:---+|___+|\*\*\*+)\s*$/;
const TABLE_SEP_RE = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/;

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

export default function MarkdownMessage({
  content,
  sources = [],
  onSourceClick,
  className = '',
}: MarkdownMessageProps) {
  const normalized = content.replace(/\r\n/g, '\n').trim();
  const lines = normalized.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(
        <div
          key={`b-${blockKey++}`}
          className="overflow-x-auto rounded-2xl border border-neutral-800 bg-neutral-950 p-4 text-neutral-100"
        >
          {lang && (
            <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
              {lang}
            </div>
          )}
          <pre className="font-mono text-xs leading-relaxed whitespace-pre">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      continue;
    }

    // Horizontal rule
    if (HR_RE.test(line)) {
      blocks.push(<hr key={`b-${blockKey++}`} className="my-2 border-neutral-200/80" />);
      i++;
      continue;
    }

    // Heading
    const headingMatch = line.match(HEADING_RE);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingText = headingMatch[2].replace(/\*\*/g, '').trim();
      const sizeClass =
        level === 1
          ? 'text-lg font-bold text-neutral-950 mt-2'
          : level === 2
            ? 'text-base font-bold text-neutral-950 mt-2'
            : 'text-sm font-bold text-neutral-950 mt-1.5';
      blocks.push(
        <h3 key={`b-${blockKey++}`} className={`${sizeClass} tracking-tight leading-snug`}>
          {renderInline(headingText, sources, onSourceClick, `h-${blockKey}`)}
        </h3>
      );
      i++;
      continue;
    }

    // Blockquote
    if (line.trim().startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(
        <blockquote
          key={`b-${blockKey++}`}
          className="rounded-r-xl border-l-2 border-[#ff5e00] bg-orange-50/50 px-3.5 py-2.5 text-sm leading-relaxed text-neutral-800"
        >
          {renderInline(quoteLines.join(' '), sources, onSourceClick, `q-${blockKey}`)}
        </blockquote>
      );
      continue;
    }

    // Markdown Table
    if (line.includes('|') && i + 1 < lines.length && TABLE_SEP_RE.test(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      blocks.push(
        <div
          key={`b-${blockKey++}`}
          className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white"
        >
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-orange-50/70">
              <tr>
                {headers.map((h, idx) => (
                  <th
                    key={idx}
                    className="border-b border-neutral-200 px-3.5 py-2.5 font-bold text-neutral-900"
                  >
                    {renderInline(h, sources, onSourceClick, `th-${blockKey}-${idx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3.5 py-2 text-neutral-700 leading-relaxed">
                      {renderInline(cell, sources, onSourceClick, `td-${blockKey}-${rIdx}-${cIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Unordered list
    if (UNORDERED_RE.test(line)) {
      const items: Array<{ indent: number; text: string }> = [];
      while (i < lines.length) {
        const m = lines[i].match(UNORDERED_RE);
        if (!m) break;
        items.push({ indent: m[1].length, text: m[2] });
        i++;
      }
      blocks.push(
        <ul key={`b-${blockKey++}`} className="space-y-2 py-0.5">
          {items.map((item, idx) => {
            const isNested = item.indent >= 2;
            return (
              <li
                key={idx}
                className={`flex items-start gap-2.5 text-sm leading-relaxed text-neutral-800 ${
                  isNested ? 'pl-5' : 'pl-1'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`mt-[8px] shrink-0 rounded-full ${
                    isNested ? 'h-1.5 w-1.5 border border-[#ff5e00]/70 bg-white' : 'h-1.5 w-1.5 bg-[#ff5e00]'
                  }`}
                />
                <span className="min-w-0 flex-1 break-words">
                  {renderInline(item.text, sources, onSourceClick, `ul-${blockKey}-${idx}`)}
                </span>
              </li>
            );
          })}
        </ul>
      );
      continue;
    }

    // Ordered list (supports English 1. and Bangla ১.)
    if (ORDERED_RE.test(line)) {
      const items: Array<{ indent: number; marker: string; text: string }> = [];
      while (i < lines.length) {
        const m = lines[i].match(ORDERED_RE);
        if (!m) break;
        items.push({ indent: m[1].length, marker: m[2], text: m[3] });
        i++;
      }
      blocks.push(
        <ol key={`b-${blockKey++}`} className="space-y-2 py-0.5">
          {items.map((item, idx) => (
            <li
              key={idx}
              className={`flex items-start gap-2.5 text-sm leading-relaxed text-neutral-800 ${
                item.indent >= 2 ? 'pl-5' : 'pl-0.5'
              }`}
            >
              <span className="mt-[2px] flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-orange-50 px-1 text-[11px] font-bold text-[#ff5e00] tabular-nums">
                {item.marker}
              </span>
              <span className="min-w-0 flex-1 break-words">
                {renderInline(item.text, sources, onSourceClick, `ol-${blockKey}-${idx}`)}
              </span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Normal paragraph (group consecutive plain lines until blank line or block starter)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('>') &&
      !HEADING_RE.test(lines[i]) &&
      !UNORDERED_RE.test(lines[i]) &&
      !ORDERED_RE.test(lines[i]) &&
      !HR_RE.test(lines[i]) &&
      !(lines[i].includes('|') && i + 1 < lines.length && TABLE_SEP_RE.test(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    const paraText = paraLines.join(' ');
    blocks.push(
      <p key={`b-${blockKey++}`} className="text-sm leading-relaxed text-neutral-800 break-words">
        {renderInline(paraText, sources, onSourceClick, `p-${blockKey}`)}
      </p>
    );
  }

  return (
    <div
      className={`font-sans space-y-3 text-neutral-800 ${className}`}
    >
      {blocks}
    </div>
  );
}
