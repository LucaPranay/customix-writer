// custom: menu of one block, opened by a click on the handle (the six dots) at
// the left of the block, like in Notion and Anytype: turn into another type,
// color, background, clear style, duplicate and delete.
import {
  csshighlightColorVariables,
  cssTextColorVariables,
} from "@darkwrite/common";
import type { Editor } from "@tiptap/core";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eraser,
  PaintBucket,
  Palette,
  Repeat,
  Trash2,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover";
import { TURN_INTO_SHORTCUTS } from "@/features/help/shortcuts";
import { cn } from "@/lib/utils";
import {
  alignBlock,
  type Block,
  blockLabel,
  clearBlockStyle,
  colorBlock,
  deleteBlock,
  duplicateBlock,
  TURN_INTO,
  turnInto,
} from "./block-actions";

type Page = "root" | "turn" | "color" | "background";

function Row(props: {
  icon?: ReactNode;
  label: string;
  hint?: string;
  chevron?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={props.onSelect}
      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-secondary/60 focus-visible:bg-secondary/60 outline-hidden"
    >
      <span className="flex w-5 justify-center opacity-80">{props.icon}</span>
      <span className="grow whitespace-nowrap">{props.label}</span>
      {props.hint && (
        <span className="text-sm text-muted-foreground">{props.hint}</span>
      )}
      {props.chevron && <ChevronRight size={16} className="opacity-60" />}
    </button>
  );
}

function Divider() {
  return <hr className="my-1 opacity-30" />;
}

/** custom: height of the menu, and the room the formatting bar needs above a block */
const MENU_HEIGHT = 345;
const BAR_SPACE = 58;

