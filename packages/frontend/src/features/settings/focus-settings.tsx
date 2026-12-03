// custom: Settings > Appearance: focus mode (blurred screen behind the window)
import { Label, Switch } from "@/components/ui";
import { SliderRow } from "@/features/editor/page-spacing-sliders";
import { useFocusMode, useToggleFocusMode } from "@/features/layout/focus-mode";
import { useEditorSettings } from "./hooks/use-settings";
import SettingsCard from "./settings-card";
import { useSettingsActions } from "./store/settings-actions";

export function FocusModeSettings() {
  const active = useFocusMode();
  const toggle = useToggleFocusMode();
  const settings = useEditorSettings();
  const { updateSettingsDebounced } = useSettingsActions();
  return (
    <SettingsCard>
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-1 min-w-0">
          <Label htmlFor="switch-focus-mode">Focus mode</Label>
          <p className="text-sm text-foreground/70">
            Blurs and darkens everything on the screen except this window. It is
            a picture taken when you switch it on, so what moves behind the
            window stands still. It ends with a click on the blur or when you
            leave this window. Shortcut: Ctrl+Shift+F.
          </p>
        </div>
        <Switch
          id="switch-focus-mode"
          checked={active}
          onCheckedChange={toggle}
        />
      </div>
      <SliderRow
        id="focus-blur-slider"
        label="Blur"
        value={settings.focusBlur ?? 20}
        min={0}
        max={60}
        unit=" px"
        onChange={(value) =>
          updateSettingsDebounced({ editor: { focusBlur: value } })
        }
      />
      <SliderRow
        id="focus-dim-slider"
        label="Darkness"
        value={settings.focusDim ?? 40}
        min={0}
        max={90}
        unit="%"
        onChange={(value) =>
          updateSettingsDebounced({ editor: { focusDim: value } })
        }
      />
    </SettingsCard>
  );
}
