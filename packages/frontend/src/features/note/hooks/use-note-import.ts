import type { NoteImportResult } from "@darkwrite/common";
import { DarkwriteAPIClient } from "@/api/api-client";
import { emitEditorEvent } from "@/features/editor/event/editor-bus";
import { EditorEventType } from "@/features/editor/event/types";

type ImportResult = NoteImportResult;

/** Puts the content of imported files (Markdown, HTML or Darkwrite JSON) into a note. */
export function insertImported(
  noteId: string,
  result: ImportResult,
  instanceId?: string,
) {
  switch (result.type) {
    case "html": {
      emitEditorEvent({
        noteId,
        type: EditorEventType.INSERT_CONTENT,
        payload: { type: "html", content: result.content.join("\n") },
        ...(instanceId ? { targetInstanceId: instanceId } : {}),
      });
      break;
    }
    case "json": {
      const json = result.content.map((c) => JSON.parse(c).contents);
      for (const item of json) {
        emitEditorEvent({
          noteId,
          type: EditorEventType.INSERT_CONTENT,
          payload: { type: "json", content: item },
          ...(instanceId ? { targetInstanceId: instanceId } : {}),
        });
      }
      break;
    }
    case "md": {
      emitEditorEvent({
        noteId,
        type: EditorEventType.INSERT_CONTENT,
        payload: { type: "md", content: result.content.join("\n") },
        ...(instanceId ? { targetInstanceId: instanceId } : {}),
      });
      break;
    }
  }
}

export default function useNoteImport(noteId: string, instanceId: string) {
  const importNotes = async () => {
    const apiResult = await DarkwriteAPIClient.note.import();
    if (apiResult.isErr()) return;
    insertImported(noteId, apiResult.value, instanceId);
  };
  return { importNotes };
}
