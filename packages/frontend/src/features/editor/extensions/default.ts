import {
  Extension,
  type MarkdownParseHelpers,
  type MarkdownToken,
} from "@tiptap/core";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Highlight from "@tiptap/extension-highlight";
import HorizontalRule from "@tiptap/extension-horizontal-rule";
import { Link } from "@tiptap/extension-link";
import { TaskItem } from "@tiptap/extension-task-item";
import { TaskList } from "@tiptap/extension-task-list";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyleKit } from "@tiptap/extension-text-style";
import { Underline } from "@tiptap/extension-underline";
import { CharacterCount } from "@tiptap/extensions";
import { Markdown } from "@tiptap/markdown";
import { ReactMarkViewRenderer } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import AutoJoiner from "tiptap-extension-auto-joiner";
import { cn } from "@/lib/utils";
import { LinkView } from "../components/link-view";
import { FileLinkExtension } from "../file-link/file-link-extension";
import lowlight from "../lowlight";
import { Block } from "../types";
import { KeymapFixer } from "./keymap-patcher";
import { LinkToPage } from "./link-to-page";
import { ListMarkerColor } from "./list-marker-color";
import { MarkdownPaste } from "./markdown-paste";
import { NotionShortcuts } from "./notion-shortcuts";
import TableExtensions from "./table/table-extension";
import { ToggleExtensions } from "./toggle";

export const DefaultMarkdownOptions = {
  indentation: { style: "space" as const, size: 2 },
};

const markdown = Markdown.configure(DefaultMarkdownOptions);

// custom: a backslash before a sign (as in C:\folder\.hidden) was dropped
// together with the sign; both are kept as they are written
const markdownEscape = Extension.create({
  name: "markdownEscape",
  markdownTokenName: "escape",
  parseMarkdown: (token) => ({ type: "text", text: token.raw ?? "" }),
});

// custom: the numbered list's own Markdown reader cut the first letters off a
// continued line; it is switched off and the standard reader does the job
const StarterKitStandardLists = StarterKit.extend({
  addExtensions() {
    return (this.parent?.() ?? []).map((extension) =>
      extension.name === "orderedList"
        ? extension.extend({
            // read like a bulleted list, so bold and `code` inside it work
            parseMarkdown: (
              token: MarkdownToken,
              helpers: MarkdownParseHelpers,
            ) => {
              if (token.type !== "list" || !token.ordered) return [];
              const start = Number(token.start) || 1;
              return {
                type: "orderedList",
                attrs: start === 1 ? undefined : { start },
                content: helpers.parseChildren(token.items ?? []),
              };
            },
            markdownTokenizer: {
              name: "orderedList",
              level: "block",
              start: () => -1,
              tokenize: () => undefined,
            },
          })
        : extension,
    );
  },
});

export const starterKit = StarterKitStandardLists.configure({
  bulletList: {
    HTMLAttributes: {
      class: cn("list-disc list-outside leading-3 -mt-2"),
    },
  },
  orderedList: {
    HTMLAttributes: {
      class: cn("list-decimal list-outside leading-3 -mt-2"),
    },
  },
  listItem: {
    HTMLAttributes: {
      class: cn("leading-normal -mb-2"),
    },
  },
  blockquote: {
    HTMLAttributes: {
      class: cn(
        "border-l-4 border-secondary/50 not-italic [&>p]:before:content-none [&>p]:after:content-none [&>p]:text-(--dw-editor-foreground) opacity-80",
      ),
    },
  },
  code: {
    HTMLAttributes: {
      class: cn(
        "rounded-md bg-secondary/50 text-muted-foreground px-1.5 py-1 darkwrite-mono font-medium before:content-none after:content-none",
      ),
      spellcheck: "false",
    },
  },
  horizontalRule: false,
  codeBlock: false,
  dropcursor: {
    color: "#DBEAFE55",
    width: 3,
    class: "rounded-md",
  },
  gapcursor: false,
  link: false,
  underline: false,
});

export const taskList = TaskList.configure({
  HTMLAttributes: {
    class: cn("not-prose pl-2 "),
  },
});

export const taskItem = TaskItem.configure({
  HTMLAttributes: {
    class: cn("flex gap-2 items-start my-4"),
  },
  nested: true,
});

export const horizontalRule = HorizontalRule.configure({
  HTMLAttributes: {
    class: cn("mt-4 mb-6 border-t border-muted-foreground"),
  },
});

const link = Link.extend({
  inclusive: false,
  addMarkView() {
    return ReactMarkViewRenderer(LinkView);
  },
}).configure({
  HTMLAttributes: {
    class: cn(
      "text-muted-foreground underline underline-offset-[3px] hover:text-primary transition-colors cursor-pointer",
    ),
  },
  protocols: ["http", "https", "mailto", "tel", "darkwrite"],
});

const underline = Underline.configure();

export const codeBlock = (indentSize: number) =>
  CodeBlockLowlight.extend({
    addKeyboardShortcuts() {
      return {
        Tab: () => {
          if (this.editor.isActive(Block.CodeBlock)) {
            return this.editor.commands.insertContent(
              new Array<string>(indentSize).fill(" ").join(""),
            );
          } else return false;
        },
        ArrowDown: () => {
          if (
            this.editor.state.selection.$head.parentOffset ===
            this.editor.state.selection.$head.parent.content.size
          ) {
            return this.editor.commands.exitCode();
          } else return false;
        },
        "Mod-ArrowDown": () => this.editor.commands.exitCode(),
      };
    },
  }).configure({
    HTMLAttributes: {
      class: cn(
        "rounded-xl bg-secondary/50 border-none p-4 darkwrite-mono font-medium",
      ),
    },
    exitOnTripleEnter: true,
    lowlight,
  });

const textStyle = TextStyleKit.configure({ color: { types: ["textStyle"] } });
const hightlight = Highlight.configure({ multicolor: true });
// custom: text alignment (left, centre, right, justify) for text lines and headings
const textAlign = TextAlign.configure({ types: ["heading", "paragraph"] });
const characterCount = CharacterCount.configure({});
const fileLink = FileLinkExtension.configure();

export const DefaultEditorExtensions = [
  starterKit,
  taskItem,
  taskList,
  AutoJoiner,
  horizontalRule,
  link,
  LinkToPage,
  underline,
  KeymapFixer,
  textStyle,
  hightlight,
  characterCount,
  fileLink,
  ...TableExtensions,
  markdown,
  markdownEscape,
  MarkdownPaste,
  ...ToggleExtensions,
  NotionShortcuts,
  ListMarkerColor,
  textAlign,
];
