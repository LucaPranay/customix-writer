// custom: what can be done with a .md file: edit a copy of it, save Markdown
// outside the program
import type { ExternalSource } from "@darkwrite/common";
import { useEffect, useRef, useState } from "react";
import { DarkwriteAPIClient } from "@/api/api-client";
import { ensureNoteContent } from "@/features/editor/store/editor.thunk";
import { useEditorActions } from "@/features/editor/store/editor-actions";
import {
  generateMarkdown,
  hydrateImages,
  markdownToDocument,
} from "@/features/export/serializers";
import { navigateToNote } from "@/features/navigation/navigator";
import { createNote } from "@/features/note/store/note.thunk";
import { selectNoteById } from "@/features/note/store/note-selectors";
import notify from "@/features/notifications/notify";
import { useAppDispatch, useAppStore } from "@/features/store/hooks";
import { useExternalFile } from "./store";

/** Switches from reading the file to writing in a note made from it. */
export function useEditCopy() {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const { setEditable } = useEditorActions();
  const busy = useRef(false);

  const makeCopy = async () => {
    const file = useExternalFile.getState().file;
    if (!file) return;

    // the copy made earlier from the same content, unless it was thrown away
    const existing = file.copyNoteId
      ? selectNoteById(store.getState(), file.copyNoteId)
      : undefined;
    const usable =
      existing &&
      !existing.isTrashed &&
      existing.workspaceId === store.getState().session.workspaceId;
    let noteId = usable ? existing.id : null;

    if (!noteId) {
      const created = await dispatch(
        createNote({ navigateAfter: false, overrides: { title: file.name } }),
      );
      if (created.isErr()) {
        notify.error("Could not make the copy.");
        return;
      }
      noteId = created.value.id;
      // a new note comes with its default look; only the text is replaced
      const blank = await DarkwriteAPIClient.note.getDocument(noteId);
      const saved = await DarkwriteAPIClient.note.setDocument(
        noteId,
        JSON.stringify({
          ...(blank.isOk() ? blank.value.document : { customizations: {} }),
          contents: markdownToDocument(file.content),
        }),
      );
      if (saved.isErr()) {
        notify.error("Could not make the copy.");
        return;
      }
      await DarkwriteAPIClient.externalFile.rememberCopy(
        file.path,
        file.content,
        noteId,
      );
      useExternalFile.setState({ file: { ...file, copyNoteId: noteId } });
    }

    setEditable(true);
    navigateToNote(noteId);
  };

  return async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      await makeCopy();
    } finally {
      busy.current = false;
    }
  };
}

async function saveOutside(content: string, sourcePath: string) {
  const saved = await DarkwriteAPIClient.externalFile.saveAs(
    content,
    sourcePath,
  );
  if (saved.isErr()) notify.error("Could not save the file.");
  else if (saved.value) notify.success(`Saved: ${saved.value}`);
}

/** Save As while reading: the file exactly as it is. */
export function saveShownFile() {
  const file = useExternalFile.getState().file;
  if (file) saveOutside(file.content, file.path);
}

/** The .md file this note was copied from, if it was. */
export function useNoteSource(noteId: string) {
  const [source, setSource] = useState<ExternalSource | null>(null);
  useEffect(() => {
    setSource(null);
    let current = true;
    DarkwriteAPIClient.externalFile?.getSource(noteId).map((found) => {
      if (current) setSource(found);
    });
    return () => {
      current = false;
    };
  }, [noteId]);
  return source;
}

/** Save As for a note: its present content as a Markdown file. */
export function useSaveNoteAs(noteId: string) {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  return async (source: ExternalSource) => {
    const note = selectNoteById(store.getState(), noteId);
    if (!note) return;
    const content =
      store.getState().editor.docs[noteId]?.contents ??
      (await dispatch(ensureNoteContent(noteId)).unwrapOr(null))?.contents;
    if (!content) {
      notify.error("Could not save the file.");
      return;
    }
    // pictures added in the program travel inside the file
    const withPictures = (await hydrateImages(content)) ?? content;
    let markdown = `${generateMarkdown(note, withPictures).trimEnd()}\n`;
    if (source.crlf) markdown = markdown.replace(/\n/g, "\r\n");
    await saveOutside(markdown, source.path);
  };
}
