// custom: a pin button that keeps the window above all other windows, and the
// window transparency. Both are saved in the settings and applied at start.
import { IconPin } from "@tabler/icons-react";
import { useEffect } from "react";
import { HeaderbarButton } from "@/components/headerbar-button";
import { TextTooltip } from "@/components/ui/tooltip";
import { useEditorSettings } from "@/features/settings/hooks/use-settings";
import { useSettingsActions } from "@/features/settings/store/settings-actions";
import { cn } from "@/lib/utils";

/** Sends the saved pin and transparency to the window; mounted once. */
export function WindowSettingsApplier() {
  const { alwaysOnTop, windowOpacity, focusBlur, focusDim } =
    useEditorSettings();
  useEffect(() => {
    window.api?.setAlwaysOnTop?.(Boolean(alwaysOnTop));
  }, [alwaysOnTop]);
  useEffect(() => {
    window.api?.setWindowOpacity?.(windowOpacity ?? 100);
  }, [windowOpacity]);
  // custom: the blur and darkness of the focus mode change live
  useEffect(() => {
    window.api?.setFocusLook?.(focusBlur ?? 20, focusDim ?? 40);
  }, [focusBlur, focusDim]);
  return null;
}

export function usePinned(): [boolean, (value: boolean) => void] {
  const { alwaysOnTop } = useEditorSettings();
  const { updateSettings } = useSettingsActions();
  return [
    Boolean(alwaysOnTop),
    (value) => updateSettings({ editor: { alwaysOnTop: value } }),
  ];
}

export default function AlwaysOnTopToggle() {
  const [on, setOn] = usePinned();
  return (
    <TextTooltip text={on ? "Not always on top" : "Always on top"}>
      <HeaderbarButton onClick={() => setOn(!on)}>
        <IconPin size={20} className={cn(on && "text-primary")} />
      </HeaderbarButton>
    </TextTooltip>
  );
}
