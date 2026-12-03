// custom: focus mode. A blurred and darkened picture of the screen is shown
// behind the window, so only the window itself stays sharp. The work is done
// by the main program (focus-mode.ts there); this file is the switch, the
// state, and the top bar button. The blur and darkness are in Settings.
import { useSyncExternalStore } from "react";
import { HeaderbarButton } from "@/components/headerbar-button";
import { TextTooltip } from "@/components/ui/tooltip";
import { useEditorSettings } from "@/features/settings/hooks/use-settings";
import { cn } from "@/lib/utils";

let on = false;
const listeners = new Set<() => void>();
let wired = false;

function setOn(value: boolean) {
  if (on === value) return;
  on = value;
  for (const listener of listeners) listener();
}

// the main program also ends the mode by itself (Alt+Tab, click on the blur...)
function wire() {
  if (wired) return;
  wired = true;
  window.events?.onFocusModeChange?.((value) => setOn(value));
}

/** custom: the focus mode icon: a square with one full sine wave across its diagonal */
export function IconFocusWave({
  size = 20,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path
        d="M3.00 12.00 L3.75 11.12 L4.50 10.30 L5.25 9.60 L6.00 9.06 L6.75 8.72 L7.50 8.60 L8.25 8.72 L9.00 9.06 L9.75 9.60 L10.50 10.30 L11.25 11.12 L12.00 12.00 L12.75 12.88 L13.50 13.70 L14.25 14.40 L15.00 14.94 L15.75 15.28 L16.50 15.40 L17.25 15.28 L18.00 14.94 L18.75 14.40 L19.50 13.70 L20.25 12.88 L21.00 12.00"
        transform="rotate(-45 12 12)"
      />
    </svg>
  );
}

export function useFocusMode() {
  wire();
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => on,
  );
}

/** Switches the mode on or off with the given blur (px) and darkness (percent). */
export function toggleFocusMode(blur: number, dim: number) {
  wire();
  const next = !on;
  window.api?.setFocusMode?.(next, blur, dim);
  // it is switched on when the main program says so (the picture takes a moment)
  if (!next) setOn(false);
}

export function useToggleFocusMode() {
  const { focusBlur, focusDim } = useEditorSettings();
  return () => toggleFocusMode(focusBlur ?? 20, focusDim ?? 40);
}

export default function FocusModeToggle() {
  const active = useFocusMode();
  const toggle = useToggleFocusMode();
  return (
    <TextTooltip
      text={
        active ? "Focus mode off (Ctrl+Shift+F)" : "Focus mode (Ctrl+Shift+F)"
      }
    >
      <HeaderbarButton onClick={toggle}>
        <IconFocusWave size={20} className={cn(active && "text-primary")} />
      </HeaderbarButton>
    </TextTooltip>
  );
}
