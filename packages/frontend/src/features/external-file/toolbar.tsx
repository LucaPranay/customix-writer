// custom: top bar buttons for a .md file (read only) and for a copy of one
import { IconBook, IconFileExport } from "@tabler/icons-react";
import { HeaderbarButton } from "@/components/headerbar-button";
import { TextTooltip } from "@/components/ui/tooltip";
import { useNoteExport } from "../export/note-exporter";
import { exportShownFile, useEditCopy, useNoteSource } from "./actions";

const EDIT_LABEL = "Read only. Click to edit a copy in Flowy Writer";
const EXPORT_LABEL = "Export as .md file";
const EXPORT_NOTE =
  "Writes a .md file on your disk. The note itself stays saved in Flowy Writer.";
const EXPORT_FILE =
  "Writes a copy of this file to another place on your disk. Nothing else changes.";

export function ExternalFileToolbar() {
  const editCopy = useEditCopy();
  return (
    <div className="flex gap-1">
      <TextTooltip text={`${EDIT_LABEL} (the file stays as it is)`}>
        <HeaderbarButton aria-label={EDIT_LABEL} onClick={editCopy}>
          <IconBook size={20} className="text-primary" />
        </HeaderbarButton>
      </TextTooltip>
      <TextTooltip text={EXPORT_FILE}>
        <HeaderbarButton aria-label={EXPORT_LABEL} onClick={exportShownFile}>
          <IconFileExport size={20} />
        </HeaderbarButton>
      </TextTooltip>
    </div>
  );
}

/** Shown only for a note that was copied from a .md file. */
export function ExportNoteButton({ noteId }: { noteId: string }) {
  const source = useNoteSource(noteId);
  const exporter = useNoteExport();
  if (!source) return null;
  return (
    <TextTooltip text={EXPORT_NOTE}>
      <HeaderbarButton
        aria-label={EXPORT_LABEL}
        onClick={() => exporter.exportMarkdown(noteId)}
      >
        <IconFileExport size={20} />
      </HeaderbarButton>
    </TextTooltip>
  );
}
