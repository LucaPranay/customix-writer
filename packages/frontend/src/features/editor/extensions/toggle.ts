// custom: toggle list (accordion) like in Notion.
// - Typing "> " and a space at the start of a line makes a toggle (the quote now
//   starts with a double quote and a space, as in Notion; the quote is also
//   still in the formatting menu, the slash menu and Markdown paste).
// - The open or closed state is kept in the note.
// - Markdown: a toggle is written as <details><summary>Title</summary> ... </details>,
//   which GitHub, Obsidian and other tools understand, and read back from it.
import {
  type ChainedCommands,
  Extension,
  findParentNode,
  InputRule,
  type JSONContent,
  type MarkdownToken,
  wrappingInputRule,
} from "@tiptap/core";
import {
  Details,
  DetailsContent,
  DetailsSummary,
} from "@tiptap/extension-details";
import type { Node as PMNode } from "@tiptap/pm/model";
import { TextSelection } from "@tiptap/pm/state";

/**
 * Adds the steps that turn the current block into a toggle that starts open,
 * with the cursor in its title, to a command chain.
 */
export function withToggle(chain: ChainedCommands) {
  return chain
    .command(({ tr, state, commands }) => {
      const { selection } = tr;
      const { $from } = selection;
      const block = $from.parent;
      // A plain text line at the top level (or inside a toggle) becomes the
      // title of the toggle, as in Notion; other blocks are wrapped by the
      // library's own command.
      const parentName = $from.node($from.depth - 1).type.name;
      if (
        selection.empty &&
        block.type.name === "paragraph" &&
        (parentName === "doc" || parentName === "detailsContent")
      ) {
        const { schema } = state;
        const from = $from.before();
        const toggle = schema.nodes.details.create({ open: true }, [
          schema.nodes.detailsSummary.create(null, block.content),
          schema.nodes.detailsContent.create(null, [
            schema.nodes.paragraph.create(),
          ]),
        ]);
        tr.replaceWith(from, $from.after(), toggle);
        // cursor at the end of the title
        tr.setSelection(
          TextSelection.create(tr.doc, from + 2 + block.content.size),
        );
        return true;
      }
      return commands.setDetails();
    })
    .command(({ tr }) => {
      const details = findParentNode((n) => n.type.name === "details")(
        tr.selection,
      );
      if (details && !details.node.attrs.open) {
        tr.setNodeMarkup(details.pos, undefined, {
          ...details.node.attrs,
          open: true,
        });
      }
      return true;
    });
}

const OPEN_TAG = /<details(?:\s[^>]*)?>/gi;
const CLOSE_TAG = /<\/details\s*>/gi;

/** Finds the end of the <details> block that starts at the beginning of src. */
function findDetailsEnd(src: string): { openTag: string; end: number } | null {
  const first = /^<details(\s[^>]*)?>/i.exec(src);
  if (!first) return null;
  let depth = 1;
  let position = first[0].length;
  while (depth > 0) {
    OPEN_TAG.lastIndex = position;
    CLOSE_TAG.lastIndex = position;
    const open = OPEN_TAG.exec(src);
    const close = CLOSE_TAG.exec(src);
    if (!close) return null;
    if (open && open.index < close.index) {
      depth += 1;
      position = open.index + open[0].length;
    } else {
      depth -= 1;
      position = close.index + close[0].length;
    }
  }
  return { openTag: first[0], end: position };
}

const DetailsWithMarkdown = Details.configure({ persist: true }).extend({
  // The library ignores a click on the arrow when the toggle is the very first
  // block of the note (it reads position 0 as "no position"), so the stored
  // open state and what is shown could differ. This click handler runs first
  // and does the toggling itself.
  addNodeView() {
    const parent = this.parent?.();
    if (!parent) return null;
    return (props) => {
      const view = parent(props);
      const { editor, getPos } = props;
      const dom = view.dom as HTMLElement;
      dom.addEventListener(
        "click",
        (event) => {
          const button = (event.target as HTMLElement).closest("button");
          if (!button || button.parentElement !== dom) return;
          event.stopPropagation();
          event.preventDefault();
          if (!editor.isEditable) {
            // reading mode: only open or close what is shown
            dom.classList.toggle("is-open");
            dom
              .querySelector('[data-type="detailsContent"]')
              ?.toggleAttribute("hidden");
            return;
          }
          const pos = getPos();
          if (typeof pos !== "number") return;
          const current = editor.state.doc.nodeAt(pos);
          if (!current || current.type.name !== "details") return;
          editor.view.dispatch(
            editor.state.tr.setNodeMarkup(pos, undefined, {
              ...current.attrs,
              open: !current.attrs.open,
            }),
          );
          editor.commands.focus(undefined, { scrollIntoView: false });
        },
        true,
      );
      return view;
    };
  },
  markdownTokenizer: {
    name: "details",
    level: "block",
    start: (src: string) => src.search(/^<details[\s>]/im),
    tokenize(src, _tokens, lexer) {
      const found = findDetailsEnd(src);
      if (!found) return undefined;
      const whole = src.slice(0, found.end);
      const inner = whole
        .slice(found.openTag.length, whole.length - "</details>".length)
        .trim();
      const summaryMatch = /^<summary>([\s\S]*?)<\/summary>/i.exec(inner);
      const summary = summaryMatch ? summaryMatch[1].trim() : "";
      const body = summaryMatch ? inner.slice(summaryMatch[0].length) : inner;
      // the closing tag may be followed by the rest of its line
      const lineEnd = /^[ \t]*(?:\r?\n|$)/.exec(src.slice(found.end));
      return {
        type: "details",
        raw: lineEnd ? whole + lineEnd[0] : whole,
        open: /(^|\s)open(\s|=|>|$)/i.test(found.openTag),
        summary,
        summaryTokens: summary ? lexer.inlineTokens(summary) : [],
        tokens: lexer.blockTokens(body.trim()),
      } satisfies MarkdownToken;
    },
  },
  parseMarkdown: (token, h) => {
    const summaryNodes = h.parseInline(token.summaryTokens ?? []);
    const bodyNodes = h.parseChildren(token.tokens ?? []);
    return h.createNode("details", { open: Boolean(token.open) }, [
      h.createNode("detailsSummary", undefined, summaryNodes),
      h.createNode(
        "detailsContent",
        undefined,
        bodyNodes.length > 0 ? bodyNodes : [h.createNode("paragraph")],
      ),
    ]);
  },
  renderMarkdown: (node, h) => {
    const summary = node.content?.find(
      (c: JSONContent) => c.type === "detailsSummary",
    );
    const body = node.content?.find(
      (c: JSONContent) => c.type === "detailsContent",
    );
    const title = h.renderChildren(summary?.content ?? []).trim();
    const text = h.renderChildren(body?.content ?? [], "\n\n").trim();
    return `<details${node.attrs?.open ? " open" : ""}>\n<summary>${title}</summary>\n\n${text}\n\n</details>`;
  },
});

