import { put } from "@vercel/blob";
import { pinMatches } from "@/lib/auth";
import { itemById } from "@/lib/contest";
import { getProgress, setProgress } from "@/lib/store";

const MAX_BYTES = 4 * 1024 * 1024;
const MAX_SCREENSHOTS = 8;

// multipart/form-data: id, pin, file (an image; the page shrinks it to JPEG first).
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const id = form?.get("id");
  const item = typeof id === "string" ? itemById(id) : undefined;
  if (!form || !item) {
    return Response.json({ error: "Unknown item." }, { status: 404 });
  }
  if (!pinMatches(item.player, form.get("pin"))) {
    return Response.json({ error: "Wrong PIN." }, { status: 403 });
  }
  const file = form.get("file");
  if (!(file instanceof File) || !file.type.startsWith("image/")) {
    return Response.json({ error: "Upload an image." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "The image is over 4 MB." }, { status: 400 });
  }

  const current = await getProgress(item.id);
  if (current.screenshots.length >= MAX_SCREENSHOTS) {
    return Response.json({ error: `At most ${MAX_SCREENSHOTS} screenshots per item.` }, { status: 400 });
  }

  let src: string;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`screenshots/${item.id}/${Date.now()}.jpg`, file, {
      access: "public",
      contentType: file.type,
    });
    src = blob.url;
  } else {
    // Local development without Vercel Blob: keep the image inline.
    const bytes = Buffer.from(await file.arrayBuffer());
    src = `data:${file.type};base64,${bytes.toString("base64")}`;
  }

  const next = { ...current, screenshots: [...current.screenshots, src], updatedAt: new Date().toISOString() };
  await setProgress(item.id, next);
  return Response.json({ progress: next });
}
