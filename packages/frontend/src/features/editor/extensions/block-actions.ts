// custom: actions on one block, used by the block menu (the six dots at the
// left of a block). A "block" is the node the handle points at; a text line
// that is the first line of a list item stands for the whole list item, and a
// toggle title or its content stands for the whole toggle.
import type { Editor } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";
import { Selection } from "@tiptap/pm/state";
import { withToggle } from "./toggle";

export type Block = { pos: number; node: PMNode };

const LIST_ITEMS = ["listItem", "taskItem"];
const LISTS = ["bulletList", "orderedList", "taskList"];
// parents that can be left without a child, because they may hold an empty line
const KEEP_ONE_LINE = ["doc", "detailsContent"];

export function resolveBlock(editor: Editor, pos: number): Block | null {
  const doc = editor.state.doc;
  const node = doc.nodeAt(pos);
  if (!node) return null;
  const $pos = doc.resolve(pos);
  const parent = $pos.parent;
  if (LIST_ITEMS.includes(parent.type.name) && $pos.index() === 0) {
    return { pos: $pos.before(), node: parent };
  }
  if (
    node.type.name === "detailsSummary" ||
    node.type.name === "detailsContent"
  ) {
    return { pos: $pos.before(), node: parent };
  }
  return { pos, node };
}

/** Short name of the block type, shown at the top of the menu. */
export function blockLabel(block: Block): string {
  const name = block.node.type.name;
  switch (name) {
    case "paragraph":
      return "Text";
    case "heading":
      return `Heading ${block.node.attrs.level}`;
    case "bulletList":
    case "orderedList":
    case "taskList":
      return name === "bulletList"
        ? "Bulleted list"
        : name === "orderedList"
          ? "Numbered list"
          : "To-do list";
    case "listItem":
      return "List item";
    case "taskItem":
      return "To-do";
    case "blockquote":
      return "Quote";
    case "codeBlock":
      return "Code";
    case "details":
      return "Toggle list";
    case "horizontalRule":
      return "Divider";
    case "table":
      return "Table";
    default:
      return name.charAt(0).toUpperCase() + name.slice(1);
  }
}

export function deleteBlock(editor: Editor, target: Block) {
  const { state } = editor;
  const tr = state.tr;
  let from = target.pos;
  let to = from + target.node.nodeSize;
  let $from = tr.doc.resolve(from);
  // the only child of a list or quote: delete the whole parent
  while (
    $from.parent.childCount === 1 &&
    !KEEP_ONE_LINE.includes($from.parent.type.name) &&
    $from.depth > 0
  ) {
    from = $from.before();
    to = from + $from.parent.nodeSize;
    $from = tr.doc.resolve(from);
  }
  if (
    KEEP_ONE_LINE.includes($from.parent.type.name) &&
    $from.parent.childCount === 1
  ) {
    tr.replaceWith(from, to, state.schema.nodes.paragraph.create());
  } else {
    tr.delete(from, to);
  }
  tr.setSelection(
    Selection.near(tr.doc.resolve(Math.min(from, tr.doc.content.size))),
  );
  editor.view.dispatch(tr.scrollIntoView());
  editor.commands.focus();
}

export function duplicateBlock(editor: Editor, target: Block) {
  const end = target.pos + target.node.nodeSize;
  const tr = editor.state.tr.insert(end, target.node.copy(target.node.content));
  tr.setSelection(Selection.near(tr.doc.resolve(end + 1)));
  editor.view.dispatch(tr.scrollIntoView());
  editor.commands.focus();
}

export type TurnInto =
  | "paragraph"
  | "h1"
  | "h2"
  | "h3"
  | "todo"
  | "bulleted"
  | "numbered"
  | "toggle"
  | "quote"
  | "code";

export const TURN_INTO: { kind: TurnInto; label: string }[] = [
  { kind: "paragraph", label: "Text" },
  { kind: "h1", label: "Heading 1" },
  { kind: "h2", label: "Heading 2" },
  { kind: "h3", label: "Heading 3" },
  { kind: "todo", label: "To-do list" },
  { kind: "bulleted", label: "Bulleted list" },
  { kind: "numbered", label: "Numbered list" },
  { kind: "toggle", label: "Toggle list" },
  { kind: "quote", label: "Quote" },
  { kind: "code", label: "Code" },
];

/** Puts the cursor in the block, so the editor's own block commands apply to it. */
function selectInside(editor: Editor, target: Block) {
  const tr = editor.state.tr;
  tr.setSelection(Selection.near(tr.doc.resolve(target.pos + 1)));
  editor.view.dispatch(tr);
}

export function turnInto(editor: Editor, target: Block, kind: TurnInto) {
  selectInside(editor, target);
  if (target.node.type.name === "details") {
    editor.commands.unsetDetails();
  }
  const chain = editor.chain().focus().clearNodes();
  switch (kind) {
    case "paragraph":
      chain.run();
      break;
    case "h1":
    case "h2":
    case "h3":
      chain.setHeading({ level: Number(kind[1]) as 1 | 2 | 3 }).run();
      break;
    case "todo":
      chain.toggleTaskList().run();
      break;
    case "bulleted":
      chain.toggleBulletList().run();
      break;
    case "numbered":
      chain.toggleOrderedList().run();
      break;
    case "toggle":
      withToggle(chain).run();
      break;
    case "quote":
      chain.toggleBlockquote().run();
      break;
    case "code":
      chain.toggleCodeBlock().run();
      break;
  }
}

/** Removes colors, highlight and text formatting (not links) from the whole block. */
export function clearBlockStyle(editor: Editor, target: Block) {
  const from = target.pos + 1;
  const to = target.pos + target.node.nodeSize - 1;
  editor
    .chain()
    .focus()
    .setTextSelection({ from, to })
    .unsetColor()
    .unsetHighlight()
    .unsetBold()
    .unsetItalic()
    .unsetUnderline()
    .unsetStrike()
    .unsetCode()
    .run();
}

/** Colors the text of the whole block, or its background (highlight). */
export function colorBlock(
  editor: Editor,
  target: Block,
  what: "text" | "highlight",
  value: string | null,
) {
  const from = target.pos + 1;
  const to = target.pos + target.node.nodeSize - 1;
  const chain = editor.chain().focus().setTextSelection({ from, to });
  if (what === "text") {
    (value ? chain.setColor(value) : chain.unsetColor()).run();
  } else {
    (value
      ? chain.setHighlight({ color: value })
      : chain.unsetHighlight()
    ).run();
  }
}

/** Aligns the text of the whole block: left, centre, right or justified. */
export function alignBlock(
  editor: Editor,
  target: Block,
  value: "left" | "center" | "right" | "justify",
) {
  editor
    .chain()
    .focus()
    .setTextSelection({
      from: target.pos + 1,
      to: target.pos + target.node.nodeSize - 1,
    })
    .setTextAlign(value)
    .run();
}