const isEmptyParagraph = (node: PMNode) =>
  node.type.name === "paragraph" && node.content.size === 0;

/** A toggle with no title whose content is only empty lines or empty toggles. */
function isEmptyToggle(node: PMNode): boolean {
  if (node.child(0).content.size > 0) return false;
  let empty = true;
  node.child(1).forEach((child) => {
    if (
      !(
        isEmptyParagraph(child) ||
        (child.type.name === "details" && isEmptyToggle(child))
      )
    ) {
      empty = false;
    }
  });
  return empty;
}

export const ToggleExtensions = [
  DetailsWithMarkdown,
  DetailsSummary,
  DetailsContent,
  Extension.create({
    name: "toggleKeys",
    priority: 1000, // before the library's own Enter and Backspace for toggles
    addKeyboardShortcuts() {
      return {
        // Enter in the title of an open toggle whose first line inside is
        // empty goes into that line, instead of adding one more empty line
        // (the library adds a new line above the old one, so each toggle
        // created inside another one left an empty line below it).
        Enter: ({ editor }) => {
          const { $from } = editor.state.selection;
          if ($from.parent.type.name !== "detailsSummary") return false;
          const details = $from.node($from.depth - 1);
          if (!details.attrs.open) return false;
          const first = details.child(1).firstChild;
          if (!first || !isEmptyParagraph(first)) return false;
          // summary end, then into the content node, then into its first line
          return editor.commands.setTextSelection($from.after() + 2);
        },
        // Backspace at the very start of a title:
        // - an empty toggle (no title, only empty lines or empty toggles inside)
        //   is deleted with everything inside it;
        // - a toggle with content becomes a text line and its content stays,
        //   without the empty lines left at the end of it.
        Backspace: ({ editor }) => {
          const { state } = editor;
          const { selection } = state;
          if (!selection.empty) return false;
          const $a = selection.$anchor;
          if (
            $a.parent.type.name !== "detailsSummary" ||
            $a.parentOffset !== 0
          ) {
            return false;
          }
          const depth = $a.depth - 1;
          const details = $a.node(depth);
          const start = $a.before(depth);
          const end = $a.after(depth);
          const { paragraph } = state.schema.nodes;
          const tr = state.tr;
          if (isEmptyToggle(details)) {
            tr.replaceWith(start, end, paragraph.create());
          } else {
            const inside: PMNode[] = [];
            details.child(1).forEach((child) => {
              inside.push(child);
            });
            while (
              inside.length > 0 &&
              isEmptyParagraph(inside[inside.length - 1])
            ) {
              inside.pop();
            }
            tr.replaceWith(start, end, [
              paragraph.create(null, details.child(0).content),
              ...inside,
            ]);
          }
          tr.setSelection(TextSelection.create(tr.doc, start + 1));
          editor.view.dispatch(tr.scrollIntoView());
          return true;
        },
      };
    },
  }),
  Extension.create({
    name: "toggleInputRules",
    priority: 1000, // before the built-in quote rule that also uses ">"
    addInputRules() {
      return [
        // "> " at the start of a line makes a toggle
        new InputRule({
          find: /^\s*>\s$/,
          handler: ({ range, chain }) => {
            withToggle(chain().deleteRange(range)).run();
          },
        }),
        // a double quote and a space at the start of a line makes a quote
        wrappingInputRule({
          find: /^\s*["“”]\s$/,
          type: this.editor.schema.nodes.blockquote,
        }),
      ];
    },
  }),
];
