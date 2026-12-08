function renderInline(text) {
  const parts = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={match.index} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={match.index} className="italic text-slate-200">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={match.index}
          className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-[#06B6D4]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export function MarkdownRenderer({ content }) {
  if (!content) return null;

  const lines = String(content).split(/\r?\n/);
  const elements = [];
  let listBuffer = [];

  const flushList = (keyPrefix) => {
    if (listBuffer.length === 0) return;
    elements.push(
      <ul key={`${keyPrefix}-list`} className="space-y-1.5 pl-4 text-sm text-slate-300">
        {listBuffer.map((item, idx) => (
          <li key={idx} className="flex items-start gap-2">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#06B6D4]" />
            <span>{renderInline(item)}</span>
          </li>
        ))}
      </ul>
    );
    listBuffer = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();

    if (!line) {
      flushList(`empty-${idx}`);
      return;
    }

    if (line.startsWith('### ') || line.startsWith('## ')) {
      flushList(`h-${idx}`);
      const title = line.replace(/^#{2,3}\s+/, '');
      elements.push(
        <h3
          key={`h-${idx}`}
          className="mt-4 first:mt-0 border-b border-[#1E293B] pb-1.5 font-heading text-sm font-bold uppercase tracking-wider text-[#06B6D4]"
        >
          {renderInline(title)}
        </h3>
      );
      return;
    }

    if (line.startsWith('> ')) {
      flushList(`bq-${idx}`);
      elements.push(
        <div
          key={`bq-${idx}`}
          className="rounded-lg border border-amber-800/50 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-200"
        >
          {renderInline(line.slice(2))}
        </div>
      );
      return;
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      listBuffer.push(line.slice(2));
      return;
    }

    flushList(`p-${idx}`);
    elements.push(
      <p key={`p-${idx}`} className="text-sm leading-relaxed text-slate-200">
        {renderInline(line)}
      </p>
    );
  });

  flushList('end');

  return <div className="space-y-2.5">{elements}</div>;
}
