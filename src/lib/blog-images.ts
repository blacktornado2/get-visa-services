/**
 * Hero/content image fields on a blog post hold either a real, uploaded
 * image URL or a legacy picsum.photos seed string (e.g. "schengen-travel").
 * Every render site needs to tell them apart rather than always building a
 * picsum URL, or a pasted real URL renders as a broken nested picsum path.
 */
export function blogImageUrl(seedOrUrl: string, width: number, height: number): string {
  return seedOrUrl.startsWith("http") ? seedOrUrl : `https://picsum.photos/seed/${seedOrUrl}/${width}/${height}`;
}
