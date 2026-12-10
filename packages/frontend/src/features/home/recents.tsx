import { Search, Star } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui";
import { getNoteIcon } from "@/lib/utils";
import { MdMark } from "../external-file/md-mark";
import { navigateToNote } from "../navigation/navigator";
import { NoteContextMenuContainer } from "../note/note-context-menu";
import useRecents from "./use-recents";

// custom: letters without accents and in lower case, so "comunicari" finds "Comunicări"
const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const changed = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleString("ro-RO", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
};

export default function RecentNotes() {
  const { recents } = useRecents();
  const { t } = useTranslation();
  // custom: the list shows all notes, newest first, with a box that narrows it
  const [filter, setFilter] = useState("");
  const [onlyStarred, setOnlyStarred] = useState(false);
  const wanted = plain(filter.trim());
  const narrowed = onlyStarred ? recents.filter((n) => n.isFavorite) : recents;
  const shown = wanted
    ? narrowed.filter((note) =>
        plain(note.title || t("defaults.pageTitle")).includes(wanted),
      )
    : narrowed;
  const narrowedDown = Boolean(wanted) || onlyStarred;
  return (
    <div className="flex flex-col bg-view-2 top-highlight rounded-xl drop-shadow-sm drop-shadow-black/2 p-1">
      <div className="flex items-center justify-between gap-3 p-3">
        <h2 className="text-foreground text-xl tracking-tight">
          All notes{" "}
          <span className="text-sm opacity-60">
            {narrowedDown
              ? `${shown.length} of ${recents.length}`
              : recents.length}
            , newest first
          </span>
        </h2>
        <div className="flex items-center gap-2">
          {/* custom: shows only the notes with a star (the left bar "Favorites") */}
          <button
            type="button"
            onClick={() => setOnlyStarred(!onlyStarred)}
            aria-pressed={onlyStarred}
            title="Show only starred notes"
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm ${onlyStarred ? "bg-primary/25" : "bg-view-1 opacity-80 hover:opacity-100"}`}
          >
            <Star
              size={14}
              className={onlyStarred ? "fill-yellow-400 text-yellow-400" : ""}
            />
            Starred
          </button>
          <label className="flex items-center gap-2 rounded-lg bg-view-1 px-3 py-1.5 text-sm w-60 max-w-full">
            <Search size={16} className="shrink-0 opacity-60" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search by title"
              aria-label="Search by title"
              className="w-full bg-transparent outline-hidden"
            />
          </label>
        </div>
      </div>
      {shown.length === 0 && (
        <p className="p-3 text-sm opacity-60">
          {onlyStarred
            ? "No starred note matches."
            : "No note with this title."}
        </p>
      )}
      {shown.map((note) => (
        <NoteContextMenuContainer key={note.id} noteId={note.id}>
          <Button
            className="justify-start gap-2 rounded-lg active:pushdown-99%"
            key={note.id}
            onClick={() => navigateToNote(note.id)}
            variant={"ghost"}
          >
            <span>{getNoteIcon(note.icon)}</span>
            <span className="w-full overflow-hidden text-ellipsis whitespace-nowrap text-start">
              {note.title || t("defaults.pageTitle")}
            </span>
            {note.isFavorite && (
              <Star
                size={14}
                aria-label="Starred"
                className="shrink-0 fill-yellow-400 text-yellow-400"
              />
            )}
            <MdMark noteId={note.id} />
            {/* custom: the date of the last change tells apart notes without a title */}
            <span className="shrink-0 text-xs opacity-60 tabular-nums">
              {changed(note.modifiedAt)}
            </span>
          </Button>
        </NoteContextMenuContainer>
      ))}
    </div>
  );
}
