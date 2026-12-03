import { useEffect } from "react";
import { toggleSidebar } from "@/context/local-state";
import { openShortcuts } from "@/features/help/shortcuts";
import { toggleFocusMode } from "@/features/layout/focus-mode";
import {
  getCurrentNoteIdFromPath,
  navigateToNote,
} from "@/features/navigation/navigator";
import { selectParentIdTree } from "@/features/note/store/note-selectors";
import { showSearch } from "@/features/search/search-state";
import { useSettingsActions } from "@/features/settings/store/settings-actions";
import { useAppStore } from "@/features/store/hooks";

/** True when text is selected inside the note editor. */
const hasEditorSelection = () => {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !selection.anchorNode) {
    return false;
  }
  return Boolean(
    document.querySelector(".ProseMirror")?.contains(selection.anchorNode),
  );
};

export const useShortcuts = () => {
  const store = useAppStore();
  const { getSettings, updateSettings } = useSettingsActions();
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const cmd = (key: string) => {
        return e.key === key && (e.metaKey || e.ctrlKey);
      };
      const alt = (key: string) => {
        return e.key === key && e.altKey;
      };
      const cmdShift = (key: string) =>
        e.key.toLowerCase() === key &&
        (e.metaKey || e.ctrlKey) &&
        e.shiftKey &&
        !e.altKey;
      if (e.key === "F1") {
        // custom: F1 opens the list of keyboard shortcuts
        e.preventDefault();
        openShortcuts();
      } else if (cmd("k")) {
        // custom: like in Notion, Ctrl+K with text selected makes a link;
        // without a selection it opens the search
        if (hasEditorSelection()) {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent("dw:open-link"));
        } else {
          showSearch();
        }
      } else if (alt("b")) {
        toggleSidebar();
      } else if (cmdShift("l")) {
        // custom: Ctrl+Shift+L switches between dark and light mode (as in Notion)
        e.preventDefault();
        const mode = getSettings().appearance.themeMode;
        const isDark =
          mode === "dark" ||
          (mode === "system" &&
            window.matchMedia("(prefers-color-scheme: dark)").matches);
        updateSettings({
          appearance: { themeMode: isDark ? "light" : "dark" },
        });
      } else if (cmdShift("f")) {
        // custom: Ctrl+Shift+F switches the focus mode (blurred screen behind the window)
        e.preventDefault();
        const { focusBlur, focusDim } = getSettings().editor;
        toggleFocusMode(focusBlur ?? 20, focusDim ?? 40);
      } else if (cmdShift("u")) {
        // custom: Ctrl+Shift+U goes up one level in the page tree (as in Notion)
        e.preventDefault();
        const noteId = getCurrentNoteIdFromPath();
        if (!noteId) return;
        const parents = selectParentIdTree(store.getState(), noteId);
        const parentId = parents[parents.length - 1];
        if (parentId) navigateToNote(parentId);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [store, getSettings, updateSettings]);
};
