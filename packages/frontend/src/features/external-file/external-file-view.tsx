// custom: a .md file shown read only. Nothing here is saved: no note is made and
// the file is not touched.
import { type ExternalFile, getEmbedUrl } from "@darkwrite/common";
import { Tiptap, useEditor } from "@tiptap/react";
import { useMemo } from "react";
import { Navigate } from "react-router-dom";
import ConstrainedWidth from "@/features/editor/constrained-width";
import {
  DarkwriteEditorContext,
  type IDarkwriteEditorContext,
} from "@/features/editor/context";
import { usePageSpacingVariables } from "@/features/editor/editor-view";
import {
  CodeBlockExtension,
  DefaultEditorExtensions,
  ImageExtension,
} from "@/features/editor/extensions";
import { TextDirection } from "@/features/editor/types";
import { markdownToDocument } from "@/features/export/serializers";
import { ShowFileLink } from "./file-notice";
import { useExternalFile } from "./store";
import "@/features/editor/css/editor.css";
import "@/features/editor/css/lists.css";
import "@/features/editor/css/text.css";
import "@/features/editor/css/table.css";
import "@/features/editor/css/toggle.css";

const noUpload = () => Promise.reject(new Error("The file is read only."));

const readOnlyContext: IDarkwriteEditorContext = {
  noteId: "",
  onContentChange: () => {},
  commandItems: [],
  codeBlockIndentSize: 4,
  embedSourceResolver: async (id) => getEmbedUrl(id),
  imageUploadConfig: { saveArrayBuffer: noUpload, uploadFile: noUpload },
};

function ReadOnlyDocument({ file }: { file: ExternalFile }) {
  const content = useMemo(() => markdownToDocument(file.content), [file]);
  const outerMargin = usePageSpacingVariables("");
  const editor = useEditor({
    extensions: [
      ...DefaultEditorExtensions,
      CodeBlockExtension(() => 4),
      ImageExtension(readOnlyContext.imageUploadConfig),
    ],
    editable: false,
    content,
    textDirection: TextDirection.Auto,
    editorProps: {
      attributes: {
        class: `prose prose-lg dark:prose-invert prose-headings:font-title font-default focus:outline-hidden text-(--dw-editor-foreground) max-w-(--editor-max-width)`,
      },
    },
  });

  return (
    <DarkwriteEditorContext.Provider value={readOnlyContext}>
      <div
        data-editor-boundary="true"
        className="flex items-center flex-col editor-fade-in min-h-full relative"
        style={{ paddingInline: `${outerMargin}px` }}
      >
        <ConstrainedWidth usePageMargin className="flex flex-col gap-2 py-12">
          <div style={{ paddingInline: "var(--dw-text-inset)" }}>
            <h1 className="text-4xl font-bold font-title break-words">
              {file.name}
            </h1>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm select-none">
              <span className="opacity-70">
                File on your computer · read only · nothing is changed
              </span>
              <ShowFileLink path={file.path} />
            </p>
            <p className="text-xs opacity-50 break-all">{file.path}</p>
          </div>
          <Tiptap editor={editor}>
            <Tiptap.Content />
          </Tiptap>
        </ConstrainedWidth>
      </div>
    </DarkwriteEditorContext.Provider>
  );
}

export default function ExternalFileView() {
  const file = useExternalFile((s) => s.file);
  if (!file) return <Navigate to="/" replace />;
  // a new key for each file, so the editor starts afresh
  return <ReadOnlyDocument key={`${file.path}\n${file.content}`} file={file} />;
}
