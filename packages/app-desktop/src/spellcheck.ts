import type { BrowserWindow } from "electron";
import log from "electron-log";

/**
 * custom: sets the spell check languages (the red underline) from the user's
 * setting. Codes the system does not know are skipped. If nothing valid is
 * left, English (US) is used, which was the original behaviour.
 */
export function applySpellcheckLanguages(
  win: BrowserWindow,
  languages: string[] | undefined,
) {
  const session = win.webContents.session;
  const available = session.availableSpellCheckerLanguages;
  let chosen = (languages ?? []).filter((l) => available.includes(l));
  if (chosen.length === 0 && available.includes("en-US")) chosen = ["en-US"];
  if (chosen.length === 0) return;
  try {
    session.setSpellCheckerLanguages(chosen);
    log.info(`Spell check languages: ${chosen.join(", ")}`);
  } catch (e) {
    log.warn("Could not set spell check languages", e);
  }
}
