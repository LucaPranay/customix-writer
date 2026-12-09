import { getEmbedUrl } from "@darkwrite/common";
import { use, useEffect } from "react";
import { useLocalStore } from "@/context/local-state";
import { useNoteFromURL } from "@/features/note/hooks/use-note-from-url";
import { navigateToNote } from "../navigation/navigator";
import { useEditorSettings } from "../settings/hooks/use-settings";
import { useAppSelector } from "../store/hooks";
import DarkwriteEditor from ".";
import { EditorErrorBoundary } from "./components/editor-error-boundary";
import ConstrainedWidth, { usePageMargins } from "./constrained-width";
import { useSlashCommand } from "./extensions";
import EditorHeader from "./header";
import { useDocumentById } from "./hooks/use-document";
import { useEditorOptions, useEditorView } from "./hooks/use-editor-options";
import { EditorContext } from "./store/editor-context";
import {
  selectEditorContent,
  selectEditorCustomizations,
} from "./store/editor-selectors";

export function EditorViewRouteHandler() {
  const noteId = useNoteFromURL();
  const { document } = useDocumentById(noteId ?? "");
  if (!noteId) return null;
  return (
    document && <EditorView key={`editor-root-${noteId}`} noteId={noteId} />
  );
}

export function EditorViewport({
  unconstrainedWidth,
  onNavigate,
}: {
  unconstrainedWidth?: boolean;
  onNavigate?: (id: string) => void;
}) {
  const { noteId } = use(EditorContext);

  const options = useEditorOptions();
  const customizations = useAppSelector((s) =>
    selectEditorCustomizations(s, noteId),
  );
  const content = useAppSelector((s) => selectEditorContent(s, noteId));
  const settings = useEditorSettings();
  const { items } = useSlashCommand(options.imageConfig);
  if (!content || !customizations) return null;
  return (
    <EditorErrorBoundary>
      <ConstrainedWidth
        fill={customizations?.widePage}
        noConstrain={unconstrainedWidth}
        usePageMargin
      >
        <DarkwriteEditor
          content={content}
          noteId={noteId}
          commandItems={items}
          onContentChange={options.handleContentChange}
          onUpdate={options.onUpdate}
          onCreate={options.onCreate}
          imageUploadConfig={options.imageConfig}
          showTextDirectionControls={settings.showTextDirectionControls}
          openFilesOnDoubleClick={settings.openFilesOnDoubleClick}
          codeBlockIndentSize={settings.codeIndentSize}
          embedSourceResolver={async (id) => getEmbedUrl(id)}
          key={noteId}
          onNavigateToNote={onNavigate ?? navigateToNote}
        />
      </ConstrainedWidth>
    </EditorErrorBoundary>
  );
}

/** custom: publishes the page margin and paragraph spacing settings as CSS variables */
export function usePageSpacingVariables(noteId: string) {
  const { paragraphSpacing, lineSpacing, characterSpacing } =
    useEditorSettings();
  const fillWidth = useAppSelector(
    (s) => selectEditorCustomizations(s, noteId)?.widePage ?? false,
  );
  const { outer, inner } = usePageMargins(fillWidth);
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty("--dw-text-inset", `${inner}px`);
    root.setProperty(
      "--dw-paragraph-spacing",
      `${Math.max(0, paragraphSpacing ?? 4)}px`,
    );
    root.setProperty(
      "--dw-line-height",
      `${Math.max(100, lineSpacing ?? 178) / 100}`,
    );
    root.setProperty(
      "--dw-letter-spacing",
      `${(characterSpacing ?? 0) / 100}em`,
    );
  }, [inner, paragraphSpacing, lineSpacing, characterSpacing]);
  return outer;
}

export function EditorView({ noteId }: { noteId: string }) {
  const spellcheck = useLocalStore((s) => s.useSpellcheck);
  const { style } = useEditorView(noteId, true);
  const outerMargin = usePageSpacingVariables(noteId);

  return (
    <div
      data-editor-boundary="true"
      className="flex items-center flex-col editor-fade-in min-h-full relative gap-2"
      style={{ ...style, paddingInline: `${outerMargin}px` }}
      spellCheck={spellcheck}
    >
      <EditorHeader />
      <EditorViewport />
    </div>
  );
}
