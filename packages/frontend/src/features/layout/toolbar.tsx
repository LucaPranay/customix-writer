import EditorMenu from "../editor/editor-menu";
import ReaderModeToggle from "../editor/reader-mode-toggle";
import StylePopover from "../editor/style-popover";
import { ExportNoteButton } from "../external-file/toolbar";
import AlwaysOnTopToggle from "./always-on-top";
import FavoriteToggle from "./favorite-toggle";
import FocusModeToggle from "./focus-mode";
import type { BarMode } from "./use-narrow-window";

export default function Toolbar({
  noteId,
  mode = "full",
}: {
  noteId: string;
  /** custom: how much of the top bar fits; see use-narrow-window.ts */
  mode?: BarMode;
}) {
  return (
    <div className="flex gap-1">
      {mode === "full" && <ReaderModeToggle />}
      {/* custom: only for a note copied from a .md file */}
      {mode === "full" && <ExportNoteButton noteId={noteId} />}
      {mode === "full" && <FavoriteToggle id={noteId} />}
      {mode === "full" && <AlwaysOnTopToggle />}
      {mode === "full" && <FocusModeToggle />}
      {/* custom: the menu sits to the left of the appearance (brush) button */}
      <EditorMenu noteId={noteId} mode={mode} />
      <StylePopover id={noteId} />
    </div>
  );
}
