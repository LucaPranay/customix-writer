import { use, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useCoverImage } from "@/features/editor/hooks/use-cover-image";
import { EditorContext } from "@/features/editor/store/editor-context";
import { cn } from "@/lib/utils";

export default function CoverImage() {
  const { noteId } = use(EditorContext);
  const {
    chooseNewCover,
    imageSource,
    removeCover,
    backgroundStyle,
    positionY,
    setPositionY,
  } = useCoverImage(noteId);
  // custom: reposition mode, drag the picture up or down (saved as a percentage)
  const [moving, setMoving] = useState(false);
  const [dragY, setDragY] = useState<number | null>(null);
  const drag = useRef<{
    startY: number;
    startPos: number;
    height: number;
  } | null>(null);
  const { t } = useTranslation("translation", { keyPrefix: "editor.cover" });

  if (!imageSource) return <></>;

  return (
    <div
      className={cn(
        "w-full h-48 shrink-0 select-none flex items-end group/cover justify-end p-2 gap-2 absolute top-0 left-0 right-0 font-ui",
        !imageSource && "h-24",
      )}
      style={{
        ...backgroundStyle,
        ...(dragY !== null && {
          backgroundPosition: `center ${dragY}%`,
        }),
        ...(moving && { cursor: "ns-resize" }),
      }}
      onMouseDown={(e) => {
        if (!moving || e.button !== 0) return;
        e.preventDefault();
        const box = e.currentTarget.getBoundingClientRect();
        drag.current = {
          startY: e.clientY,
          startPos: positionY,
          height: box.height,
        };
        const clamp = (v: number) => Math.min(100, Math.max(0, v));
        const move = (ev: MouseEvent) => {
          const d = drag.current;
          if (!d) return;
          // dragging down shows the upper part of the picture
          setDragY(
            clamp(d.startPos - ((ev.clientY - d.startY) / d.height) * 100),
          );
        };
        const up = (ev: MouseEvent) => {
          const d = drag.current;
          drag.current = null;
          window.removeEventListener("mousemove", move);
          window.removeEventListener("mouseup", up);
          if (d) {
            setPositionY(
              Math.round(
                clamp(d.startPos - ((ev.clientY - d.startY) / d.height) * 100),
              ),
            );
          }
          setDragY(null);
        };
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup", up);
      }}
    >
      <Button
        onClick={() => setMoving(!moving)}
        variant={"secondary"}
        className={cn(
          "glass opacity-0 group-hover/cover:opacity-100 group-focus-within/cover:opacity-100 transition-opacity hover:hover-default drop-shadow-md h-fit px-2 py-2",
          moving && "opacity-100 text-primary",
        )}
      >
        {moving ? "Done" : "Reposition"}
      </Button>
      <Button
        onClick={removeCover}
        variant={"secondary"}
        className={cn(
          "glass opacity-0 group-hover/cover:opacity-100 group-focus-within/cover:opacity-100 transition-opacity hover:hover-default drop-shadow-md h-fit px-2 py-2",
        )}
      >
        {t("removeCover")}
      </Button>
      <Button
        onClick={chooseNewCover}
        variant={"secondary"}
        className={cn(
          "glass opacity-0 group-hover/cover:opacity-100 group-focus-within/cover:opacity-100 transition-opacity hover:hover-default drop-shadow-md h-fit px-2 py-2",
        )}
      >
        {t("changeCover")}
      </Button>
    </div>
  );
}
