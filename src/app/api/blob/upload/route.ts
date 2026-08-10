import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(request: Request): Promise<NextResponse> {
  const store = await cookies();
  const password = process.env.ADMIN_PASSWORD;
  if (!password || store.get("gvs_admin")?.value !== password) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }

  const body = (await request.json()) as HandleUploadBody;
  const result = await handleUpload({
    body,
    request,
    onBeforeGenerateToken: async () => ({
      allowedContentTypes: ["image/jpeg", "image/png", "image/webp"],
      maximumSizeInBytes: 5 * 1024 * 1024,
      // Uploaded pathnames are "<prefix>/<original filename>" (see ImageSlot),
      // not scoped by country/post code — without a random suffix, replacing
      // an image with a file that shares its previous filename (the most
      // likely case, e.g. re-uploading an edited landmarks/fr.jpg) collides
      // with the existing blob and the upload fails outright.
      addRandomSuffix: true,
    }),
    onUploadCompleted: async () => {},
  });
  return NextResponse.json(result);
}
