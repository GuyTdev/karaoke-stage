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

function createLinkedController(timeoutMs: number, externalSignal?: AbortSignal) {
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      window.clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    },
  };
}

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/["'״׳\-–—.,!?()[\]&]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildFallbackSubQueries(tokens: string[]): string[] {
  const candidates: string[] = [];
  const add = (q: string) => {
    const cleaned = q.trim();
    if (cleaned && !candidates.includes(cleaned)) {
      candidates.push(cleaned);
    }
  };

  if (tokens.length === 2) {
    add(tokens[0]);
    add(tokens[1]);
  } else if (tokens.length === 3) {
    add(tokens[0]);
    add(tokens.slice(1).join(' '));
    add(tokens.slice(0, 2).join(' '));
    add(tokens[2]);
  } else if (tokens.length >= 4) {
    add(tokens.slice(-2).join(' '));
    add(tokens.slice(0, 2).join(' '));
    const longest = [...tokens]
      .filter((tok) => tok.length >= 3)
      .sort((a, b) => b.length - a.length);
    for (const tok of longest.slice(0, 2)) {
      add(tok);
    }
  }

  return candidates.slice(0, 4);
}

function parseResultsFromMarkdown(markdown: string): KaraokeSearchResult[] {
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
}

async function fetchKaraokeQuery(
  query: string,
  externalSignal?: AbortSignal,
): Promise<KaraokeSearchResult[]> {
  const targetUrl = `https://www.karaoke.co.il/searchresults.php?Sstr=${encodeURIComponent(query)}`;
  const proxyUrl = `https://r.jina.ai/${targetUrl}`;
  const { signal, didTimeout, cleanup } = createLinkedController(15000, externalSignal);

  try {
    const res = await fetch(proxyUrl, { signal });
    if (!res.ok) {
      throw new Error(`Search failed with HTTP ${res.status}`);
    }
    const markdown = await res.text();
    return parseResultsFromMarkdown(markdown);
  } catch (err) {
    if (didTimeout()) {
      const timeoutErr = new Error('Search timed out');
      timeoutErr.name = 'TimeoutError';
      throw timeoutErr;
    }
    throw err;
  } finally {
    cleanup();
  }
}

/**
 * Searches the karaoke catalog by song title and/or artist name via CORS-enabled
 * reader proxy. Because the remote search matches literal phrases within title OR
 * artist separately, multi-word queries that return 0 results automatically fall
 * back to parallel sub-queries and rank results by matching words across both
 * title and artist (e.g. "ירח שלמה ארצי" or "דודו אהרון טרמינל 3").
 */
export async function searchKaraokeCoIl(
  query: string,
  externalSignal?: AbortSignal,
): Promise<KaraokeSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const exactResults = await fetchKaraokeQuery(trimmed, externalSignal);
  if (exactResults.length > 0) return exactResults;

  const tokens = normalizeForMatch(trimmed).split(' ').filter(Boolean);
  if (tokens.length < 2) return [];

  const subQueries = buildFallbackSubQueries(tokens);
  const settled = await Promise.allSettled(
    subQueries.map((sub) => fetchKaraokeQuery(sub, externalSignal)),
  );

  // If the user explicitly cancelled, propagate AbortError
  if (externalSignal?.aborted) {
    const abortErr = new Error('Search aborted');
    abortErr.name = 'AbortError';
    throw abortErr;
  }

  const mergedById = new Map<string, KaraokeSearchResult>();
  let anySucceeded = false;
  let firstError: unknown = null;

  for (const outcome of settled) {
    if (outcome.status === 'fulfilled') {
      anySucceeded = true;
      for (const song of outcome.value) {
        if (!mergedById.has(song.id)) {
          mergedById.set(song.id, song);
        }
      }
    } else if (!firstError) {
      firstError = outcome.reason;
    }
  }

  if (!anySucceeded && firstError) {
    throw firstError;
  }

  const scored = Array.from(mergedById.values()).map((song, idx) => {
    const haystack = normalizeForMatch(`${song.title} ${song.artist}`);
    const matchCount = tokens.filter((tok) => haystack.includes(tok)).length;
    return { song, matchCount, idx };
  });

  const fullMatches = scored.filter((item) => item.matchCount === tokens.length);
  if (fullMatches.length > 0) {
    return fullMatches.map((item) => item.song);
  }

  return scored
    .filter((item) => item.matchCount >= 2)
    .sort((a, b) => b.matchCount - a.matchCount || a.idx - b.idx)
    .map((item) => item.song);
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
