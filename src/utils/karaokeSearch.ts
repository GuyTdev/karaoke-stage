import type { Song } from '../types';

export interface KaraokeSearchResult extends Song {
  pageUrl?: string;
}

const RESULT_ENTRY_RE =
  /!\[Image\s+\d+:\s*פלייבק וקליפ קריוקי של\s+(.+?)\]\((https:\/\/www\.karaoke\.co\.il\/prdPics\/([0-9A-Za-z]+)_[^\s)]+)\)(?:\[\]\((https:\/\/www\.karaoke\.co\.il\/[^\s")]+))?/g;

const SONG_PAGE_ID_RE =
  /(?:videoplayerframe|downloadframe|iboxinfo)\.php\?id=([0-9A-Za-z]+)/i;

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
 * Searches the karaoke catalog by song title and/or artist name via CORS-enabled
 * reader proxy and extracts song ID, title, artist, video URL, thumbnail URL, and page URL.
 */
export async function searchKaraokeCoIl(query: string): Promise<KaraokeSearchResult[]> {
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
    const songs: KaraokeSearchResult[] = [];
    const seenIds = new Set<string>();

    for (const match of markdown.matchAll(RESULT_ENTRY_RE)) {
      const [, titleArtistRaw, imageUrl, imgId, pageUrl] = match;
      if (!imgId || seenIds.has(imgId)) continue;
      seenIds.add(imgId);

      const { title, artist } = splitTitleArtist(titleArtistRaw);
      songs.push({
        id: imgId,
        title,
        artist,
        videoUrl: `https://app.karaokevideo.co.il/download/?id=${imgId}`,
        imageUrl,
        fallbackImageUrl: imageUrl,
        pageUrl,
      });
    }

    return songs;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Resolves the real playback/download song ID from a song's detail page.
 * Search result thumbnails can carry a category/album image ID (e.g. `2038_cat_pic.jpg`)
 * that differs from the actual video ID (e.g. `12106`).
 */
export async function resolveKaraokeSongId(
  pageUrl?: string,
  fallbackId?: string,
): Promise<string> {
  if (!pageUrl) return fallbackId ?? '';

  const proxyUrl = `https://r.jina.ai/${pageUrl}`;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(proxyUrl, { signal: controller.signal });
    if (!res.ok) return fallbackId ?? '';
    const markdown = await res.text();
    const match = markdown.match(SONG_PAGE_ID_RE);
    return match?.[1] || fallbackId || '';
  } catch {
    return fallbackId ?? '';
  } finally {
    window.clearTimeout(timer);
  }
}
