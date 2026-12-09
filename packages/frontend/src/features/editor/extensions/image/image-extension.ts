import { mergeAttributes } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { cn } from "@/lib/utils";
import { Block } from "../../types";
import ImageAttributes from "./image-attributes";
import type { ImageExtensionConfig } from "./image-config";
import ImagePlugin from "./image-plugin";
import { DarkwriteImageView } from "./image-view";

export const ImageExtension = (config: ImageExtensionConfig) =>
  Image.extend({
    name: Block.Image,
    // custom: ![name](address) of a Markdown file becomes this picture node;
    // without this the picture was turned into plain text and lost
    markdownTokenName: "image",
    parseMarkdown: (token, helpers) =>
      helpers.createNode(Block.Image, {
        src: token.href,
        alt: token.text,
        title: token.title,
      }),
    renderMarkdown: (node) => {
      const { src, alt, title } = node.attrs ?? {};
      const name = title ? ` "${title}"` : "";
      return `![${alt ?? ""}](${src ?? ""}${name})`;
    },
    addAttributes() {
      return { ...this.parent?.(), ...ImageAttributes };
    },
    parseHTML() {
      return [
        {
          tag: 'div[date-type="darkwrite-image"]',
        },
      ];
    },
    renderHTML({ HTMLAttributes }: { HTMLAttributes: Record<string, string> }) {
      if (HTMLAttributes["data-export"]) {
        return ["img", mergeAttributes(HTMLAttributes)];
      }
      return [
        "div",
        mergeAttributes(HTMLAttributes, { "data-type": "darkwrite-image" }),
      ];
    },
    addProseMirrorPlugins() {
      return [ImagePlugin(config)];
    },
    addNodeView() {
      //@ts-expect-error Props are loosely compatible
      return ReactNodeViewRenderer(DarkwriteImageView);
    },
  }).configure({
    HTMLAttributes: {
      class: cn("rounded-lg border border-border"),
    },
    allowBase64: true,
  });
