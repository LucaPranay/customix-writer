import { FileUp, SquarePen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DarkwriteAPIClient } from "@/api/api-client";
import { Button } from "@/components/ui";
import { useAppDispatch } from "@/features/store/hooks";
import ConstrainedWidth from "../editor/constrained-width";
import { insertImported } from "../note/hooks/use-note-import";
import { createNote } from "../note/store/note.thunk";
import RecentNotes from "./recents";

export default function HomePage() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  return (
    <div className="flex items-center flex-col px-24 editor-fade-in min-h-full relative p-12">
      <ConstrainedWidth className="flex flex-col gap-6">
        <div className="flex items-center w-full justify-between">
          <h1 className="text-2xl pl-2 font-semibold tracking-tight">
            {t("home.welcome")}
          </h1>
          <div className="flex gap-2">
            {/* custom: open a Markdown, HTML or Darkwrite JSON file as a new note */}
            <Button
              onClick={async () => {
                const imported = await DarkwriteAPIClient.note.import();
                if (imported.isErr()) return;
                const created = await dispatch(
                  createNote({ navigateAfter: true }),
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
