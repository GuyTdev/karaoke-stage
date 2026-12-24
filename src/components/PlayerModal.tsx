import { useEffect, useState } from 'react';
import { ExternalLink, Heart, MonitorPlay, Play, X } from 'lucide-react';
import type { Language, Song } from '../types';
import { getCopy } from '../i18n';
import { extractYouTubeVideoId, getYouTubeEmbedUrl } from '../utils/youtube';

interface PlayerModalProps {
  song: Song | null;
  lang: Language;
  isLoved: boolean;
  hasNextInQueue: boolean;
  onClose: () => void;
  onToggleLove: (songId: string) => void;
  onPlayNextFromQueue: () => void;
}

type PlayerMode = 'youtube' | 'video' | 'iframe' | 'fallback';

export function PlayerModal({
  song,
  lang,
  isLoved,
  hasNextInQueue,
  onClose,
  onToggleLove,
  onPlayNextFromQueue,
}: PlayerModalProps) {
  const youtubeId = song ? extractYouTubeVideoId(song.videoUrl) : null;
  const [mode, setMode] = useState<PlayerMode>(youtubeId ? 'youtube' : 'video');
  const t = getCopy(lang);

  useEffect(() => {
    setMode(youtubeId ? 'youtube' : 'video');
  }, [song?.id, youtubeId]);

  useEffect(() => {
    if (!song) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [song, onClose]);

  if (!song) return null;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`${t.playerTitle}: ${song.title}`}
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{song.title}</h2>
            <p className="modal-subtitle">{song.artist}</p>
          </div>
          <button
            type="button"
            className="icon-mini-btn"
            onClick={onClose}
            aria-label={t.close}
          >
            <X size={20} />
          </button>
        </div>

        <div className="player-stage">
          {mode === 'youtube' && youtubeId && (
            <iframe
              key={youtubeId}
              className="player-iframe"
              src={getYouTubeEmbedUrl(youtubeId)}
              title={song.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          )}

          {mode === 'video' && (
            <video
              key={song.videoUrl}
              className="player-video"
              src={song.videoUrl}
              poster={song.imageUrl}
              controls
              autoPlay
              playsInline
              onError={() => setMode('fallback')}
            />
          )}

          {mode === 'iframe' && (
            <iframe
              key={song.videoUrl}
              className="player-iframe"
              src={song.videoUrl}
              title={song.title}
              allow="autoplay; fullscreen"
              allowFullScreen
            />
          )}

          {mode === 'fallback' && (
            <div className="player-fallback">
              <img
                src={song.imageUrl}
                alt={song.title}
                className="player-fallback-thumb"
              />
              <p className="modal-subtitle">{t.playerFallbackNote}</p>
              <a
                href={song.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-btn pill-btn-accent"
              >
                <ExternalLink size={16} />
                <span>{t.openNewTab}</span>
              </a>
            </div>
          )}
        </div>

        <div className="player-footer">
          <div className="header-actions">
            <button
              type="button"
              className={`pill-btn ${isLoved ? 'pill-btn-accent' : ''}`}
              onClick={() => onToggleLove(song.id)}
            >
              <Heart size={15} fill={isLoved ? 'currentColor' : 'none'} />
              <span>{isLoved ? t.loved : t.love}</span>
            </button>

            {!youtubeId &&
              (mode !== 'iframe' ? (
                <button
                  type="button"
                  className="pill-btn"
                  onClick={() => setMode('iframe')}
                >
                  <MonitorPlay size={15} />
                  <span>{t.tryIframe}</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="pill-btn"
                  onClick={() => setMode('video')}
                >
                  <MonitorPlay size={15} />
                  <span>{t.backToVideo}</span>
                </button>
              ))}

            {hasNextInQueue && (
              <button
                type="button"
                className="pill-btn"
                onClick={onPlayNextFromQueue}
              >
                <Play size={15} fill="currentColor" />
                <span>{t.playNext}</span>
              </button>
            )}
          </div>

          <a
            href={song.videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="pill-btn pill-btn-accent"
          >
            <ExternalLink size={15} />
            <span>{t.openNewTab}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