export function BlockMenu(props: {
  editor: Editor;
  block: Block;
  rect: DOMRect;
  onClose: () => void;
}) {
  const { editor, block, rect, onClose } = props;
  const [page, setPage] = useState<Page>("root");
  const run = (action: () => void) => {
    onClose();
    action();
  };

  // custom: low on the screen the menu opens upwards, where the formatting bar
  // is. Then the menu is moved above the bar (the anchor grows to include it).
  // What still touches after that hides the bar (see editor.css).
  // The place is worked out before the first draw, so the menu does not jump
  // when the bar shows up: when there is no room below the block, the menu goes
  // above it from the start, with room left for the bar.
  const goesUp =
    window.innerHeight - rect.bottom < MENU_HEIGHT + 12 &&
    rect.top > MENU_HEIGHT + BAR_SPACE;
  const [anchor, setAnchor] = useState(() =>
    goesUp
      ? {
          left: rect.left,
          top: rect.top - BAR_SPACE,
          width: rect.width,
          height: BAR_SPACE + rect.height,
        }
      : {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        },
  );
  useEffect(() => {
    const bar = () => document.querySelector(".bubble-menu-wrapper");
    const check = () => {
      const menu = document.querySelector("[data-block-menu]");
      const wrapper = bar();
      if (!menu || !wrapper) return;
      const m = menu.getBoundingClientRect();
      const b = wrapper.getBoundingClientRect();
      if (
        menu.getAttribute("data-side") === "top" &&
        b.height > 0 &&
        b.top < rect.top - 2
      ) {
        setAnchor((current) =>
          Math.abs(current.top - b.top) < 1
            ? current
            : {
                left: rect.left,
                top: b.top,
                width: rect.width,
                height: rect.bottom - b.top,
              },
        );
      }
      const overlap =
        m.left < b.right &&
        m.right > b.left &&
        m.top < b.bottom &&
        m.bottom > b.top;
      wrapper.toggleAttribute("data-menu-overlap", overlap);
    };
    check();
    const timer = window.setInterval(check, 150);
    return () => {
      window.clearInterval(timer);
      bar()?.removeAttribute("data-menu-overlap");
    };
  }, []);

  // keys work while the menu is open, as in Notion and Anytype: Delete (or
  // Backspace) deletes the block, Ctrl+D duplicates it, Escape closes the menu.
  // Listened to on the whole window, because the focus may stay in the note.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      let action: (() => void) | null = null;
      if (event.key === "Delete" || event.key === "Backspace") {
        action = () => deleteBlock(editor, block);
      } else if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "d"
      ) {
        action = () => duplicateBlock(editor, block);
      }
      if (!action) return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
      action();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [editor, block, onClose]);

  const colorPage = (what: "text" | "highlight", vars: string[]) => (
    <>
      <div className="grid grid-cols-5 gap-1.5 p-2">
        <button
          type="button"
          title="Default"
          onClick={() => run(() => colorBlock(editor, block, what, null))}
          className="h-8 w-8 rounded-md border border-border grid place-content-center hover:outline-2 hover:outline-primary hover:outline-solid"
        >
          <Eraser size={16} />
        </button>
        {vars.map((variable) => (
          <button
            type="button"
            key={variable}
            title={variable.replace(/^--editor-(text|highlight)-/, "")}
            style={{ backgroundColor: `var(${variable})` }}
            onClick={() =>
              run(() => colorBlock(editor, block, what, `var(${variable})`))
            }
            className="h-8 w-8 rounded-md hover:outline-2 hover:outline-primary hover:outline-solid"
          />
        ))}
      </div>
    </>
  );

  const back = (title: string) => (
    <button
      type="button"
      onClick={() => setPage("root")}
      className="flex w-full items-center gap-1 rounded-md px-1 py-1.5 text-left text-sm text-muted-foreground hover:bg-secondary/60 outline-hidden"
    >
      <ChevronLeft size={16} />
      {title}
    </button>
  );

  return (
    <Popover open onOpenChange={(open) => !open && onClose()}>
      <PopoverAnchor asChild>
        <span
          style={{
            position: "fixed",
            left: anchor.left,
            top: anchor.top,
            width: anchor.width,
            height: anchor.height,
            pointerEvents: "none",
          }}
        />
      </PopoverAnchor>
      <PopoverContent
        side={goesUp ? "top" : "bottom"}
        align="start"
        sideOffset={4}
        onCloseAutoFocus={(event) => event.preventDefault()}
        data-block-menu=""
        collisionPadding={8}
        className={cn(
          "w-[17.5rem] p-1.5 bg-view-2/90 top-highlight overflow-y-auto scroll-view max-h-(--radix-popover-content-available-height)",
        )}
      >
        {page === "root" && (
          <>
            <div className="px-2 pb-1 pt-0.5 text-xs text-muted-foreground">
              {blockLabel(block)}
            </div>
            {/* one-click block types: text and headings */}
            <div className="flex gap-1 px-1 pb-1.5">
              {(
                [
                  ["paragraph", "Text"],
                  ["h1", "H1"],
                  ["h2", "H2"],
                  ["h3", "H3"],
                ] as const
              ).map(([kind, label]) => (
                <button
                  type="button"
                  key={kind}
                  title={`${TURN_INTO.find((i) => i.kind === kind)?.label} (${TURN_INTO_SHORTCUTS[kind]})`}
                  onClick={() => run(() => turnInto(editor, block, kind))}
                  className="grow rounded-md border border-border/50 py-1 text-sm hover:bg-secondary/60 outline-hidden"
                >
                  {label}
                </button>
              ))}
            </div>
            {/* text alignment of the block */}
            <div className="flex gap-1 px-1 pb-1.5">
              {(
                [
                  ["left", AlignLeft],
                  ["center", AlignCenter],
                  ["right", AlignRight],
                  ["justify", AlignJustify],
                ] as const
              ).map(([side, Icon]) => (
                <button
                  type="button"
                  key={side}
                  title={`Align ${side}`}
                  onClick={() => run(() => alignBlock(editor, block, side))}
                  className="grid h-8 grow place-content-center rounded-md border border-border/50 hover:bg-secondary/60 outline-hidden"
                >
                  <Icon size={16} />
                </button>
              ))}
            </div>
            <Row
              icon={<Repeat size={16} />}
              label="Turn into"
              chevron
              onSelect={() => setPage("turn")}
            />
            <Row
              icon={<Palette size={16} />}
              label="Color"
              chevron
              onSelect={() => setPage("color")}
            />
            <Row
              icon={<PaintBucket size={16} />}
              label="Background"
              chevron
              onSelect={() => setPage("background")}
            />
            <Row
              icon={<Eraser size={16} />}
              label="Clear style"
              onSelect={() => run(() => clearBlockStyle(editor, block))}
            />
            <Divider />
            <Row
              icon={<Copy size={16} />}
              label="Duplicate"
              hint="Ctrl+D"
              onSelect={() => run(() => duplicateBlock(editor, block))}
            />
            <Row
              icon={<Trash2 size={16} />}
              label="Delete"
              hint="Del"
              onSelect={() => run(() => deleteBlock(editor, block))}
            />
          </>
        )}
        {page === "turn" && (
          <>
            {back("Turn into")}
            {TURN_INTO.map((item) => (
              <Row
                key={item.kind}
                label={item.label}
                hint={TURN_INTO_SHORTCUTS[item.kind]}
                onSelect={() => run(() => turnInto(editor, block, item.kind))}
              />
            ))}
          </>
        )}
        {page === "color" && (
          <>
            {back("Color")}
            {colorPage("text", cssTextColorVariables)}
          </>
        )}
        {page === "background" && (
          <>
            {back("Background")}
            {colorPage("highlight", csshighlightColorVariables)}
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
