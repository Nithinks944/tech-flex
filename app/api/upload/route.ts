import { NextRequest } from "next/server";
import { firebaseStorage } from "@/firebase/admin";
import { createDoc, updateDoc } from "@/lib/firestore";
import { requireSession } from "@/lib/guard";
import { processSourceText } from "@/lib/processing";
import { parseTextFromFile } from "@/utils/parsers";
import { fail, ok } from "@/utils/response";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const formData = await request.formData();
  const notebookId = formData.get("notebookId")?.toString();
  const files = formData.getAll("files") as File[];

  if (!notebookId) return fail("Missing notebookId", 400);
  if (!files.length) return fail("No files uploaded", 400);

  const createdSources = [];
  const bucket = firebaseStorage.bucket();

  for (const file of files) {
    const source = await createDoc("sources", {
      userId: session.userId,
      notebookId,
      name: file.name,
      mimeType: file.type || "application/octet-stream",
      size: file.size,
      status: "processing"
    });

    createdSources.push(source);

    const buffer = Buffer.from(await file.arrayBuffer());
    const storagePath = `users/${session.userId}/notebooks/${notebookId}/sources/${source._id}-${file.name}`;

    await bucket.file(storagePath).save(buffer, {
      contentType: file.type || "application/octet-stream",
      resumable: false
    });

    await updateDoc("sources", source._id, {
      storagePath,
      storageUrl: `gs://${bucket.name}/${storagePath}`
    });

    setImmediate(async () => {
      try {
        const text = await parseTextFromFile(buffer, file.type, file.name);
        await processSourceText({
          sourceId: String(source._id),
          userId: session.userId,
          notebookId,
          sourceName: file.name,
          text
        });
      } catch (processingError) {
        await updateDoc("sources", source._id, {
          status: "failed",
          error: processingError instanceof Error ? processingError.message : "Processing error"
        });
      }
    });
  }

  return ok({
    message: "Upload received and processing in background",
    sources: createdSources
  });
}
