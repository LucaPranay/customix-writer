import type { Editor } from "@tiptap/core";
import DragHandle from "@tiptap/extension-drag-handle-react";
import { useCurrentEditor } from "@tiptap/react";
import { type RefObject, useRef, useState } from "react";
import { type Block, blockMenuState, resolveBlock } from "./block-actions";
import { BlockMenu } from "./block-menu";

export type DragHandleExtensionProps = {
  isDragging: RefObject<boolean>;
};

// custom: the handle is centred on the first line of the block, whatever the
// line spacing or the size of the letters (a heading has bigger letters).
/** Distance from the top of the block to the middle of its first line. */
function firstLineMiddle(editor: Editor, pos: number): number | null {
  const dom = editor.view.nodeDOM(pos);
  if (!(dom instanceof HTMLElement)) return null;
  const blockTop = dom.getBoundingClientRect().top;
  let el: HTMLElement = dom;
  for (let depth = 0; depth < 6; depth++) {
    const hasText = [...el.childNodes].some(
      (n) =>
        n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim() !== "",
    );
    const next = [...el.children].find(
      (c): c is HTMLElement =>
        c instanceof HTMLElement &&
        c.tagName !== "BUTTON" &&
        c.offsetHeight > 0,
    );
    if (hasText || !next) break;
    el = next;
  }
  const style = getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  const lineHeight = Number.parseFloat(style.lineHeight);
  const line = Number.isNaN(lineHeight)
    ? Math.min(rect.height, 28)
    : lineHeight;
  return (
    rect.top - blockTop + Number.parseFloat(style.paddingTop || "0") + line / 2
  );
}

export function DragHandleExtension({ isDragging }: DragHandleExtensionProps) {
  const { editor } = useCurrentEditor();
  // the block the handle points at right now
  const pointedPos = useRef<number>(-1);
  // custom: the open block menu (see block-menu.tsx)
  const [menu, setMenu] = useState<{ block: Block; rect: DOMRect } | null>(
    null,
  );
  if (!editor) return null;

  return (
    <>
      <DragHandle
        editor={editor}
        nested={{
          edgeDetection: {
            edges: ["left", "top"],
            threshold: 4,
            strength: 0,
          },
        }}
        onNodeChange={({ pos }) => {
          pointedPos.current = pos;
          // custom: move the handle down so it sits at the middle of the first
          // line of the block (the library puts it at the top of the block)
          const handle = document.querySelector<HTMLElement>(".drag-handle");
          const middle = pos >= 0 ? firstLineMiddle(editor, pos) : null;
          if (handle && middle !== null) {
            handle.style.setProperty(
              "--handle-shift",
              `${middle - handle.offsetHeight / 2}px`,
            );
          }
        }}
        onElementDragStart={() => {
          isDragging.current = true;
        }}
        onElementDragEnd={() => {
          isDragging.current = false;
        }}
      >
        {/* a click (not a drag) on the handle opens the block menu */}
        <div
          style={{ width: "100%", height: "100%" }}
          onClick={(event) => {
            if (isDragging.current || !editor.isEditable) return;
            const pos = pointedPos.current;
            if (pos < 0) return;
            const block = resolveBlock(editor, pos);
            if (!block) return;
            const handle =
              (event.currentTarget.closest(".drag-handle") as HTMLElement) ??
              event.currentTarget;
            blockMenuState.open = true;
            editor.chain().setNodeSelection(block.pos).run();
            setMenu({ block, rect: handle.getBoundingClientRect() });
          }}
        />
      </DragHandle>
      {menu && (
        <BlockMenu
          editor={editor}
          block={menu.block}
          rect={menu.rect}
          onClose={() => {
            blockMenuState.open = false;
            setMenu(null);
          }}
        />
      )}
    </>
  );
}
