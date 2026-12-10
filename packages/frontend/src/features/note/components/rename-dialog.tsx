// custom: "Rename" in the right-click menu of a note (Home list and left bar)
import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  Button,
  Input,
} from "@/components/ui";
import { useAppDispatch } from "@/features/store/hooks";
import { updateNote } from "../store/note.thunk";

const useRename = create<{ noteId: string | null; title: string }>(() => ({
  noteId: null,
  title: "",
}));

export function showRenameDialog(noteId: string, title: string) {
  useRename.setState({ noteId, title });
}

export function RenameNoteDialog() {
  const dispatch = useAppDispatch();
  const { noteId, title } = useRename();
  const [value, setValue] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!noteId) return;
    setValue(title);
    // the window takes the focus a moment after it opens
    const timer = setTimeout(() => {
      input.current?.focus();
      input.current?.select();
    }, 60);
    return () => clearTimeout(timer);
  }, [noteId, title]);

  const close = () => useRename.setState({ noteId: null });
  const save = () => {
    if (noteId) {
      dispatch(
        updateNote({
          id: noteId,
          title: value.trim(),
          modifiedAt: new Date().toISOString(),
        }),
      );
    }
    close();
  };

  return (
    <AlertDialog
      open={noteId !== null}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <AlertDialogContent className="max-w-96!">
        <AlertDialogTitle>Rename note</AlertDialogTitle>
        <AlertDialogDescription>
          Only the title changes. The text stays as it is.
        </AlertDialogDescription>
        <Input
          ref={input}
          value={value}
          placeholder="Untitled"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
          }}
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={close} className="w-1/2">
            Cancel
          </Button>
          <Button onClick={save} className="w-1/2">
            Rename
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
