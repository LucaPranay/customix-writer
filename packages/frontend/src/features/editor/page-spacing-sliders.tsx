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
  /** greyed out and not movable */
  disabled?: boolean;
  /** small text under the slider */
  hint?: string;
}) {
  return (
    <div
      className={`flex flex-col gap-1 px-2 ${props.disabled ? "opacity-50" : ""}`}
    >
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
        disabled={props.disabled}
        className="w-full accent-primary disabled:cursor-not-allowed"
      />
      {props.hint && <span className="text-sm">{props.hint}</span>}
    </div>
  );
}

export function PageSpacingSliders({ fillWidth }: { fillWidth: boolean }) {
  const { t } = useTranslation("translation", {
    keyPrefix: "editor.customizations",
  });
  const settings = useEditorSettings();
  const { updateSettingsDebounced } = useSettingsActions();

  const reset = () =>
    updateSettingsDebounced({
      editor: {
        pageMargin: DEFAULT_EDITOR_SETTINGS.pageMargin,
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
        label={t("pageMargin")}
        value={fillWidth ? settings.pageMarginFillWidth : settings.pageMargin}
        min={0}
        max={200}
        unit=" px"
        disabled={fillWidth}
        hint={fillWidth ? t("marginSetInSettings") : undefined}
        onChange={(value) =>
          updateSettingsDebounced({ editor: { pageMargin: value } })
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
