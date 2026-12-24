export type Language = 'he' | 'en';

export interface Song {
  id: string;
  title: string;
  artist: string;
  videoUrl: string;
  imageUrl: string;
  fallbackImageUrl?: string;
  /** Default love boost for the initial curated Top 10 before user votes */
  defaultRank?: number;
}

export interface SongStats {
  loved: boolean;
  plays: number;
}
