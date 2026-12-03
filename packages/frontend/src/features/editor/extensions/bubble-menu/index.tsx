import { CellSelection } from "@tiptap/pm/tables";
import { useCurrentEditor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import {
  type ComponentProps,
  type RefObject,
  useCallback,
  useMemo,
} from "react";
import { Block } from "../../types";
import { TextColorSelector } from "./color";
import { FormattingButtons } from "./formatting";
import { HeadingSelector } from "./heading";
import { HighlightColorSelector } from "./highlight";
import { BubbleLink } from "./link";
import { ListSelector } from "./list";
import { TextDirectionMenu } from "./text-direction";

export type BubbleMenuProps = {
  isDragging: RefObject<boolean>;
};

type MenuProps = ComponentProps<typeof BubbleMenu>;

/** custom: true while the bar is shown, see onShow */
let barShown = false;

export default function Bubble({ isDragging }: BubbleMenuProps) {
  const { editor } = useCurrentEditor();
  // custom: the same function and options object on every render. The menu
  // component sends its options to the editor again whenever they change, and
  // each such update showed the bar again and played its fade-in a second time
  // (for example right after a click on the six-dots handle).
  const shouldShow = useCallback<NonNullable<MenuProps["shouldShow"]>>(
    ({ editor, state }) => {
      if (
        !editor.isEditable ||
        isDragging.current ||
        state.selection instanceof CellSelection ||
        editor.isActive(Block.Image) ||
        editor.isActive(Block.LinkToPage) ||
        editor.isActive(Block.HorizontalRule) ||
        editor.isActive(Block.LinkToLocalFile)
      )
        return false;
      return !editor.isEmpty && editor.state.selection?.empty === false;
    },
    [isDragging],
  );
  const options = useMemo<NonNullable<MenuProps["options"]>>(
    () => ({
      placement: "top",
      flip: true,
      offset: 8,
      shift: { padding: 8 },
      onShow() {
        // a second call while the bar is already shown must not restart its fade-in
        if (barShown) return;
        barShown = true;
        document
          .querySelector(".bubble-menu")
          ?.setAttribute("data-state", "visible");

        const root = document.querySelector(".bubble-menu-wrapper");
        root?.classList.remove("bubble-settled");
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            root?.classList.add("bubble-settled");
          });
        });
        document
          .querySelector(".bubble-menu-wrapper")
          ?.setAttribute("data-state", "visible");
      },
      onHide() {
        barShown = false;
        document
          .querySelector(".bubble-menu")
          ?.setAttribute("data-state", "hidden");
        const root = document.querySelector(".bubble-menu-wrapper");
        root?.classList.remove("bubble-settled");
        document
          .querySelector(".bubble-menu-wrapper")
          ?.setAttribute("data-state", "hidden");
      },
    }),
    [],
  );
  if (!editor) return <></>;
  return (
    <BubbleMenu
      pluginKey={"bubbleMenu"}
      className="bubble-menu-wrapper"
      shouldShow={shouldShow}
      options={options}
      editor={editor}
    >
      <div
        data-animation="slide"
        className="flex flex-wrap items-center w-fit h-fit max-w-[calc(100vw-3rem)] top-highlight overflow-hidden gap-1 bubble-menu rounded-xl border border-border
              glass shadow-xl p-1 slide-in-from-top-1 transition-[opacity,transform,translate,scale,rotate]"
      >
        <FormattingButtons />
        <div className="w-px bg-border"></div>
        <BubbleLink />
        <div className="w-px bg-border"></div>
        <HeadingSelector />
        <ListSelector />
        <div className="w-px bg-border"></div>
        <TextDirectionMenu />
        <TextColorSelector />
        <HighlightColorSelector />
      </div>
    </BubbleMenu>
  );
}
