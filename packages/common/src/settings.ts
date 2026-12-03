import _ from "lodash";
import type { PageSize } from "./pdf";

export type ThemeMode = "light" | "dark" | "system";

export const DEFAULT_THEME_SETTINGS = {
  themeMode: "dark" as ThemeMode,
  lightColorScheme: "darkwrite-catppuccin-latte" as string,
  darkColorScheme: "darkwrite-default" as string,
  accentColor: "#2867B8" as string,
  useSystemWindowFrame: false as boolean,
  useSystemAccentColor: false as boolean,
  fonts: {
    sans: "system-ui" as string,
    serif: "ui-serif" as string,
    code: "ui-monospace" as string,
    ui: "system-ui" as string,
  },
  experimental: {
    /** @deprecated no longer used */
    darwinCustomTitlebarEnabled: false as boolean,
  },
  customCSS: "" as string,
};

export const DEFAULT_EDITOR_SETTINGS = {
  spellcheckerEnabled: true as boolean,
  codeIndentSize: 4 as number,
  wordCountHudEnabled: false as boolean,
  disabledCommandItems: [] as string[],
  preferredPageSize: "A4" as PageSize,
  showTextDirectionControls: false as boolean,
  openFilesOnDoubleClick: false as boolean,
  /** custom: distance in px between the text and the edge of the note area (default matches the original 64 + 16) */
  /** custom: spell check (red underline) languages, as Chromium dictionary codes */
  spellcheckLanguages: ["en-US"] as string[],
  pageMargin: 72 as number,
  /** custom: page margin used when the note's "Fill width" switch is on */
  pageMarginFillWidth: 12 as number,
  /** custom: space in px above and below each paragraph (default matches the original my-1) */
  paragraphSpacing: 4 as number,
  /** custom: line height inside a paragraph, in percent of the font size (original: 178) */
  lineSpacing: 178 as number,
  /** custom: extra space between letters, in hundredths of the font size (0 = as before) */
  characterSpacing: 0 as number,
  /** custom: the window stays above all other windows */
  alwaysOnTop: false as boolean,
  /** custom: transparency of the whole window, 20 to 100 percent (100 = solid) */
  windowOpacity: 100 as number,
  /** custom: focus mode: blur of the screen behind the window, in px */
  focusBlur: 20 as number,
  /** custom: focus mode: how dark the screen behind the window is, in percent */
  focusDim: 40 as number,
};

export const DEFAULT_CLIENT_SETTINGS = {
  autoUpdateCheck: false as boolean,
  language: "en" as string,
};

export type ThemeSettings = typeof DEFAULT_THEME_SETTINGS;
export type EditorSettings = typeof DEFAULT_EDITOR_SETTINGS;
export type ClientSettings = typeof DEFAULT_CLIENT_SETTINGS;

export type DarkwriteUserSettings = {
  appearance: ThemeSettings;
  editor: EditorSettings;
  client: ClientSettings;
  version: 2;
};

export const getDefaultUserSettings = () =>
  _.cloneDeep({
    appearance: DEFAULT_THEME_SETTINGS,
    client: DEFAULT_CLIENT_SETTINGS,
    editor: DEFAULT_EDITOR_SETTINGS,
    version: 2,
  }) satisfies DarkwriteUserSettings;

export const mergeUserSettings = (settings: Partial<DarkwriteUserSettings>) =>
  _.merge(getDefaultUserSettings(), settings) as DarkwriteUserSettings;
