import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";

const PUBLIC = path.join(process.cwd(), "public");

async function uploadDir(dir: string): Promise<Map<string, string>> {
  const files = await readdir(path.join(PUBLIC, dir));
  const urls = new Map<string, string>();
  for (const file of files.filter((f) => f.endsWith(".jpg"))) {
    const body = await readFile(path.join(PUBLIC, dir, file));
    const blob = await put(`${dir}/${file}`, body, {
      access: "public",
      contentType: "image/jpeg",
      addRandomSuffix: false,
    });
    urls.set(path.basename(file, ".jpg"), blob.url);
    console.log(`uploaded ${dir}/${file}`);
  }
  return urls;
}

export async function uploadCountryImages(): Promise<{
  landmarks: Map<string, string>;
  scenery: Map<string, string>;
}> {
  const [landmarks, scenery] = await Promise.all([uploadDir("landmarks"), uploadDir("scenery")]);
  return { landmarks, scenery };
}
