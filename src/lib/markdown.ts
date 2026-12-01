function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function inlineFormat(value: string): string {
  let text = value;
  text = text.replace(/`([^`]+)`/g, '<code class="md-code">$1</code>');
  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  text = text.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  text = text.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noreferrer noopener" class="md-link">$1</a>',
  );
  return text;
}

/**
 * Small, dependency-free Markdown renderer for notes and assistant messages.
 * Input is escaped first, so raw HTML in user content is never executed.
 */
export function renderMarkdown(markdown: string): string {
  if (!markdown.trim()) return "";
  const escaped = escapeHtml(markdown);

  const codeBlocks: string[] = [];
  let working = escaped.replace(/```([\s\S]*?)```/g, (_match, code: string) => {
    const token = `@@CODEBLOCK${codeBlocks.length}@@`;
    codeBlocks.push(`<pre class="md-pre"><code>${code.trim()}</code></pre>`);
    return token;
  });

  const lines = working.split("\n");
  const output: string[] = [];
  let listType: "ul" | "ol" | null = null;
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    output.push(`<p>${inlineFormat(paragraph.join(" "))}</p>`);
    paragraph = [];
  };

  const closeList = () => {
    if (listType) {
      output.push(`</${listType}>`);
      listType = null;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    if (line.startsWith("@@CODEBLOCK")) {
      flushParagraph();
      closeList();
      output.push(line);
      continue;
    }

    if (!line.trim()) {
      flushParagraph();
      closeList();
      continue;
    }

    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      flushParagraph();
      closeList();
      const level = heading[1].length + 1; // h2–h5 inside panels
      output.push(`<h${level}>${inlineFormat(heading[2])}</h${level}>`);
      continue;
    }

    if (/^>\s?/.test(line)) {
      flushParagraph();
      closeList();
      output.push(`<blockquote>${inlineFormat(line.replace(/^>\s?/, ""))}</blockquote>`);
      continue;
    }

    const unordered = line.match(/^[-*]\s+(.*)$/);
    if (unordered) {
      flushParagraph();
      if (listType !== "ul") {
        closeList();
        output.push('<ul class="md-list">');
        listType = "ul";
      }
      output.push(`<li>${inlineFormat(unordered[1])}</li>`);
      continue;
    }

    const ordered = line.match(/^\d+\.\s+(.*)$/);
    if (ordered) {
      flushParagraph();
      if (listType !== "ol") {
        closeList();
        output.push('<ol class="md-list">');
        listType = "ol";
      }
      output.push(`<li>${inlineFormat(ordered[1])}</li>`);
      continue;
    }

    const divider = /^---+$/.test(line.trim());
    if (divider) {
      flushParagraph();
      closeList();
      output.push("<hr />");
      continue;
    }

    paragraph.push(line.trim());
  }

  flushParagraph();
  closeList();

  let html = output.join("\n");
  html = html.replace(/@@CODEBLOCK(\d+)@@/g, (_match, index: string) => codeBlocks[Number(index)] ?? "");
  return html;
}
