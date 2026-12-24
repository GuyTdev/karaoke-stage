import type { Song } from '../types';

const LINE_RE =
  /^\s*(?:\d+\.\s+)?(.+?)\s+-\s+(https?:\/\/[^\s|]+)\s*\|\s*תמונה:\s*(https?:\/\/[^\s"]+)/;

/**
 * Splits a "Title - Artist" string safely even when either side contains hyphens
 * (for example: "יש בך - מתוך \"My פסטיגל\" - My פסטיגל - 2020" or "המיסטיקנים הסינים -רמיקס - Dj Yaniv O - נורית גלרון").
 */
function splitTitleAndArtist(left: string): { title: string; artist: string } {
  const cleaned = left.replace(/""/g, '"').trim();
  const parts = cleaned
    .split(/\s+-\s+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length <= 1) {
    return { title: cleaned, artist: '' };
  }
  if (parts.length === 2) {
    return { title: parts[0], artist: parts[1] };
  }

  // Handle entries ending with a release year like "My פסטיגל - 2020" or "סינג פסטיגל - 2023"
  const last = parts[parts.length - 1];
  if (/^\d{4}$/.test(last) && parts.length >= 3) {
    const artist = `${parts[parts.length - 2]} - ${last}`;
    const title = parts.slice(0, -2).join(' - ');
    return { title: title || parts[0], artist };
  }

  return {
    title: parts.slice(0, -1).join(' - '),
    artist: last,
  };
}

function extractIdFromUrl(videoUrl: string): string {
  try {
    const parsed = new URL(videoUrl);
    const idParam = parsed.searchParams.get('id');
    if (idParam) return idParam.trim();
  } catch {
    // Fallback below when URL cannot be parsed
  }
  return videoUrl.replace(/[^a-zA-Z0-9_-]/g, '').slice(-16) || String(Date.now());
}

/**
 * Parses lines in the format:
 * [N. ]Song Title - Artist Name - https://... | תמונה: https://...
 * Returns cleaned, deduplicated Song items plus skipped invalid line count.
 */
export function parseSongLines(
  rawText: string,
  existingIds: Set<string> = new Set(),
): { songs: Song[]; skipped: number; duplicates: number } {
  const lines = rawText.split(/\r?\n/);
  const seen = new Set<string>(existingIds);
  const songs: Song[] = [];
  let skipped = 0;
  let duplicates = 0;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const match = trimmed.match(LINE_RE);
    if (!match) {
      skipped += 1;
      continue;
    }

    const [, titleArtistPart, rawVideoUrl, rawImageUrl] = match;
    const videoUrl = rawVideoUrl.replace(/"+$/, '').trim();
    const imageUrl = rawImageUrl.replace(/"+$/, '').trim();
    const id = extractIdFromUrl(videoUrl);

    if (seen.has(id)) {
      duplicates += 1;
      continue;
    }
    seen.add(id);

    const { title, artist } = splitTitleAndArtist(titleArtistPart);
    songs.push({
      id,
      title,
      artist,
      videoUrl,
      imageUrl,
    });
  }

  return { songs, skipped, duplicates };
}
