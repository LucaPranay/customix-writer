// custom: writes a note as a .md file. Asks first only when something would be
// lost, keeps pictures inside the file, and for a copy of a .md file suggests
// the folder and line endings of the original.
import type { Note, NoteContent } from "@darkwrite/common";
import { DarkwriteAPIClient } from "@/api/api-client";
import { describeLoss, lostInMarkdown } from "../export/lossy";
import { generateMarkdown, hydrateImages } from "../export/serializers";
import { confirmMarkdownLoss } from "./export-warning";

/** The path of the new file, or undefined when it was cancelled. */
export async function exportNoteAsMarkdown(
  note: Note,
  content: NoteContent,
): Promise<string | undefined> {
  const loss = lostInMarkdown(content.contents, {
    cover: Boolean(content.customizations?.coverImageSource),
    icon: Boolean(note.icon),
  });
  const message = describeLoss(loss);
  if (message && !(await confirmMarkdownLoss(message))) return undefined;

  // pictures added in the program travel inside the file
  const withPictures =
    (await hydrateImages(content.contents)) ?? content.contents;
  let markdown = `${generateMarkdown(note, withPictures).trimEnd()}\n`;

  const source = await DarkwriteAPIClient.externalFile.getSource(note.id);
  const from = source.isOk() ? source.value : null;
  if (from?.crlf) markdown = markdown.replace(/\n/g, "\r\n");

  const saved = from
    ? await DarkwriteAPIClient.externalFile.saveAs(markdown, from.path)
    : await DarkwriteAPIClient.note.export(markdown, "md", note.title);
  if (saved.isErr()) throw new Error(saved.error.message);
  return saved.value;
}
