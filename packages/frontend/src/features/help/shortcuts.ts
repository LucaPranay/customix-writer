// custom: every keyboard shortcut of Customix Writer, for the "Keyboard
// shortcuts" window (F1, the Help menu, the three-line menu) and for the hints
// shown in the block menu. Each entry was checked against the code: the keys of
// the editor in notion-shortcuts.ts and the Tiptap packages, the window keys in
// use-shortcuts.ts, text-zoom.ts and the main program's menu.
import type { TurnInto } from "../editor/extensions/block-actions";

export type Shortcut = { label: string; keys: string };
export type ShortcutGroup = { title: string; items: Shortcut[] };

export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: "Pages and window",
    items: [
      { label: "New page", keys: "Ctrl+N" },
      {
        label: "Search pages (or add a link to selected text)",
        keys: "Ctrl+K",
      },
      { label: "Show or hide the sidebar", keys: "Alt+B" },
      { label: "Go back", keys: "Ctrl+[" },
      { label: "Go forward", keys: "Ctrl+]" },
      { label: "Go back (History menu)", keys: "Alt+Left" },
      { label: "Go forward (History menu)", keys: "Alt+Right" },
      { label: "Up one level in the page tree", keys: "Ctrl+Shift+U" },
      { label: "Switch between dark and light mode", keys: "Ctrl+Shift+L" },
      { label: "Focus mode", keys: "Ctrl+Shift+F" },
      { label: "Zoom the text in", keys: "Ctrl++" },
      { label: "Zoom the text out", keys: "Ctrl+-" },
      { label: "Reset the text zoom", keys: "Ctrl+0" },
      { label: "Zoom the text with the mouse", keys: "Ctrl+Wheel" },
      { label: "This list of shortcuts", keys: "F1" },
    ],
  },
  {
    title: "Text",
    items: [
      { label: "Bold", keys: "Ctrl+B" },
      { label: "Italic", keys: "Ctrl+I" },
      { label: "Underline", keys: "Ctrl+U" },
      { label: "Strikethrough", keys: "Ctrl+Shift+S" },
      { label: "Code", keys: "Ctrl+E" },
      { label: "Apply the last highlight colour", keys: "Ctrl+Shift+H" },
      { label: "Undo", keys: "Ctrl+Z" },
      { label: "Redo", keys: "Ctrl+Y" },
    ],
  },
  {
    title: "Blocks",
    items: [
      { label: "Text", keys: "Ctrl+Shift+0" },
      { label: "Heading 1", keys: "Ctrl+Shift+1" },
      { label: "Heading 2", keys: "Ctrl+Shift+2" },
      { label: "Heading 3", keys: "Ctrl+Shift+3" },
      { label: "To-do list", keys: "Ctrl+Shift+4" },
      { label: "Bulleted list", keys: "Ctrl+Shift+5" },
      { label: "Numbered list", keys: "Ctrl+Shift+6" },
      { label: "Toggle list", keys: "Ctrl+Shift+7" },
      { label: "Code block", keys: "Ctrl+Shift+8" },
      { label: "Quote", keys: "Ctrl+Shift+B" },
      { label: "Check a to-do, or open or close a toggle", keys: "Ctrl+Enter" },
      { label: "Duplicate the block", keys: "Ctrl+D" },
      { label: "Move the block up", keys: "Ctrl+Shift+Up" },
      { label: "Move the block down", keys: "Ctrl+Shift+Down" },
      { label: "New line inside a block", keys: "Shift+Enter" },
      { label: "Indent a list item", keys: "Tab" },
      { label: "Outdent a list item", keys: "Shift+Tab" },
    ],
  },
  {
    title: "Typing at the start of a line",
    items: [
      { label: "Heading 1, 2 or 3", keys: "# , ## , ### " },
      { label: "Bulleted list", keys: "- , * , + " },
      { label: "Numbered list", keys: "1. , a. , i. " },
      { label: "To-do list", keys: "[] " },
      { label: "Toggle list", keys: "> " },
      { label: "Quote", keys: '" ' },
      { label: "Divider", keys: "---" },
      { label: "Strikethrough around a word", keys: "~word~" },
    ],
  },
  {
    title: "Block menu (click the six dots)",
    items: [
      { label: "Open the menu", keys: "Click" },
      { label: "Move the block", keys: "Drag" },
      { label: "Delete the block (menu open)", keys: "Del" },
      { label: "Duplicate the block (menu open)", keys: "Ctrl+D" },
      { label: "Close the menu", keys: "Esc" },
    ],
  },
];

/** Shortcut hints for the "Turn into" list of the block menu. */
export const TURN_INTO_SHORTCUTS: Partial<Record<TurnInto, string>> = {
  paragraph: "Ctrl+Shift+0",
  h1: "Ctrl+Shift+1",
  h2: "Ctrl+Shift+2",
  h3: "Ctrl+Shift+3",
  todo: "Ctrl+Shift+4",
  bulleted: "Ctrl+Shift+5",
  numbered: "Ctrl+Shift+6",
  toggle: "Ctrl+Shift+7",
  quote: "Ctrl+Shift+B",
  code: "Ctrl+Shift+8",
};

/** Opens the shortcuts window from anywhere (a menu, a key, the main program). */
export function openShortcuts() {
  window.dispatchEvent(new CustomEvent("dw:open-shortcuts"));
}
