// custom: the line under the title that says where a note comes from, and
// the same words for a .md file that is shown read only
import { use } from "react";
import { useNavigate } from "react-router-dom";
import { DarkwriteAPIClient } from "@/api/api-client";
import { EditorContext } from "../editor/store/editor-context";
import { openFileAgain, useNoteSource } from "./actions";

const linkClass =
  "underline underline-offset-2 hover:opacity-100 cursor-pointer";

const day = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
      })
    : "";

export function ShowFileLink({ path }: { path: string }) {
  return (
    <button
      type="button"
      className={linkClass}
      onClick={() => DarkwriteAPIClient.desktop.shell.showItemInFolder(path)}
    >
      Show file
    </button>
  );
}

/** In a note copied from a .md file. */
export function FileCopyNotice() {
  const { noteId } = use(EditorContext);
  const source = useNoteSource(noteId);
  const navigate = useNavigate();
  if (!source) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm select-none">
      <span className="opacity-70">
        Copy of <b>{source.name}.md</b> · the original file is not changed
      </span>
      {source.status !== "missing" && <ShowFileLink path={source.path} />}
      {source.status === "changed" && (
        <span className="font-medium">
          The original file changed on {day(source.changedAt)}.{" "}
          <button
            type="button"
            className={linkClass}
            onClick={() => openFileAgain(source.path, navigate)}
          >
            Open it
          </button>
        </span>
      )}
      {source.status === "missing" && (
        <span className="font-medium">
          The original file is no longer at its place.
        </span>
      )}
    </div>
  );
}
