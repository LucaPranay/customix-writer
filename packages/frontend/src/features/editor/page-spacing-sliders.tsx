// custom: sliders for the page margin, paragraph spacing and line spacing.
// They sit in the "Customize page appearance" menu and change the global
// settings, so they apply to every note.
import { DEFAULT_EDITOR_SETTINGS } from "@darkwrite/common";
import { RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useEditorSettings } from "@/features/settings/hooks/use-settings";
import { useSettingsActions } from "@/features/settings/store/settings-actions";

function SliderRow(props: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1 px-2">
      <div className="flex items-center justify-between">
        <label htmlFor={props.id}>{props.label}</label>
        <span className="tabular-nums opacity-75">
          {props.value}
          {props.unit}
        </span>
      </div>
      <input
        id={props.id}
        type="range"
        min={props.min}
        max={props.max}
        step={1}
        value={Math.min(Math.max(props.value, props.min), props.max)}
        onChange={(e) => props.onChange(Number(e.target.value))}
        className="w-full accent-primary"
      />
    </div>
  );
}

export function PageSpacingSliders({ fillWidth }: { fillWidth: boolean }) {
  const { t } = useTranslation("translation", {
    keyPrefix: "editor.customizations",
  });
  const settings = useEditorSettings();
  const { updateSettingsDebounced } = useSettingsActions();
  const marginKey = fillWidth ? "pageMarginFillWidth" : "pageMargin";

  const reset = () =>
    updateSettingsDebounced({
      editor: {
        [marginKey]: DEFAULT_EDITOR_SETTINGS[marginKey],
        paragraphSpacing: DEFAULT_EDITOR_SETTINGS.paragraphSpacing,
        lineSpacing: DEFAULT_EDITOR_SETTINGS.lineSpacing,
      },
    });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between pl-2">
        <span className="opacity-75 text-sm">{t("spacingAllNotes")}</span>
        <Button
          className="w-8 h-8 p-0"
          variant="outline"
          onClick={reset}
          title={t("spacingReset")}
        >
          <RotateCcw size={18} />
        </Button>
      </div>
      <SliderRow
        id="page-margin-slider"
        label={fillWidth ? t("pageMarginFillWidth") : t("pageMargin")}
        value={settings[marginKey]}
        min={0}
        max={200}
        unit=" px"
        onChange={(value) =>
          updateSettingsDebounced({ editor: { [marginKey]: value } })
        }
      />
      <SliderRow
        id="paragraph-spacing-slider"
        label={t("paragraphSpacing")}
        value={settings.paragraphSpacing}
        min={0}
        max={60}
        unit=" px"
        onChange={(value) =>
          updateSettingsDebounced({ editor: { paragraphSpacing: value } })
        }
      />
      <SliderRow
        id="line-spacing-slider"
        label={t("lineSpacing")}
        value={settings.lineSpacing}
        min={100}
        max={300}
        unit="%"
        onChange={(value) =>
          updateSettingsDebounced({ editor: { lineSpacing: value } })
        }
      />
    </div>
  );
}
