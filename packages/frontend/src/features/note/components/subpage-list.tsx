// custom: under the title of a page, the list of its subpages
import { use } from "react";
import { useTranslation } from "react-i18next";
import { EditorContext } from "@/features/editor/store/editor-context";
import { useAppSelector } from "@/features/store/hooks";
import { getNoteIcon } from "@/lib/utils";
import { navigateToNote } from "../../navigation/navigator";
import { NoteContextMenuContainer } from "../note-context-menu";
import { selectNotesByParentId } from "../store/note-selectors";

export function SubpageList() {
  const { noteId } = use(EditorContext);
  const { t } = useTranslation();
  const workspaceId = useAppSelector((s) => s.session.workspaceId);
  const subpages = useAppSelector((s) =>
    selectNotesByParentId(s, workspaceId ?? "", noteId),
  );
  if (!noteId || subpages.length === 0) return null;
  return (
    <nav aria-label="Subpages" className="flex flex-col gap-0.5 select-none">
      <span className="text-xs opacity-60">Subpages ({subpages.length})</span>
      {subpages.map((note) => (
        <NoteContextMenuContainer key={note.id} noteId={note.id}>
          <button
            type="button"
            onClick={() => navigateToNote(note.id)}
            className="flex items-center gap-2 rounded-md px-1.5 py-1 -mx-1.5 text-start text-sm hover:hover-default cursor-pointer"
          >
            <span className="flex shrink-0">{getNoteIcon(note.icon)}</span>
            <span className="truncate font-medium underline-offset-2">
              {note.title || t("defaults.pageTitle")}
            </span>
          </button>
        </NoteContextMenuContainer>
      ))}
    </nav>
  );
}
