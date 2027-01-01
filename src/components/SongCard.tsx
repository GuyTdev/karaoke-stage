import { useState } from 'react';
import { Check, Heart, Music2, Play, Plus, Trash2 } from 'lucide-react';
import type { Language, Song } from '../types';
import { getCopy } from '../i18n';

interface SongCardProps {
  song: Song;
  lang: Language;
  rank?: number;
  isLoved: boolean;
  isQueued: boolean;
  isQueueFull: boolean;
  onPlay: (song: Song) => void;
  onToggleLove: (songId: string) => void;
  onAddToQueue: (song: Song) => void;
  onRemove?: (song: Song) => void;
}

export function SongCard({
  song,
  lang,
  rank,
  isLoved,
  isQueued,
  isQueueFull,
  onPlay,
  onToggleLove,
  onAddToQueue,
  onRemove,
}: SongCardProps) {
  const [imgStage, setImgStage] = useState<'primary' | 'fallback' | 'empty'>('primary');
  const t = getCopy(lang);
  const disableQueueBtn = !isQueued && isQueueFull;
  const activeImageUrl =
    imgStage === 'primary'
      ? song.imageUrl
      : imgStage === 'fallback'
        ? song.fallbackImageUrl
        : undefined;

  const handleImageError = () => {
    if (imgStage === 'primary' && song.fallbackImageUrl && song.fallbackImageUrl !== song.imageUrl) {
      setImgStage('fallback');
    } else {
      setImgStage('empty');
    }
  };

  return (
    <article className="song-card">
      <div className="card-thumb-wrap">
        {activeImageUrl ? (
          <img
            src={activeImageUrl}
            alt={`${song.title} - ${song.artist}`}
            className="card-thumb"
            loading="lazy"
            onError={handleImageError}
          />
        ) : (
          <div className="card-thumb-fallback" aria-hidden="true">
            <Music2 size={36} />
          </div>
        )}
        <div className="card-thumb-scrim" />

        {typeof rank === 'number' && <span className="rank-pill">#{rank}</span>}

        <button
          type="button"
          className={`love-chip ${isLoved ? 'is-loved' : ''}`}
          aria-label={isLoved ? t.loved : t.love}
          aria-pressed={isLoved}
          title={isLoved ? t.loved : t.love}
          onClick={() => onToggleLove(song.id)}
        >
          <Heart size={16} fill={isLoved ? 'currentColor' : 'none'} />
        </button>

        <button
          type="button"
          className="thumb-play-overlay"
          aria-label={`${t.play}: ${song.title}`}
          onClick={() => onPlay(song)}
        >
          <Play size={18} fill="currentColor" />
        </button>
      </div>

      <div className="card-body">
        <div className="card-text">
          <h3 className="song-title" title={song.title}>
            {song.title}
          </h3>
          <p className="song-artist" title={song.artist}>
            {song.artist}
          </p>
        </div>

        <div className="card-actions">
          <button type="button" className="btn-play" onClick={() => onPlay(song)}>
            <Play size={15} fill="currentColor" />
            <span>{t.play}</span>
          </button>

          <button
            type="button"
            className={`btn-queue ${isQueued ? 'is-queued' : ''}`}
            disabled={disableQueueBtn}
            title={disableQueueBtn ? t.queueFull : t.addToQueue}
            onClick={() => onAddToQueue(song)}
          >
            {isQueued ? <Check size={15} /> : <Plus size={15} />}
            <span>{isQueued ? t.inQueue : t.addToQueue}</span>
          </button>

          {onRemove && (
            <button
              type="button"
              className="icon-mini-btn danger card-remove-btn"
              aria-label={`${t.removeSong}: ${song.title}`}
              title={t.removeSong}
              onClick={() => onRemove(song)}
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
