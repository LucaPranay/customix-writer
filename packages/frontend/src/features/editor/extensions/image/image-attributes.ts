import type { Attributes } from "@tiptap/core";

const ImageAttributes: Attributes = {
  embedId: {
    default: null,
    parseHTML: (element) => {
      return {
        embedId: element.getAttribute("data-embed-id"),
      };
    },
    renderHTML: (attributes) => {
      return {
        "data-embed-id": attributes.embedId,
      };
    },
  },
  pendingId: {
    default: null,
    parseHTML: (element) => {
      return {
        pendingId: element.getAttribute("data-pending-id"),
      };
    },
    renderHTML: (attributes) => {
      return {
        "data-pending-id": attributes.pendingId,
      };
    },
  },
  "data-export": {
    default: null,
    isRequired: false,
  },
  widthPercent: {
    default: 100,
  },
  // custom: where the picture sits in the line: left, center or right
  align: {
    default: "center",
  },
};

export default ImageAttributes;
