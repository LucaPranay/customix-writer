import { TooltipTrigger } from "@radix-ui/react-tooltip";
import {
  IconArrowLeft,
  IconArrowRight,
  IconBook,
  IconKeyboard,
  IconLayoutSidebar,
  IconMarkdown,
  IconMenu2,
  IconPin,
  IconStar,
} from "@tabler/icons-react";
import {
  Download,
  FileCode,
  FileText,
  Forward,
  Redo,
  Trash,
  Undo,
  Undo2,
  Upload,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { HeaderbarButton } from "@/components/headerbar-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuSwitchItem,
  DropdownMenuTrigger,
} from "@/components/ui";
import { Tooltip, TooltipContent } from "@/components/ui/tooltip";
import { useLocalStore } from "@/context/local-state";
import { useAppDispatch, useAppSelector } from "@/features/store/hooks";
import { cn } from "@/lib/utils";
import { PageSizeChooser } from "../export/page-size-chooser";
import { openShortcuts } from "../help/shortcuts";
import { usePinned } from "../layout/always-on-top";
import {
  IconFocusWave,
  useFocusMode,
  useToggleFocusMode,
} from "../layout/focus-mode";
import type { BarMode } from "../layout/use-narrow-window";
import { goBack, goForward } from "../navigation/navigator";
import { useNoteById } from "../note/hooks/use-note-by-id";
import { reorderFavorite, unfavorite } from "../note/store/note.thunk";
import useEditorMenu from "./hooks/use-editor-menu";
import { useEditorActions } from "./store/editor-actions";
import { selectEditorEditable } from "./store/editor-selectors";

function ExportChoice({ name, keeps }: { name: string; keeps: string }) {
  return (
    <span className="flex flex-col">
      <span>{name}</span>
      <span className="max-w-60 whitespace-normal text-xs opacity-60">
        {keeps}
      </span>
    </span>
  );
}

