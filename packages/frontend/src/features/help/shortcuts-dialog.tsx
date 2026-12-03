// custom: the "Keyboard shortcuts" window. Opened with F1, from the Help menu
// of the program, or from the three-line menu. See shortcuts.ts for the list.
import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { SHORTCUT_GROUPS } from "./shortcuts";

function Keys({ keys }: { keys: string }) {
  // typed characters (like "## ") are shown as they are; key combinations as separate keys
  const typed = keys.includes(" ") || keys.startsWith("~") || keys === "---";
  if (typed) {
    return (
      <span className="font-mono text-sm rounded-md bg-secondary/50 px-1.5 py-0.5 whitespace-pre">
        {keys}
      </span>
    );
  }
  const parts =
    keys === "Ctrl++"
      ? ["Ctrl", "+"]
      : keys === "Ctrl+-"
        ? ["Ctrl", "-"]
        : keys.split("+");
  return (
    <span className="flex shrink-0 flex-nowrap justify-end gap-1">
      {parts.map((part, index) => (
        <kbd
          // biome-ignore lint/suspicious/noArrayIndexKey: parts of one fixed combination
          key={index}
          className="rounded-md border border-border/60 bg-secondary/40 px-1.5 py-0.5 text-xs font-sans text-foreground/90"
        >
          {part}
        </kbd>
      ))}
    </span>
  );
}

export default function ShortcutsDialog() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener("dw:open-shortcuts", show);
    return () => window.removeEventListener("dw:open-shortcuts", show);
  }, []);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-[min(56rem,calc(100vw-2rem))]! w-full h-[80vh] p-4 glass border-border/50 top-highlight flex flex-col outline-none">
        <DialogTitle className="text-lg">Keyboard shortcuts</DialogTitle>
        <DialogDescription className="sr-only">
          All keyboard shortcuts of Customix Writer
        </DialogDescription>
        <div className="overflow-y-auto overflow-x-hidden scroll-view grow pr-1 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5 items-start content-start">
          {SHORTCUT_GROUPS.map((group) => (
            <section key={group.title}>
              <h3 className="text-sm font-semibold text-muted-foreground mb-1.5">
                {group.title}
              </h3>
              <ul className="flex flex-col">
                {group.items.map((item) => (
                  <li
                    key={`${item.label}-${item.keys}`}
                    className="flex items-center justify-between gap-3 py-1 border-b border-border/20 last:border-0"
                  >
                    <span className="text-sm min-w-0">{item.label}</span>
                    <Keys keys={item.keys} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
