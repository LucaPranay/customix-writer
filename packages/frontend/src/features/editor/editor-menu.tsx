import { TooltipTrigger } from "@radix-ui/react-tooltip";
import {
  IconBook,
  IconMarkdown,
  IconMenu2,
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
import { useNoteById } from "../note/hooks/use-note-by-id";
import { reorderFavorite, unfavorite } from "../note/store/note.thunk";
import useEditorMenu from "./hooks/use-editor-menu";
import { useEditorActions } from "./store/editor-actions";
import { selectEditorEditable } from "./store/editor-selectors";

function EditorMenuContent({
  noteId,
  compact,
}: {
  noteId: string;
  compact?: boolean;
}) {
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
          <DropdownMenuItem onSelect={actions.exportHTML}>
            <FileCode size={18} />
            {t("editor.menu.htmlExport")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={actions.exportJSON}>
            <FileText size={18} />
            {t("editor.menu.jsonExport")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={actions.exportMarkdown}>
            <IconMarkdown size={18} />
            Markdown
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={actions.exportPDF}>
            <FileText size={18} />
            PDF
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
      <div className="text-muted-foreground text-sm px-3 py-1">
        {t("editor.menu.wordCount", { count: wordCount })}
      </div>
    </DropdownMenuContent>
  );
}

export default function EditorMenu({
  noteId,
  compact,
}: {
  noteId: string;
  compact?: boolean;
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
      <EditorMenuContent noteId={noteId} compact={compact} />
    </DropdownMenu>
  );
}
