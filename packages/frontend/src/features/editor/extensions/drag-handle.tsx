import type { Editor } from "@tiptap/core";
import DragHandle from "@tiptap/extension-drag-handle-react";
import { useCurrentEditor } from "@tiptap/react";
import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useTextZoom } from "../text-zoom";
import { type Block, resolveBlock } from "./block-actions";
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

/**
 * custom: places the handle at the middle of the first line of the block and
 * keeps it 3 px away from the text: to the left of left-to-right text, and to
 * the right of right-to-left text (Arabic, Hebrew...), where the text starts at
 * the right edge of the block.
 */
function placeHandle(editor: Editor, pos: number) {
  const handle = document.querySelector<HTMLElement>(".drag-handle");
  const middle = pos >= 0 ? firstLineMiddle(editor, pos) : null;
  if (!handle || middle === null) return;
  handle.style.setProperty(
    "--handle-shift",
    `${middle - handle.offsetHeight / 2}px`,
  );
  const dom = editor.view.nodeDOM(pos);
  const rtl =
    dom instanceof HTMLElement && getComputedStyle(dom).direction === "rtl";
  if (!rtl) {
    handle.style.setProperty("--handle-nudge", "-3px");
    return;
  }
  // the library puts the handle at the left edge of the block: measure it
  // without the nudge, then move it to the right edge of the block
  handle.style.setProperty("--handle-nudge", "0px");
  const base = handle.getBoundingClientRect();
  const blockRight = (dom as HTMLElement).getBoundingClientRect().right;
  const target = Math.min(blockRight + 3, window.innerWidth - base.width - 2);
  handle.style.setProperty("--handle-nudge", `${target - base.left}px`);
}

const NESTED_OPTIONS = {
  edgeDetection: {
    edges: ["left", "top"] as ("left" | "top")[],
    threshold: 4,
    strength: 0,
  },
};

export function DragHandleExtension({ isDragging }: DragHandleExtensionProps) {
  const { editor } = useCurrentEditor();
  // the block the handle points at right now
  const pointedPos = useRef<number>(-1);
  // custom: the open block menu (see block-menu.tsx)
  const [menu, setMenu] = useState<{ block: Block; rect: DOMRect } | null>(
    null,
  );
  // custom: when the text zoom changes, the middle of the first line moves, so
  // the handle is re-centred on the block it points at
  const zoom = useTextZoom();
  // biome-ignore lint/correctness/useExhaustiveDependencies: zoom is the trigger
  useEffect(() => {
    if (!editor) return;
    const frame = requestAnimationFrame(() =>
      placeHandle(editor, pointedPos.current),
    );
    return () => cancelAnimationFrame(frame);
  }, [zoom, editor]);
  // custom: these three functions must be the same on every render. The handle
  // library removes and registers its editor plugin again whenever one of them
  // changes, and that rebuilds every other plugin view too: the formatting bar
  // was taken out of the page and put back (drawn twice) on each click on the
  // handle, because the click re-renders this component.
  const onNodeChange = useCallback(
    ({ pos }: { pos: number }) => {
      pointedPos.current = pos;
      // custom: move the handle down so it sits at the middle of the first
      // line of the block (the library puts it at the top of the block)
      if (editor) placeHandle(editor, pos);
    },
    [editor],
  );
  const onElementDragStart = useCallback(() => {
    isDragging.current = true;
  }, [isDragging]);
  const onElementDragEnd = useCallback(() => {
    isDragging.current = false;
  }, [isDragging]);
  if (!editor) return null;

  return (
    <>
      <DragHandle
        editor={editor}
        nested={NESTED_OPTIONS}
        onNodeChange={onNodeChange}
        onElementDragStart={onElementDragStart}
        onElementDragEnd={onElementDragEnd}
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
          onClose={() => setMenu(null)}
        />
      )}
    </>
  );
}
