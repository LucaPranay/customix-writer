import EditorMenu from "../editor/editor-menu";
import ReaderModeToggle from "../editor/reader-mode-toggle";
import StylePopover from "../editor/style-popover";
import FavoriteToggle from "./favorite-toggle";

export default function Toolbar({
  noteId,
  compact,
}: {
  noteId: string;
  /** custom: narrow top bar, Reader mode and favourite live in the menu */
  compact?: boolean;
}) {
  return (
    <div className="flex gap-1">
      {!compact && <ReaderModeToggle />}
      {!compact && <FavoriteToggle id={noteId} />}
      <StylePopover id={noteId} />
      <EditorMenu noteId={noteId} compact={compact} />
    </div>
  );
}
