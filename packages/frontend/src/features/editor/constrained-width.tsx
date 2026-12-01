import type React from "react";
import { useEffect } from "react";
import { useEditorStore } from "@/context/editor-store";
import { useCenteredLayout } from "@/features/layout/hooks/use-centered-layout";
import { useEditorSettings } from "@/features/settings/hooks/use-settings";
import { cn } from "@/lib/utils";

const PADDING_PX = 64;
const INNER_PADDING_PX = 16;

/**
 * custom: splits the user's page margin (text-to-edge distance) into the
 * outer padding around the editor column and the inner padding of the text.
 */
export function getPageMargins(pageMargin: number | undefined) {
  const total = Math.max(0, pageMargin ?? PADDING_PX + INNER_PADDING_PX);
  const inner = Math.min(INNER_PADDING_PX, total);
  return { outer: total - inner, inner };
}

/** @param fillWidth whether the note's "Fill width" switch is on */
export function usePageMargins(fillWidth?: boolean) {
  const { pageMargin, pageMarginFillWidth } = useEditorSettings();
  return getPageMargins(fillWidth ? pageMarginFillWidth : pageMargin);
}

export default function ConstrainedWidth(
  props: {
    fill?: boolean;
    noConstrain?: boolean;
    /** custom: use the page margin setting instead of the fixed padding */
    usePageMargin?: boolean;
  } & React.ComponentProps<"div">,
) {
  const { className, fill, usePageMargin, noConstrain, ...rest } = props;
  const width = useCenteredLayout(fill ? 0 : 960);
  const { outer } = usePageMargins(fill);
  const padding = usePageMargin ? outer : PADDING_PX;
  useEffect(() => {
    useEditorStore.setState({ width });
  }, [width]);
  return (
    <div
      {...rest}
      className={cn("", className)}
      style={
        noConstrain
          ? {}
          : ({
              width: `${width}px`,
              // custom: never wider than the space left inside the outer margin,
              // so the margin on screen equals the number in Settings
              maxWidth: usePageMargin
                ? `min(${width - 2 * padding}px, 100%)`
                : `${width - 2 * padding}px`,
              "--editor-max-width": `${width - 2 * padding}px`,
            } as React.CSSProperties)
      }
    >
      {props.children}
    </div>
  );
}
