// custom: a small ".md" mark next to a note that was copied from a .md file
import { useIsFileCopy } from "./store";

export function MdMark({ noteId }: { noteId: string }) {
  const isCopy = useIsFileCopy(noteId);
  if (!isCopy) return null;
  return (
    <span
      title="Copy of a .md file"
      className="shrink-0 rounded border border-current px-1 text-[10px] leading-4 opacity-60 select-none"
    >
      .md
    </span>
  );
}
