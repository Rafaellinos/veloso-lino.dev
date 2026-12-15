import type { Line, Segment } from './types';

/**
 * Converte o Markdown simples dos arquivos de interesse em linhas do
 * terminal. Cobre só o que usamos: títulos, parágrafos, listas, citações,
 * ênfase, código inline e links http(s). Nada vira HTML.
 */
export function markdownToLines(markdown: string): Line[] {
  const blocks = markdown
    .replace(/\r\n/g, '\n')
    .trim()
    .split(/\n{2,}/);
  return blocks.flatMap((block, i): Line[] => {
    const lines = blockLines(block);
    return i === 0 ? lines : [[], ...lines];
  });
}

function blockLines(block: string): Line[] {
  const rows = block.split('\n').map((row) => row.trim());
  const [first = ''] = rows;
  if (/^#{1,6}\s/.test(first)) {
    return [[{ text: first.replace(/^#{1,6}\s+/, ''), tone: 'purple', bold: true }]];
  }
  if (rows.every((row) => /^[-*]\s/.test(row))) {
    return rows.map((row): Line => [
      { text: '  • ', tone: 'muted' },
      ...inline(row.replace(/^[-*]\s+/, '')),
    ]);
  }
  if (rows.every((row) => row.startsWith('>'))) {
    const text = rows.map((row) => row.replace(/^>\s?/, '')).join(' ');
    return [[{ text: '> ', tone: 'muted' }, ...inline(text, 'muted')]];
  }
  return [inline(rows.join(' '))];
}

/** Ênfase some, `código` fica verde e [texto](url) vira link. */
function inline(text: string, tone?: Segment['tone']): Line {
  const segments: Segment[] = [];
  const pattern = /`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const plain = text.slice(last, match.index);
    if (plain) segments.push(plainSegment(plain, tone));
    const [, code, label, href] = match;
    if (code !== undefined) segments.push({ text: code, tone: 'green' });
    else if (label !== undefined && href !== undefined) segments.push({ text: label, href });
    last = match.index + match[0].length;
  }
  const rest = text.slice(last);
  if (rest) segments.push(plainSegment(rest, tone));
  return segments;
}

function plainSegment(text: string, tone?: Segment['tone']): Segment {
  const clean = text
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(^|\W)[*_](\S.*?)[*_](?=\W|$)/g, '$1$2');
  return { text: clean, ...(tone ? { tone } : {}) };
}
