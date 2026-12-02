// custom: the bullet or number of a list item takes the colour of the text of
// its first line (when that text has a colour), instead of the default colour.
import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

export const ListMarkerColor = Extension.create({
  name: "listMarkerColor",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("listMarkerColor"),
        props: {
          decorations(state) {
            const decorations: Decoration[] = [];
            state.doc.descendants((node, pos) => {
              if (node.type.name !== "listItem") return;
              const first = node.firstChild;
              if (!first) return;
              let color: string | null = null;
              first.descendants((child) => {
                if (color || !child.isText) return false;
                const mark = child.marks.find(
                  (m) => m.type.name === "textStyle" && m.attrs.color,
                );
                color = mark ? String(mark.attrs.color) : null;
                return false;
              });
              if (color) {
                decorations.push(
                  Decoration.node(pos, pos + node.nodeSize, {
                    style: `--marker-color: ${color}`,
                  }),
                );
              }
            });
            return DecorationSet.create(state.doc, decorations);
          },
        },
      }),
    ];
  },
});
