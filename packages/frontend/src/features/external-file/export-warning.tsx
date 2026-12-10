// custom: a question before a note is written as a .md file, asked only when
// something would be lost
import { create } from "zustand";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  Button,
} from "@/components/ui";

const useWarning = create<{
  message: string | null;
  resolve: ((go: boolean) => void) | null;
}>(() => ({ message: null, resolve: null }));

/** Shows the question; true when the person chooses to export anyway. */
export function confirmMarkdownLoss(message: string) {
  return new Promise<boolean>((resolve) => {
    useWarning.setState({ message, resolve });
  });
}

export function ExportWarningDialog() {
  const message = useWarning((s) => s.message);
  const answer = (go: boolean) => {
    useWarning.getState().resolve?.(go);
    useWarning.setState({ message: null, resolve: null });
  };
  return (
    <AlertDialog open={message !== null}>
      <AlertDialogContent className="max-w-96!">
        <AlertDialogTitle>Export as a .md file?</AlertDialogTitle>
        <AlertDialogDescription>
          {message} The note itself stays as it is in Flowy Writer.
        </AlertDialogDescription>
        <div className="flex justify-end gap-2">
          <Button
            variant="secondary"
            onClick={() => answer(false)}
            className="w-1/2"
          >
            Cancel
          </Button>
          <Button onClick={() => answer(true)} className="w-1/2">
            Export anyway
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
