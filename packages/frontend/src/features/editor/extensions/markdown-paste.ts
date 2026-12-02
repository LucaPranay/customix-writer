// custom: when plain text that looks like Markdown is pasted, turn it into real
// formatting (headings, lists, tables, quotes, code blocks, links) at the cursor.
// Text that already has formatting (copied from a web page, for example) is left
// alone, and Ctrl+Shift+V keeps pasting plain text with the signs visible.
import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";

const TABLE_SEPARATOR = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/m;

const MARKDOWN_SIGNS = [
  /^ {0,3}#{1,6}\s+\S/m, // heading
  /^ {0,3}>\s?\S/m, // quote
  /^\s*[-*+]\s+\S/m, // bullet or task list
  /^\s*\d{1,9}[.)]\s+\S/m, // numbered list
  /^ {0,3}(```|~~~)/m, // code block
  /\[[^\]\n]+\]\([^)\s]+\)/, // link
  TABLE_SEPARATOR, // table
  /^<details[\s>]/im, // toggle list
];

export const looksLikeMarkdown = (text: string) =>
  MARKDOWN_SIGNS.some((sign) => sign.test(text));

export const MarkdownPaste = Extension.create({
  name: "markdownPaste",
  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin({
        key: new PluginKey("markdownPaste"),
        props: {
          handlePaste(view, event) {
            const data = event.clipboardData;
            if (!data) return false;
            if (data.types.includes("Files")) return false;
            // formatted content: leave it to the default paste
            if (data.getData("text/html").trim()) return false;
            const text = data.getData("text/plain");
            if (!text || !looksLikeMarkdown(text)) return false;
            // Ctrl+Shift+V pastes plain text as it is
            const input = (
              view as unknown as { input?: { shiftKey?: boolean } }
            ).input;
            if (input?.shiftKey) return false;
            // inside a code block the text must stay as it is
            if (editor.isActive("codeBlock")) return false;
            event.preventDefault();
            editor.commands.insertContent(text, { contentType: "markdown" });
            return true;
          },
        },
      }),
    ];
  },
});
