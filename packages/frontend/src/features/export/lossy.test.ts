import { describe, expect, it } from "vitest";
import { describeLoss, lossTotal, lostInMarkdown } from "./lossy";

const text = (value: string, marks?: { type: string; attrs?: object }[]) => ({
  type: "text",
  text: value,
  marks,
});

describe("what a .md file cannot keep", () => {
  it("finds nothing in plain text", () => {
    const doc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          attrs: { textAlign: "left" },
          content: [text("a")],
        },
      ],
    };
    const loss = lostInMarkdown(doc);
    expect(lossTotal(loss)).toBe(0);
    expect(describeLoss(loss)).toBeNull();
  });

  it("counts a coloured line once, however many pieces it has", () => {
    const red = [{ type: "textStyle", attrs: { color: "red" } }];
    const doc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [text("a", red), text("b"), text("c", red)],
        },
        {
          type: "paragraph",
          content: [text("d", [{ type: "highlight", attrs: { color: "y" } }])],
        },
      ],
    };
    expect(lostInMarkdown(doc).colours).toBe(2);
  });

  it("counts alignment, table colours and picture settings", () => {
    const doc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          attrs: { textAlign: "center" },
          content: [text("a")],
        },
        {
          type: "heading",
          attrs: { textAlign: "justify" },
          content: [text("b")],
        },
        { type: "tableCell", attrs: { background: "#fff" }, content: [] },
        { type: "image", attrs: { align: "left", widthPercent: 100 } },
        { type: "image", attrs: { align: "center", widthPercent: 100 } },
      ],
    };
    const loss = lostInMarkdown(doc, { cover: true });
    expect(loss).toMatchObject({ colours: 1, layout: 3, cover: true });
    expect(describeLoss(loss)).toBe(
      "A .md file cannot keep the colours in 1 place, the alignment or picture size in 3 places and the cover picture. The text stays whole.",
    );
  });
});
