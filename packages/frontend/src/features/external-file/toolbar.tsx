// custom: top bar buttons for a .md file (read only) and for a copy of one
import { IconBook, IconDeviceFloppy } from "@tabler/icons-react";
import { HeaderbarButton } from "@/components/headerbar-button";
import { TextTooltip } from "@/components/ui/tooltip";
import {
  saveShownFile,
  useEditCopy,
  useNoteSource,
  useSaveNoteAs,
} from "./actions";

const EDIT_LABEL = "Read only. Click to edit a copy";
const SAVE_LABEL = "Save As (.md file)";

export function ExternalFileToolbar() {
  const editCopy = useEditCopy();
  return (
    <div className="flex gap-1">
      <TextTooltip text={EDIT_LABEL}>
        <HeaderbarButton aria-label={EDIT_LABEL} onClick={editCopy}>
          <IconBook size={20} className="text-primary" />
        </HeaderbarButton>
      </TextTooltip>
      <TextTooltip text={SAVE_LABEL}>
        <HeaderbarButton aria-label={SAVE_LABEL} onClick={saveShownFile}>
          <IconDeviceFloppy size={20} />
        </HeaderbarButton>
      </TextTooltip>
    </div>
  );
}

/** Shown only for a note that was copied from a .md file. */
export function SaveNoteAsButton({ noteId }: { noteId: string }) {
  const source = useNoteSource(noteId);
  const saveAs = useSaveNoteAs(noteId);
  if (!source) return null;
  return (
    <TextTooltip text={SAVE_LABEL}>
      <HeaderbarButton aria-label={SAVE_LABEL} onClick={() => saveAs(source)}>
        <IconDeviceFloppy size={20} />
      </HeaderbarButton>
    </TextTooltip>
  );
}
