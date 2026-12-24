import type { Song } from '../types';

async function fetchItunesArtwork(query: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&country=IL&media=music&limit=1`;
    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as { results?: Array<{ artworkUrl100?: string }> };
    const art = data.results?.[0]?.artworkUrl100;
    return art ? art.replace('100x100bb', '600x600bb') : null;
  } catch {
    return null;
  }
}

/**
 * Enriches newly imported songs with high-resolution 600x600 album art via iTunes,
 * preserving the original URL as fallbackImageUrl.
 */
export async function enrichSongsArtwork(songs: Song[]): Promise<Song[]> {
  return Promise.all(
    songs.map(async (song) => {
      const query = song.artist ? `${song.title} ${song.artist}` : song.title;
      const hdUrl =
        (await fetchItunesArtwork(query)) ||
        (song.artist ? await fetchItunesArtwork(song.artist) : null);
      if (!hdUrl) return song;
      return {
        ...song,
        imageUrl: hdUrl,
        fallbackImageUrl: song.imageUrl,
      };
    }),
  );
}