function EditorMenuContent({
  noteId,
  mode = "full",
}: {
  noteId: string;
  mode?: BarMode;
}) {
  const compact = mode !== "full";
  const [pinned, setPinned] = usePinned();
  const focusActive = useFocusMode();
  const toggleFocus = useToggleFocusMode();
  const tiny = mode === "tiny";
  const historyIndex: number = window.history.state?.idx ?? 0;
  const canGoBack = historyIndex > 0;
  const canGoForward = window.history.length > historyIndex + 1;
  const isSidebarCollapsed = useLocalStore((s) => s.isSidebarCollapsed);
  const spellcheck = useLocalStore((s) => s.useSpellcheck);
  const setSpellcheck = useLocalStore((s) => s.setSpellcheck);
  const editable = useAppSelector(selectEditorEditable);
  const { setEditable } = useEditorActions();
  const { note } = useNoteById(noteId);
  const dispatch = useAppDispatch();
  const { actions, isTrashed, wordCount, canUndo, canRedo } =
    useEditorMenu(noteId);
  const { t } = useTranslation();

  return (
    <DropdownMenuContent className="mr-2 top-highlight bg-view-2/85">
      {/* custom: in a very narrow window the arrows and the sidebar button
          also move from the top bar into this menu */}
      {tiny && (
        <>
          <DropdownMenuItem disabled={!canGoBack} onSelect={goBack}>
            <IconArrowLeft size={18} />
            {t("ui.history.back")}
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!canGoForward} onSelect={goForward}>
            <IconArrowRight size={18} />
            {t("ui.history.forward")}
          </DropdownMenuItem>
          {isSidebarCollapsed && (
            <DropdownMenuItem
              onSelect={() =>
                useLocalStore.setState({ isSidebarCollapsed: false })
              }
            >
              <IconLayoutSidebar size={18} />
              {t("sidebar.button.showSidebar")}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
        </>
      )}
      {/* custom: in a narrow window the Reader mode and favourite buttons
          move from the top bar into this menu */}
      {compact && (
        <>
          <DropdownMenuSwitchItem
            checked={!editable}
            onCheckedChange={(readerMode) => setEditable(!readerMode)}
          >
            <IconBook size={18} />
            {t("editor.menu.readerMode")}
          </DropdownMenuSwitchItem>
          <DropdownMenuSwitchItem checked={pinned} onCheckedChange={setPinned}>
            <IconPin size={18} />
            Always on top
          </DropdownMenuSwitchItem>
          <DropdownMenuSwitchItem
            checked={focusActive}
            onCheckedChange={toggleFocus}
          >
            <IconFocusWave size={18} />
            Focus mode
          </DropdownMenuSwitchItem>
          {note && (
            <DropdownMenuItem
              onSelect={() =>
                dispatch(
                  note.isFavorite
                    ? unfavorite(note.id)
                    : reorderFavorite(note.id),
                )
              }
            >
              <IconStar
                size={18}
                className={cn(note.isFavorite && "text-star fill-star")}
              />
              {note.isFavorite
                ? t("sidebar.notes.contextmenu.removeFavorite")
                : t("sidebar.notes.contextmenu.addFavorite")}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
        </>
      )}
      <DropdownMenuSwitchItem
        checked={spellcheck}
        onCheckedChange={setSpellcheck}
      >
        {t("editor.menu.checkSpelling")}
      </DropdownMenuSwitchItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={actions.move}>
        <Forward className="opacity-75" size={18}></Forward>
        {t("sidebar.notes.contextmenu.moveTo")}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <Download size={18} />
          {t("editor.menu.export")}
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="bg-view-2 top-highlight">
          {/* custom: each kind says in one line what it keeps */}
          <DropdownMenuItem onSelect={actions.exportMarkdown}>
            <IconMarkdown size={18} />
            <ExportChoice
              name="Markdown (.md)"
              keeps="Plain text that works anywhere. Colours and alignment are not kept."
            />
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={actions.exportJSON}>
            <FileText size={18} />
            <ExportChoice
              name="Flowy Writer format (.json)"
              keeps="Keeps everything. Only Flowy Writer can read it."
            />
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={actions.exportHTML}>
            <FileCode size={18} />
            <ExportChoice
              name="HTML page"
              keeps="A web page that keeps the look."
            />
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={actions.exportPDF}>
            <FileText size={18} />
            <ExportChoice name="PDF" keeps="A document to print or send." />
          </DropdownMenuItem>
          <PageSizeChooser className="bg-view-1 top-highlight mt-1" />
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuItem disabled={!editable} onSelect={actions.importNotes}>
        <Upload size={18} />
        {t("editor.menu.import")}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        disabled={!editable || !canUndo}
        onSelect={(e) => {
          actions.undo();
          e.preventDefault();
        }}
      >
        <Undo size={20} />
        {t("editor.menu.undo")}
      </DropdownMenuItem>
      <DropdownMenuItem
        disabled={!editable || !canRedo}
        onSelect={(e) => {
          actions.redo();
          e.preventDefault();
        }}
      >
        <Redo size={20} />
        {t("editor.menu.redo")}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={actions.toggleTrash}>
        {isTrashed ? <Undo2 size={20} /> : <Trash size={20} />}
        {isTrashed
          ? t("sidebar.trash.restore")
          : t("sidebar.notes.contextmenu.trash")}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={openShortcuts}>
        <IconKeyboard size={18} />
        Keyboard shortcuts
        <span className="ml-auto text-xs text-muted-foreground">F1</span>
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <div className="text-muted-foreground text-sm px-3 py-1">
        {t("editor.menu.wordCount", { count: wordCount })}
      </div>
    </DropdownMenuContent>
  );
}

export default function EditorMenu({
  noteId,
  mode,
}: {
  noteId: string;
  mode?: BarMode;
}) {
  const [open, setOpen] = useState(false);
  const { t } = useTranslation();

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <Tooltip>
        <DropdownMenuTrigger asChild>
          <TooltipTrigger asChild>
            <HeaderbarButton className={cn(open && "active-default")}>
              <IconMenu2 size={20} />
            </HeaderbarButton>
          </TooltipTrigger>
        </DropdownMenuTrigger>
        <TooltipContent>{t("editor.menu.tooltip")}</TooltipContent>
      </Tooltip>
      <EditorMenuContent noteId={noteId} mode={mode} />
    </DropdownMenu>
  );
}
