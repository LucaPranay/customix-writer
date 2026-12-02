// custom: a pin button that keeps the window above all other windows.
import { IconPin } from "@tabler/icons-react";
import { useSyncExternalStore } from "react";
import { HeaderbarButton } from "@/components/headerbar-button";
import { TextTooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

let pinned = false;
// a reloaded window starts unpinned, so the button and the window agree
window.api?.setAlwaysOnTop?.(false);
const listeners = new Set<() => void>();

export function setPinned(value: boolean) {
  pinned = value;
  window.api?.setAlwaysOnTop?.(value);
  for (const listener of listeners) listener();
}

export function usePinned() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => pinned,
  );
}

export default function AlwaysOnTopToggle() {
  const on = usePinned();
  return (
    <TextTooltip text={on ? "Not always on top" : "Always on top"}>
      <HeaderbarButton onClick={() => setPinned(!on)}>
        <IconPin size={20} className={cn(on && "text-primary")} />
      </HeaderbarButton>
    </TextTooltip>
  );
}
