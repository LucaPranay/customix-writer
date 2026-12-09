import { MarkdownConverter, type Note } from "@darkwrite/common";
import { generateHTML as tiptapHTML } from "@tiptap/html";
import { MarkdownManager } from "@tiptap/markdown";
import _ from "lodash";
import { DarkwriteAPIClient } from "@/api/api-client";
import {
  CodeBlockExtension,
  DefaultEditorExtensions,
  DefaultMarkdownOptions,
  ImageExtension,
} from "@/features/editor/extensions";
import { Block, type EditorContent } from "@/features/editor/types";
import {
  FRONTMATTER_LANGUAGE,
  frontmatterBlock,
  splitFrontmatter,
  tidyMarkdown,
} from "./frontmatter";

const defaultExtensions = [
  ...DefaultEditorExtensions,
  CodeBlockExtension(() => 4),
  // biome-ignore lint/suspicious/noExplicitAny: This configuration is irrelevant for HTML export
  ImageExtension({} as any),
];

export async function hydrateImages(content: EditorContent) {
  const copy = structuredClone(content);
  const imageNodes: EditorContent[] = [];

  function traverse(nodes: EditorContent) {
    if (!nodes.content || nodes.content.length === 0) return;
    for (const node of nodes.content) {
      if (node.type === Block.Image && node.attrs?.embedId) {
        imageNodes.push(node);
        continue;
      }
      traverse(node);
    }
  }
  traverse(copy);
  if (imageNodes.length === 0) return copy;

  // biome-ignore-start lint/style/noNonNullAssertion: images cannot exist without it
  const embedIds = imageNodes
    .map((n) => n.attrs!.embedId as string)
    .filter((id) => id != null);
  const dataUrlResult = await DarkwriteAPIClient.embed.getEncoded(embedIds);
  if (dataUrlResult.isErr()) return;
  const urls = dataUrlResult.value;
  for (const node of imageNodes) {
    if (!node.attrs) continue;
    node.attrs.src = urls[node.attrs!.embedId];
    node.attrs["data-export"] = "true";
  }
  return copy;
  // biome-ignore-end lint/style/noNonNullAssertion: images cannot exist without it
}

const safeDocument = (content: EditorContent): EditorContent => {
  const copy = _.cloneDeep(content);
  copy.type ??= "doc";
  copy.content ??= [];
  return copy;
};

export const generateHTML = (content: EditorContent) => {
  return tiptapHTML(safeDocument(content), defaultExtensions);
};

// custom: one reader and one writer for the whole session; each new one adds
// its rules once more to the shared Markdown library, which grows slower
const managers = new Map<number, MarkdownManager>();
const markdownManager = (size = DefaultMarkdownOptions.indentation.size) => {
  let manager = managers.get(size);
  if (!manager) {
    manager = new MarkdownManager({
      extensions: defaultExtensions,
      indentation: { style: "space", size },
    });
    managers.set(size, manager);
  }
  return manager;
};

/** custom: reads a Markdown file into editor content */
export const markdownToDocument = (markdown: string): EditorContent => {
  const { frontmatter, body } = splitFrontmatter(markdown);
  const doc = markdownManager().parse(body) as EditorContent;
  if (frontmatter === null) return safeDocument(doc);
  return {
    type: "doc",
    content: [frontmatterBlock(frontmatter), ...(doc.content ?? [])],
  };
};

export const generateMarkdown = (note: Note, content: EditorContent) => {
  const doc = safeDocument(content);
  // the --- block goes back to the top, also if something was typed above it
  const ownBlock = doc.content?.find(
    (node) =>
      node.type === Block.CodeBlock &&
      node.attrs?.language === FRONTMATTER_LANGUAGE,
  );
  const kept = ownBlock
    ? (ownBlock.content?.map((c) => c.text ?? "").join("") ?? "")
    : null;
  if (ownBlock) doc.content = doc.content?.filter((node) => node !== ownBlock);

  // 4 spaces: with 2, a list inside a numbered list is no longer inside it
  const mdBody = tidyMarkdown(markdownManager(4).serialize(doc));

  const mdProperties =
    note.propertyOrder.length > 0
      ? MarkdownConverter.propertiesToFrontmatter(
          note.properties,
          note.propertyOrder,
        )
      : "";

  if (kept === null) return mdProperties + mdBody;

  // properties added in the program go at the end of the kept block
  const added = mdProperties.replace(/^---\n/, "").replace(/---\n$/, "");
  const block = [kept, added.trimEnd()].filter(Boolean).join("\n");
  return `---\n${block}\n---\n\n${mdBody}`;
};
