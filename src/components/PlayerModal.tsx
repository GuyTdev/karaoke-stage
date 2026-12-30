import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Heart,
  Maximize2,
  Minimize2,
  MonitorPlay,
  Play,
  X,
} from 'lucide-react';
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

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  msFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
}

interface WebKitVideoElement extends HTMLVideoElement {
  webkitEnterFullscreen?: () => void;
  webkitExitFullscreen?: () => void;
  webkitSupportsFullscreen?: boolean;
}

function getFullscreenElement(): Element | null {
  const doc = document as FullscreenDocument;
  return (
    document.fullscreenElement ??
    doc.webkitFullscreenElement ??
    doc.msFullscreenElement ??
    null
  );
}

function exitNativeFullscreen(): void {
  const doc = document as FullscreenDocument;
  try {
    if (document.exitFullscreen) {
      const result = document.exitFullscreen();
      if (result && typeof result.catch === 'function') {
        result.catch(() => {});
      }
    } else if (doc.webkitExitFullscreen) {
      const result = doc.webkitExitFullscreen();
      if (result && typeof result.catch === 'function') {
        result.catch(() => {});
      }
    } else if (doc.msExitFullscreen) {
      doc.msExitFullscreen();
    }
  } catch {
    // Ignore browser-specific fullscreen exit errors
  }
}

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
  const [isExpanded, setIsExpanded] = useState(false);

  const modalRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<WebKitVideoElement | null>(null);
  const usedNativeFullscreenRef = useRef(false);

  const t = getCopy(lang);

  useEffect(() => {
    setMode(youtubeId ? 'youtube' : 'video');
  }, [song?.id, youtubeId]);

  // Reset expand state and exit native fullscreen when modal closes
  useEffect(() => {
    if (!song) {
      if (usedNativeFullscreenRef.current && getFullscreenElement()) {
        exitNativeFullscreen();
      }
      usedNativeFullscreenRef.current = false;
      setIsExpanded(false);
    }
  }, [song]);

  // Lock background page scroll while player is open
  useEffect(() => {
    if (!song) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [song]);

  // Sync with browser-native fullscreen changes (e.g. Esc / system gesture)
  useEffect(() => {
    const handleFullscreenChange = () => {
      const active = Boolean(getFullscreenElement());
      if (active) {
        usedNativeFullscreenRef.current = true;
      } else if (usedNativeFullscreenRef.current) {
        usedNativeFullscreenRef.current = false;
        setIsExpanded(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, []);

  // Sync when iOS Safari exits native <video> fullscreen
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || mode !== 'video') return;
    const onWebkitEndFullscreen = () => {
      setIsExpanded(false);
    };
    videoEl.addEventListener('webkitendfullscreen', onWebkitEndFullscreen);
    return () => {
      videoEl.removeEventListener('webkitendfullscreen', onWebkitEndFullscreen);
    };
  }, [mode, song?.id]);

  // Clean up native fullscreen on unmount
  useEffect(() => {
    return () => {
      if (usedNativeFullscreenRef.current && getFullscreenElement()) {
        exitNativeFullscreen();
      }
    };
  }, []);

  const handleToggleExpand = useCallback(() => {
    if (isExpanded) {
      setIsExpanded(false);
      if (getFullscreenElement()) {
        exitNativeFullscreen();
      }
      usedNativeFullscreenRef.current = false;
      return;
    }

    // Immediately activate CSS viewport-filling fullscreen so it works on EVERY browser
    setIsExpanded(true);

    // Progressively enhance with native Fullscreen API when supported
    const container = modalRef.current as FullscreenElement | null;
    if (container) {
      const requestFn =
        container.requestFullscreen ??
        container.webkitRequestFullscreen ??
        container.msRequestFullscreen;

      if (typeof requestFn === 'function') {
        try {
          const result = requestFn.call(container);
          if (result && typeof result.catch === 'function') {
            result.catch(() => {
              usedNativeFullscreenRef.current = false;
            });
          }
          return;
        } catch {
          // Stay in CSS viewport-filling fullscreen mode
        }
      }
    }

    // iOS Safari fallback for direct <video> playback when container fullscreen is unavailable
    const videoEl = videoRef.current;
    if (mode === 'video' && videoEl && typeof videoEl.webkitEnterFullscreen === 'function') {
      try {
        videoEl.webkitEnterFullscreen();
      } catch {
        // Stay in CSS viewport-filling fullscreen mode
      }
    }
  }, [isExpanded, mode]);

  const handleClose = useCallback(() => {
    if (getFullscreenElement()) {
      exitNativeFullscreen();
    }
    usedNativeFullscreenRef.current = false;
    setIsExpanded(false);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!song) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (isExpanded) {
          e.preventDefault();
          handleToggleExpand();
        } else {
          handleClose();
        }
        return;
      }

      if (!isTyping && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'f' || e.key === 'F')) {
        e.preventDefault();
        handleToggleExpand();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [song, isExpanded, handleToggleExpand, handleClose]);

  if (!song) return null;

  return (
    <div
      className={`modal-overlay player-modal-overlay ${isExpanded ? 'is-expanded' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${t.playerTitle}: ${song.title}`}
      onClick={isExpanded ? undefined : handleClose}
    >
      <div
        ref={modalRef}
        className={`modal-card player-modal-card ${isExpanded ? 'is-expanded' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header player-header">
          <div className="player-title-wrap">
            <h2 className="modal-title" title={song.title}>
              {song.title}
            </h2>
            <p className="modal-subtitle" title={song.artist}>
              {song.artist}
            </p>
          </div>

          <div className="player-header-actions">
            {isExpanded && (
              <>
                <button
                  type="button"
                  className={`player-ctrl-icon ${isLoved ? 'is-active' : ''}`}
                  onClick={() => onToggleLove(song.id)}
                  aria-label={isLoved ? t.loved : t.love}
                  title={isLoved ? t.loved : t.love}
                >
                  <Heart size={17} fill={isLoved ? 'currentColor' : 'none'} />
                </button>

                {!youtubeId && (
                  <button
                    type="button"
                    className="player-ctrl-icon"
                    onClick={() => setMode(mode !== 'iframe' ? 'iframe' : 'video')}
                    aria-label={mode !== 'iframe' ? t.tryIframe : t.backToVideo}
                    title={mode !== 'iframe' ? t.tryIframe : t.backToVideo}
                  >
                    <MonitorPlay size={17} />
                  </button>
                )}

                {hasNextInQueue && (
                  <button
                    type="button"
                    className="pill-btn player-compact-btn"
                    onClick={onPlayNextFromQueue}
                    title={t.playNext}
                  >
                    <Play size={14} fill="currentColor" />
                    <span className="player-hide-xs">{t.playNext}</span>
                  </button>
                )}

                <a
                  href={song.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="player-ctrl-icon"
                  aria-label={t.openNewTab}
                  title={t.openNewTab}
                >
                  <ExternalLink size={17} />
                </a>
              </>
            )}

            <button
              type="button"
              className={`pill-btn player-expand-btn ${isExpanded ? 'is-expanded' : 'pill-btn-accent'}`}
              onClick={handleToggleExpand}
              aria-pressed={isExpanded}
              aria-label={isExpanded ? t.exitExpandPlayer : t.expandPlayer}
              title={isExpanded ? t.exitExpandPlayer : t.fullscreenHint}
            >
              {isExpanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              <span>{isExpanded ? t.exitExpandPlayer : t.expandPlayer}</span>
            </button>

            <button
              type="button"
              className="player-ctrl-icon player-close-btn"
              onClick={handleClose}
              aria-label={t.close}
              title={t.close}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="player-stage">
          {mode === 'youtube' && youtubeId && (
            <iframe
              key={youtubeId}
              className="player-iframe"
              src={getYouTubeEmbedUrl(youtubeId)}
              title={song.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          )}

          {mode === 'video' && (
            <video
              ref={videoRef}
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
          <div className="header-actions player-footer-group">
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
