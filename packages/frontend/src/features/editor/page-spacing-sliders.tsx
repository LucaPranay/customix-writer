// custom: sliders for the page margin, paragraph spacing and line spacing.
// They sit in the "Customize page appearance" menu, right under the Fill width
// switch, and change the global settings, so they apply to every note.
import { DEFAULT_EDITOR_SETTINGS } from "@darkwrite/common";
import { RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useEditorSettings } from "@/features/settings/hooks/use-settings";
import { useSettingsActions } from "@/features/settings/store/settings-actions";
import {
  resetTextZoom,
  setTextZoom,
  TEXT_ZOOM_MAX,
  TEXT_ZOOM_MIN,
  useTextZoom,
} from "./text-zoom";

export function SliderRow(props: {
  id: string;
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (value: number) => void;
  /** shows the value in another way than "value + unit" */
  format?: (value: number) => string;
  /** greyed out and not movable */
  disabled?: boolean;
}) {
  return (
    <div
      className={`flex flex-col gap-1 px-2 ${props.disabled ? "opacity-50" : ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={props.id}>{props.label}</label>
        <span className="tabular-nums opacity-75 whitespace-nowrap">
          {props.format
            ? props.format(props.value)
            : `${props.value}${props.unit}`}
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
        characterSpacing: DEFAULT_EDITOR_SETTINGS.characterSpacing,
      },
    });

  // When Fill width is on, the margin comes from Settings (the gear menu).
  const marginLabel = fillWidth ? (
    <>
      {t("marginSetInSettingsBefore")} <span aria-hidden="true">⚙</span>{" "}
      {t("marginSetInSettingsAfter")}
    </>
  ) : (
    t("pageMargin")
  );

  return (
    <div className="flex flex-col gap-2">
      <SliderRow
        id="page-margin-slider"
        label={marginLabel}
        value={fillWidth ? settings.pageMarginFillWidth : settings.pageMargin}
        min={0}
        max={200}
        unit=" px"
        disabled={fillWidth}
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
      <SliderRow
        id="character-spacing-slider"
        label={t("characterSpacing")}
        value={settings.characterSpacing}
        min={-5}
        max={30}
        unit=" em"
        format={(value) => `${(value / 100).toFixed(2)} em`}
        onChange={(value) =>
          updateSettingsDebounced({ editor: { characterSpacing: value } })
        }
      />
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
    </div>
  );
}

// custom: text zoom slider; same zoom as Ctrl +, Ctrl - and Ctrl + mouse wheel.
// It scales the note text only, and the reset button goes back to 100%.
export function TextZoomSlider() {
  const percent = useTextZoom();
  return (
    <div className="flex items-end gap-1">
      <div className="grow">
        <SliderRow
          id="text-zoom-slider"
          label="Text size (zoom)"
          value={percent}
          min={TEXT_ZOOM_MIN}
          max={TEXT_ZOOM_MAX}
          unit="%"
          onChange={setTextZoom}
        />
      </div>
      <Button
        className="w-8 h-8 p-0 mb-0.5 shrink-0"
        variant="outline"
        onClick={resetTextZoom}
        title="Back to 100%"
      >
        <RotateCcw size={18} />
      </Button>
    </div>
  );
}

// custom: transparency of the whole window; sits at the top of the appearance menu
export function WindowTransparencySlider() {
  const settings = useEditorSettings();
  const { updateSettingsDebounced } = useSettingsActions();
  return (
    <SliderRow
      id="window-opacity-slider"
      label="Window transparency"
      value={settings.windowOpacity ?? 100}
      min={20}
      max={100}
      unit="%"
      format={(value) => `${value}% visible`}
      onChange={(value) =>
        updateSettingsDebounced({ editor: { windowOpacity: value } })
      }
    />
  );
}
