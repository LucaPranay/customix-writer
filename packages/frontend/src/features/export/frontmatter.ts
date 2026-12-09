// custom: the block between two --- lines at the top of a Markdown file is kept
// as it is, in a code block at the top of the note, and written back unchanged.
// This file has no imports of the editor, so that the editor itself can use it.
import type { JSONContent } from "@tiptap/core";

export const FRONTMATTER_LANGUAGE = "frontmatter";
const FRONTMATTER = /^---[ \t]*\n(?:([\s\S]*?)\n)?---[ \t]*(?:\n|$)/;

/** Separates the --- block from the rest; line endings become plain ones. */
export function splitFrontmatter(markdown: string) {
  const text = markdown.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const match = FRONTMATTER.exec(text);
  return {
    frontmatter: match ? (match[1] ?? "") : null,
    body: match ? text.slice(match[0].length) : text,
  };
}

// code blocks and `code` are written as they are and must not be touched
const CODE = /(^(?:```|~~~)[\s\S]*?^(?:```|~~~)|`[^`\n]*`)/m;

/** Undoes needless changes the editor's Markdown writer makes to plain text. */
export const tidyMarkdown = (markdown: string) =>
  markdown
    .split(new RegExp(CODE, "gm"))
    .map((part, index) =>
      index % 2 === 1
        ? part
        : part
            // a bare address stays bare
            .replace(/\[(https?:\/\/\S+?)\]\(\1\)/g, "$1")
            .replace(/\[([^\]\s@]+@[^\]\s]+)\]\(mailto:\1\)/g, "$1")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/&amp;/g, "&"),
    )
    .join("");

export const frontmatterBlock = (frontmatter: string): JSONContent => ({
  type: "codeBlock",
  attrs: { language: FRONTMATTER_LANGUAGE },
  content: frontmatter ? [{ type: "text", text: frontmatter }] : undefined,
});
