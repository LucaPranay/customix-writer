// custom: typing and keyboard shortcuts that work like in Notion
// (https://www.notion.com/help/keyboard-shortcuts), where the editor has the
// matching feature. On Windows "cmd + option" in Notion is Ctrl + Shift.
//
//   Typing (at the start of a line)      > + space  toggle list (toggle.ts)
//                                        " + space  quote (toggle.ts)
//                                        a. or i. + space  numbered list
//                                        ~text~  strikethrough
//   Block type                           Ctrl+Shift+0 text, 1 to 3 headings,
//                                        4 to-do, 5 bulleted, 6 numbered,
//                                        7 toggle list, 8 code block
//   Ctrl+Enter                           check a to-do, or open or close a toggle
//   Ctrl+D                               duplicate the block
//   Ctrl+Shift+Up / Down                 move the block up or down
//   Ctrl+Shift+H                         apply the last highlight color
//
// Ctrl+Alt+T (open all toggles) is left out on purpose: on keyboards with an
// AltGr key (Romanian, for example) Ctrl+Alt is how letters like "ț" are typed.
import {
  type Editor,
  Extension,
  findParentNode,
  markInputRule,
  wrappingInputRule,
} from "@tiptap/core";
import { Selection } from "@tiptap/pm/state";
import { withToggle } from "./toggle";

let lastHighlightColor: string | null = null;

/** Called by the highlight menu, so Ctrl+Shift+H can use the same color again. */
export function rememberHighlightColor(color: string) {
  lastHighlightColor = color;
}

/** The list item the cursor is in, or else the top-level block. */
function movableBlock(editor: Editor) {
  const { $from } = editor.state.selection;
  let depth = 1;
  for (let d = $from.depth; d >= 1; d--) {
    const name = $from.node(d).type.name;
    if (name === "listItem" || name === "taskItem") {
      depth = d;
      break;
    }
  }
  return { $from, depth };
}

function moveBlock(editor: Editor, direction: -1 | 1) {
  const { $from, depth } = movableBlock(editor);
  if ($from.depth < depth) return true;
  const parent = $from.node(depth - 1);
  const index = $from.index(depth - 1);
  const siblingIndex = index + direction;
  if (siblingIndex < 0 || siblingIndex >= parent.childCount) return true;
  const block = parent.child(index);
  const sibling = parent.child(siblingIndex);
  const start = $from.before(depth);
  const end = start + block.nodeSize;
  const offset = $from.pos - start;
  const newStart =
    direction < 0 ? start - sibling.nodeSize : start + sibling.nodeSize;
  const tr = editor.state.tr.delete(start, end).insert(newStart, block);
  tr.setSelection(Selection.near(tr.doc.resolve(newStart + offset)));
  editor.view.dispatch(tr.scrollIntoView());
  return true;
}

function duplicateBlock(editor: Editor) {
  const { $from, depth } = movableBlock(editor);
  if ($from.depth < depth) return true;
  const block = $from.node(depth);
  const end = $from.before(depth) + block.nodeSize;
  const tr = editor.state.tr.insert(end, block.copy(block.content));
  tr.setSelection(Selection.near(tr.doc.resolve(end + 1)));
  editor.view.dispatch(tr.scrollIntoView());
  return true;
}

/** Ctrl+Enter: check a to-do, or open or close the toggle the cursor is in. */
function modifyBlock(editor: Editor) {
  const { $from } = editor.state.selection;
  for (let d = $from.depth; d >= 1; d--) {
    const node = $from.node(d);
    if (node.type.name === "taskItem") {
      return editor.commands.updateAttributes("taskItem", {
        checked: !node.attrs.checked,
      });
    }
    if (node.type.name === "details") break;
  }
  const details = findParentNode((n) => n.type.name === "details")(
    editor.state.selection,
  );
  // custom: on any other block Ctrl+Enter does nothing, as in Notion (it no
  // longer adds a line break like Shift+Enter)
  if (!details) return true;
  const closing = Boolean(details.node.attrs.open);
  return editor
    .chain()
    .command(({ tr }) => {
      tr.setNodeMarkup(details.pos, undefined, {
        ...details.node.attrs,
        open: !closing,
      });
      return true;
    })
    .command(({ tr }) => {
      if (closing) {
        // the cursor goes to the end of the title, so it is not left in hidden text
        const summary = details.node.firstChild;
        if (summary) {
          const end = details.pos + 1 + 1 + summary.content.size;
          tr.setSelection(Selection.near(tr.doc.resolve(end)));
        }
      }
      return true;
    })
    .run();
}

export const NotionShortcuts = Extension.create({
  name: "notionShortcuts",
  priority: 1000,

  addInputRules() {
    const { nodes, marks } = this.editor.schema;
    const rules = [];
    // "a. " or "i. " at the start of a line: numbered list
    if (nodes.orderedList) {
      rules.push(
        wrappingInputRule({
          find: /^\s*[aAiI]\.\s$/,
          type: nodes.orderedList,
        }),
      );
    }
    // one tilde on each side of the text: strikethrough
    if (marks.strike) {
      rules.push(
        markInputRule({
          find: /(?:^|\s)(~(?!\s+~)([^~]+)~(?!\s))$/,
          type: marks.strike,
        }),
      );
    }
    return rules;
  },

  addKeyboardShortcuts() {
    return {
      "Mod-Shift-0": ({ editor }) => editor.commands.setParagraph(),
      "Mod-Shift-1": ({ editor }) =>
        editor.commands.toggleHeading({ level: 1 }),
      "Mod-Shift-2": ({ editor }) =>
        editor.commands.toggleHeading({ level: 2 }),
      "Mod-Shift-3": ({ editor }) =>
        editor.commands.toggleHeading({ level: 3 }),
      "Mod-Shift-4": ({ editor }) => editor.commands.toggleTaskList(),
      "Mod-Shift-5": ({ editor }) => editor.commands.toggleBulletList(),
      "Mod-Shift-6": ({ editor }) => editor.commands.toggleOrderedList(),
      "Mod-Shift-7": ({ editor }) =>
        editor.isActive("details")
          ? editor.commands.unsetDetails()
          : withToggle(editor.chain()).run(),
      "Mod-Shift-8": ({ editor }) => editor.commands.toggleCodeBlock(),
      "Mod-Enter": ({ editor }) => modifyBlock(editor),
      "Mod-d": ({ editor }) => duplicateBlock(editor),
      "Mod-Shift-ArrowUp": ({ editor }) => moveBlock(editor, -1),
      "Mod-Shift-ArrowDown": ({ editor }) => moveBlock(editor, 1),
      "Mod-Shift-h": ({ editor }) =>
        lastHighlightColor
          ? editor.commands.toggleHighlight({ color: lastHighlightColor })
          : false,
    };
  },
});
