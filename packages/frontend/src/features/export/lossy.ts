// custom: what a Markdown file cannot keep of a note. This file has no imports
// of the editor, so that it can be tested alone.
import type { JSONContent } from "@tiptap/core";

export type MarkdownLoss = {
  /** blocks with coloured text, highlighted text or a coloured table cell */
  colours: number;
  /** blocks with text alignment, and pictures with their own position or size */
  layout: number;
  cover: boolean;
  icon: boolean;
};

const hasColourMark = (child: JSONContent) =>
  (child.marks ?? []).some(
    (mark) =>
      (mark.type === "textStyle" && mark.attrs?.color) ||
      mark.type === "highlight",
  );

export function lostInMarkdown(
  doc: JSONContent | undefined,
  options: { cover?: boolean; icon?: boolean } = {},
): MarkdownLoss {
  const loss: MarkdownLoss = {
    colours: 0,
    layout: 0,
    cover: Boolean(options.cover),
    icon: Boolean(options.icon),
  };

  const visit = (node: JSONContent) => {
    const attrs = node.attrs ?? {};
    const align = attrs.textAlign;
    if (align && align !== "left") loss.layout += 1;
    if (
      (node.type === "tableCell" || node.type === "tableHeader") &&
      attrs.background
    ) {
      loss.colours += 1;
    }
    if (node.type === "image") {
      const own =
        (attrs.align && attrs.align !== "center") ||
        (attrs.widthPercent != null && attrs.widthPercent !== 100);
      if (own) loss.layout += 1;
    }
    const children = node.content ?? [];
    // one count for a whole line of text, however many pieces it has
    if (children.some(hasColourMark)) loss.colours += 1;
    for (const child of children) visit(child);
  };

  if (doc) visit(doc);
  return loss;
}

export const lossTotal = (loss: MarkdownLoss) =>
  loss.colours + loss.layout + (loss.cover ? 1 : 0) + (loss.icon ? 1 : 0);

/** One plain sentence for the warning, or null when nothing is lost. */
export function describeLoss(loss: MarkdownLoss): string | null {
  const parts: string[] = [];
  if (loss.colours > 0) {
    parts.push(
      `the colours in ${loss.colours} ${loss.colours === 1 ? "place" : "places"}`,
    );
  }
  if (loss.layout > 0) {
    parts.push(
      `the alignment or picture size in ${loss.layout} ${loss.layout === 1 ? "place" : "places"}`,
    );
  }
  if (loss.cover) parts.push("the cover picture");
  if (loss.icon) parts.push("the page icon");
  if (parts.length === 0) return null;
  const list =
    parts.length === 1
      ? parts[0]
      : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
  return `A .md file cannot keep ${list}. The text stays whole.`;
}
