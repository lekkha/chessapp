import type { ReactNode } from "react";

/**
 * Shows the few kinds of formatting that the coach may use: paragraphs, "- " lists, **labels** and
 * `notation`. Everything else, such as HTML, stays plain text.
 */
export function AnswerText({ text }: { text: string }) {
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((block, index) => <div key={index}>{groupLines(block).map(renderGroup)}</div>);
}

interface LineGroup {
  isList: boolean;
  lines: string[];
}

function groupLines(block: string): LineGroup[] {
  const groups: LineGroup[] = [];
  for (const line of block.split("\n")) {
    const isList = /^\s*- /.test(line);
    const content = isList ? line.replace(/^\s*- /, "") : line;
    const lastGroup = groups.at(-1);
    if (lastGroup?.isList === isList) lastGroup.lines.push(content);
    else groups.push({ isList, lines: [content] });
  }
  return groups;
}

function renderGroup({ isList, lines }: LineGroup, index: number): ReactNode {
  if (!isList) return <p key={index}>{renderInline(lines.join("\n"))}</p>;
  return (
    <ul key={index}>
      {lines.map((line, lineIndex) => (
        <li key={lineIndex}>{renderInline(line)}</li>
      ))}
    </ul>
  );
}

function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/).map((part, index) => {
    if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.length > 2 && part.startsWith("`") && part.endsWith("`")) {
      return (
        <span key={index} className="notation">
          {part.slice(1, -1)}
        </span>
      );
    }
    return part;
  });
}

/** The same text without its formatting marks, for screen readers to announce. */
export function toPlainText(text: string): string {
  return text.replace(/\*\*([^*]+)\*\*|`([^`]+)`/g, "$1$2").replace(/^\s*- /gm, "");
}
