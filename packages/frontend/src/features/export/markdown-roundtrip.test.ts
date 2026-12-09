// custom: reading a .md file and writing it back
import { Note } from "@darkwrite/common";
import { describe, expect, it } from "vitest";
import { generateMarkdown, markdownToDocument } from "./serializers";

const note = Note.new({
  id: "1",
  parentId: null,
  workspaceId: "w",
  orderHint: "a",
});

const roundTrip = (markdown: string) =>
  generateMarkdown(note, markdownToDocument(markdown));

const properties = `---
type: project
tags: [a, b]
updated: 2026-12-02
---`;

const types = (markdown: string) =>
  markdownToDocument(markdown).content?.map((node) => node.type);

describe("Markdown files", () => {
  it("keeps the --- block exactly", () => {
    const written = roundTrip(`${properties}\n\n# Title\n\nText\n`);
    expect(written.startsWith(`${properties}\n\n# Title`)).toBe(true);
  });

  it("keeps the --- block with Windows line endings", () => {
    const written = roundTrip(`${properties}\n\nText\n`.replace(/\n/g, "\r\n"));
    expect(written.startsWith(properties)).toBe(true);
  });

  it("writes the --- block first, also with text typed above it", () => {
    const doc = markdownToDocument(`${properties}\n\nText\n`);
    doc.content?.unshift({
      type: "paragraph",
      content: [{ type: "text", text: "Above" }],
    });
    expect(generateMarkdown(note, doc).startsWith(properties)).toBe(true);
  });

  it("reads tables and checkboxes as tables and checkboxes", () => {
    expect(
      types("| a | b |\n|---|---|\n| 1 | 2 |\n\n- [ ] open\n- [x] done\n"),
    ).toEqual(["table", "taskList"]);
  });

  it("keeps pictures, signs and addresses", () => {
    const text =
      "![pic](img/a.png)\n\nA & B > C, https://example.com and `x &amp; y`\n";
    const written = roundTrip(text);
    expect(written).toContain("![pic](img/a.png)");
    expect(written).toContain("A & B > C, https://example.com and `x &amp; y`");
  });

  it("keeps backslashes, e-mail addresses and nested lists", () => {
    const written = roundTrip(
      "In C:\\Users\\me\\.hidden, mail a@b.ro\n\n1. first\n   - inside\n",
    );
    expect(written).toContain("C:\\Users\\me\\.hidden, mail a@b.ro");
    expect(markdownToDocument(written).content?.map((n) => n.type)).toEqual([
      "paragraph",
      "orderedList",
    ]);
  });

  it("loses no letters of a continued line in a numbered list", () => {
    const text =
      "1. first\n  - sub\n  the finder\n2. second\n   Why: this\n\n10. ten\n two\n";
    const written = roundTrip(text);
    const again = roundTrip(written);
    for (const words of ["the finder", "Why: this", "two"]) {
      expect(written).toContain(words);
      expect(again).toContain(words);
    }
  });

  it("reads bold and code inside a numbered list", () => {
    const text = "1. a `<id>` **b**\n   - c\n2. d\n";
    const doc = JSON.stringify(markdownToDocument(text));
    expect(doc).not.toContain("**");
    expect(doc).not.toContain("`");
    expect(roundTrip(text)).toContain("a `<id>` **b**");
  });

  it("does not take a line in the middle for a --- block", () => {
    expect(types("Text\n\n---\n\nMore\n")).toEqual([
      "paragraph",
      "horizontalRule",
      "paragraph",
    ]);
  });
});
