import { FileUp, SquarePen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { DarkwriteAPIClient } from "@/api/api-client";
import { Button } from "@/components/ui";
import {
  EXTERNAL_FILE_ROUTE,
  useExternalFile,
} from "@/features/external-file/store";
import { useAppDispatch } from "@/features/store/hooks";
import ConstrainedWidth from "../editor/constrained-width";
import { insertImported } from "../note/hooks/use-note-import";
import { createNote } from "../note/store/note.thunk";
import RecentNotes from "./recents";

export default function HomePage() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  return (
    <div className="flex items-center flex-col px-24 editor-fade-in min-h-full relative p-12">
      <ConstrainedWidth className="flex flex-col gap-6">
        <div className="flex items-center w-full justify-between">
          <h1 className="text-2xl pl-2 font-semibold tracking-tight">
            {t("home.welcome")}
          </h1>
          <div className="flex gap-2">
            {/* custom: a Markdown file opens read only, like "Open with" in
                Windows; an HTML or Flowy Writer JSON file becomes a note named after it */}
            <Button
              onClick={async () => {
                const picked = await DarkwriteAPIClient.externalFile.pick();
                if (picked.isErr() || !picked.value) return;
                if (picked.value.kind === "markdown") {
                  useExternalFile.getState().setFile(picked.value.file);
                  navigate(EXTERNAL_FILE_ROUTE);
                  return;
                }
                const imported = {
                  value: {
                    content: [picked.value.content],
                    type: picked.value.type,
                  },
                };
                const created = await dispatch(
                  createNote({
                    navigateAfter: true,
                    overrides: { title: picked.value.name },
                  }),
                );
                if (created.isErr()) return;
                const noteId = created.value.id;
                // wait until the editor of the new note is on screen and loaded
                let tries = 0;
                const timer = setInterval(() => {
                  tries += 1;
                  const ready =
                    window.location.hash.includes(noteId) &&
                    document.querySelector(".ProseMirror");
                  if (ready || tries > 50) {
                    clearInterval(timer);
                    if (ready) {
                      setTimeout(
                        () => insertImported(noteId, imported.value),
                        600,
                      );
                    }
                  }
                }, 150);
              }}
              variant="secondary"
              className="translate-y-0.5 active:pushdown-98%"
            >
              <FileUp size={16} />
              Open file
            </Button>
            <Button
              onClick={() => {
                dispatch(createNote({ navigateAfter: true }));
              }}
              variant="secondary"
              // y offset is for optical balance with the welcome text
              className="translate-y-0.5 active:pushdown-98%"
            >
              <SquarePen size={16} />
              {t("sidebar.button.newPage")}
            </Button>
          </div>
        </div>
        <RecentNotes />
      </ConstrainedWidth>
    </div>
  );
}
