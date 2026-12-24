import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  ListMusic,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import type { Language, Song } from '../types';
import { getCopy } from '../i18n';

interface UpNextSidebarProps {
  lang: Language;
  queue: Song[];
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onPlayNext: () => void;
  onPlaySongFromQueue: (song: Song) => void;
  onMoveItem: (fromIndex: number, toIndex: number) => void;
  onRemoveItem: (songId: string) => void;
  onClearQueue: () => void;
}

export function UpNextSidebar({
  lang,
  queue,
  isOpenMobile,
  onCloseMobile,
  onPlayNext,
  onPlaySongFromQueue,
  onMoveItem,
  onRemoveItem,
  onClearQueue,
}: UpNextSidebarProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const t = getCopy(lang);

  return (
    <>
      <div
        className={`drawer-backdrop ${isOpenMobile ? 'is-open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside
        className={`queue-sidebar ${isOpenMobile ? 'is-open' : ''}`}
        aria-label={t.upNextTitle}
      >
        <div className="sidebar-header">
          <div className="sidebar-title-group">
            <div className="sidebar-icon" aria-hidden="true">
              <ListMusic size={19} />
            </div>
            <div>
              <h2 className="sidebar-title">{t.upNextTitle}</h2>
              <p className="sidebar-subtitle">{t.upNextSubtitle(queue.length)}</p>
            </div>
          </div>

          {isOpenMobile && (
            <button
              type="button"
              className="icon-mini-btn"
              onClick={onCloseMobile}
              aria-label={t.close}
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="queue-slots-bar" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((slot) => (
            <span
              key={slot}
              className={`queue-slot-dot ${slot < queue.length ? 'is-filled' : ''}`}
            />
          ))}
        </div>

        {queue.length === 0 ? (
          <div className="queue-empty">
            <ListMusic size={28} />
            <h4>{t.upNextEmptyTitle}</h4>
            <p>{t.upNextEmptyBody}</p>
          </div>
        ) : (
          <div className="queue-list" title={t.dragHint}>
            {queue.map((song, idx) => (
              <div
                key={song.id}
                className={`queue-item ${dragIndex === idx ? 'is-dragging' : ''}`}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                }}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== idx) {
                    onMoveItem(dragIndex, idx);
                  }
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
              >
                <span className="queue-drag-handle" aria-hidden="true">
                  <GripVertical size={15} />
                </span>
                <span className="queue-index">{idx + 1}</span>
                <img
                  src={song.imageUrl}
                  alt={song.title}
                  className="queue-thumb"
                  loading="lazy"
                />
                <div className="queue-info">
                  <p className="queue-song-title" title={song.title}>
                    {song.title}
                  </p>
                  <p className="queue-song-artist" title={song.artist}>
                    {song.artist}
                  </p>
                </div>

                <div className="queue-controls">
                  <button
                    type="button"
                    className="icon-mini-btn"
                    onClick={() => onPlaySongFromQueue(song)}
                    aria-label={`${t.play}: ${song.title}`}
                    title={t.play}
                  >
                    <Play size={13} fill="currentColor" />
                  </button>
                  <button
                    type="button"
                    className="icon-mini-btn"
                    disabled={idx === 0}
                    onClick={() => onMoveItem(idx, idx - 1)}
                    aria-label={t.moveUp}
                    title={t.moveUp}
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    className="icon-mini-btn"
                    disabled={idx === queue.length - 1}
                    onClick={() => onMoveItem(idx, idx + 1)}
                    aria-label={t.moveDown}
                    title={t.moveDown}
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    className="icon-mini-btn danger"
                    onClick={() => onRemoveItem(song.id)}
                    aria-label={t.remove}
                    title={t.remove}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="sidebar-footer">
          <button
            type="button"
            className="btn-play-next"
            disabled={queue.length === 0}
            onClick={onPlayNext}
          >
            <Play size={17} fill="currentColor" />
            <span>{t.playNext}</span>
          </button>

          {queue.length > 0 && (
            <button type="button" className="btn-clear-queue" onClick={onClearQueue}>
              {t.clearQueue}
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
