import type { Song } from '../types';

const YT_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extracts an 11-character YouTube video ID from standard watch, youtu.be,
 * shorts, live, embed, or music.youtube.com URLs.
 */
export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id && YT_ID_RE.test(id) ? id : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const v = parsed.searchParams.get('v');
      if (v && YT_ID_RE.test(v)) return v;

      const segments = parsed.pathname.split('/').filter(Boolean);
      if (
        segments.length >= 2 &&
        (segments[0] === 'shorts' || segments[0] === 'embed' || segments[0] === 'live')
      ) {
        const id = segments[1];
        return id && YT_ID_RE.test(id) ? id : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function getYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
}

function cleanNoiseTokens(text: string): string {
  return text
    .replace(/[\[(]\s*(?:קריוקי|karaoke|official\s*(?:music\s*)?video|lyrics?|audio|hd|4k)\s*[\])]/gi, '')
    .replace(/\|\s*(?:קריוקי|karaoke).*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitYouTubeTitle(rawTitle: string, channelName?: string): { title: string; artist: string } {
  const cleaned = cleanNoiseTokens(rawTitle);
  const parts = cleaned
    .split(/\s+[-–—]\s+/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Drop generic leading/trailing "קריוקי" / "Karaoke" segments when splitting
  const filtered = parts.filter((p) => !/^(?:קריוקי|karaoke)$/i.test(p));

  if (filtered.length >= 2) {
    return {
      artist: filtered[0],
      title: filtered.slice(1).join(' - '),
    };
  }

  const fallbackArtist = channelName
    ? channelName.replace(/\s*-\s*Topic$/i, '').trim()
    : 'YouTube';

  return {
    title: filtered[0] || rawTitle.trim(),
    artist: fallbackArtist,
  };
}

/**
 * Fetches title, artist, and thumbnail for a YouTube URL via CORS-enabled noembed,
 * falling back cleanly to deterministic YouTube thumbnail if metadata request fails.
 */
export async function fetchYouTubeSongMetadata(rawUrl: string): Promise<Song | null> {
  const videoId = extractYouTubeVideoId(rawUrl);
  if (!videoId) return null;

  const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const defaultThumb = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://noembed.com/embed?url=${encodeURIComponent(canonicalUrl)}`,
      { signal: controller.signal },
    );
    window.clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as {
        title?: string;
        author_name?: string;
        thumbnail_url?: string;
        error?: string;
      };
      if (!data.error && data.title) {
        const { title, artist } = splitYouTubeTitle(data.title, data.author_name);
        return {
          id: `yt_${videoId}`,
          title,
          artist,
          videoUrl: canonicalUrl,
          imageUrl: data.thumbnail_url || defaultThumb,
          fallbackImageUrl: defaultThumb,
        };
      }
    }
  } catch {
    // Fall back to basic YouTube item below
  }

  return {
    id: `yt_${videoId}`,
    title: `YouTube (${videoId})`,
    artist: 'YouTube',
    videoUrl: canonicalUrl,
    imageUrl: defaultThumb,
  };
}
