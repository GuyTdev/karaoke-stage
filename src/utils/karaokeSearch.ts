import type { Song } from '../types';

const RESULT_IMG_RE =
  /!\[Image\s+\d+:\s*פלייבק וקליפ קריוקי של\s+(.+?)\]\((https:\/\/www\.karaoke\.co\.il\/prdPics\/([0-9A-Za-z]+)_[^\s)]+)\)/g;

function splitTitleArtist(raw: string): { title: string; artist: string } {
  const cleaned = raw.trim();
  const idx = cleaned.lastIndexOf(' - ');
  if (idx === -1) {
    return { title: cleaned, artist: '' };
  }
  return {
    title: cleaned.slice(0, idx).trim(),
    artist: cleaned.slice(idx + 3).trim(),
  };
}

/**
 * Searches karaoke.co.il by song title and/or artist name via CORS-enabled reader proxy
 * and extracts song ID, title, artist, video URL, and thumbnail URL.
 */
export async function searchKaraokeCoIl(query: string): Promise<Song[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const targetUrl = `https://www.karaoke.co.il/searchresults.php?Sstr=${encodeURIComponent(trimmed)}`;
  const proxyUrl = `https://r.jina.ai/${targetUrl}`;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(proxyUrl, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Search failed with HTTP ${res.status}`);
    }
    const markdown = await res.text();
    const songs: Song[] = [];
    const seenIds = new Set<string>();

    for (const match of markdown.matchAll(RESULT_IMG_RE)) {
      const [, titleArtistRaw, imageUrl, id] = match;
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);

      const { title, artist } = splitTitleArtist(titleArtistRaw);
      songs.push({
        id,
        title,
        artist,
        videoUrl: `https://app.karaokevideo.co.il/download/?id=${id}`,
        imageUrl,
        fallbackImageUrl: imageUrl,
      });
    }

    return songs;
  } finally {
    window.clearTimeout(timer);
  }
}
