import { type FormEvent, useEffect, useState } from 'react';
import {
  Check,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Youtube,
  X,
} from 'lucide-react';
import type { Language, Song } from '../types';
import { getCopy } from '../i18n';
import { enrichSongsArtwork } from '../utils/artworkLookup';
import { searchYouTubeSongs } from '../utils/youtube';
import {
  type KaraokeSearchResult,
  resolveKaraokeSongId,
  searchKaraokeCoIl,
} from '../utils/karaokeSearch';

interface ImportModalProps {
  isOpen: boolean;
  lang: Language;
  existingIds: Set<string>;
  hasCustomSongs: boolean;
  onClose: () => void;
  onImport: (newSongs: Song[]) => void;
  onResetCustom: () => void;
}

type ImportTab = 'karaoke' | 'youtube';

export function ImportModal({
  isOpen,
  lang,
  existingIds,
  hasCustomSongs,
  onClose,
  onImport,
  onResetCustom,
}: ImportModalProps) {
  const [tab, setTab] = useState<ImportTab>('karaoke');

  // Catalog search state
  const [karaokeQuery, setKaraokeQuery] = useState('');
  const [karaokeResults, setKaraokeResults] = useState<KaraokeSearchResult[]>([]);
  const [karaokeLoading, setKaraokeLoading] = useState(false);
  const [karaokeError, setKaraokeError] = useState(false);
  const [hasSearchedKaraoke, setHasSearchedKaraoke] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Set<string>>(() => new Set());

  // YouTube search state
  const [ytQuery, setYtQuery] = useState('');
  const [ytResults, setYtResults] = useState<Song[]>([]);
  const [ytLoading, setYtLoading] = useState(false);
  const [ytError, setYtError] = useState(false);
  const [hasSearchedYt, setHasSearchedYt] = useState(false);

  const t = getCopy(lang);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleKaraokeSearch = async (e: FormEvent) => {
    e.preventDefault();
    const q = karaokeQuery.trim();
    if (!q || karaokeLoading) return;

    setKaraokeLoading(true);
    setKaraokeError(false);
    setHasSearchedKaraoke(true);
    try {
      const results = await searchKaraokeCoIl(q);
      setKaraokeResults(results);
    } catch {
      setKaraokeResults([]);
      setKaraokeError(true);
    } finally {
      setKaraokeLoading(false);
    }
  };

  const handleAddKaraokeSong = async (result: KaraokeSearchResult) => {
    if (existingIds.has(result.id) || addedIds.has(result.id) || addingId) return;
    setAddingId(result.id);
    try {
      const realId = await resolveKaraokeSongId(result.pageUrl, result.id);
      const song: Song = {
        id: realId,
        title: result.title,
        artist: result.artist,
        videoUrl: `https://app.karaokevideo.co.il/download/?id=${realId}`,
        imageUrl: result.imageUrl,
        fallbackImageUrl: result.fallbackImageUrl,
      };
      const enriched = await enrichSongsArtwork([song]);
      onImport(enriched);
      setAddedIds((prev) => {
        const next = new Set(prev);
        next.add(result.id);
        next.add(realId);
        return next;
      });
    } finally {
      setAddingId(null);
    }
  };

  const handleYouTubeSearch = async (e: FormEvent) => {
    e.preventDefault();
    const q = ytQuery.trim();
    if (!q || ytLoading) return;

    setYtLoading(true);
    setYtError(false);
    setHasSearchedYt(true);
    try {
      const results = await searchYouTubeSongs(q);
      setYtResults(results);
    } catch {
      setYtResults([]);
      setYtError(true);
    } finally {
      setYtLoading(false);
    }
  };

  const handleAddYouTubeSong = (song: Song) => {
    if (existingIds.has(song.id) || addedIds.has(song.id)) return;
    onImport([song]);
    setAddedIds((prev) => {
      const next = new Set(prev);
      next.add(song.id);
      return next;
    });
  };

  const modalSubtitle = tab === 'karaoke' ? t.karaokeSearchDesc : t.youtubeSearchDesc;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={t.importModalTitle}
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{t.importModalTitle}</h2>
            <p className="modal-subtitle">{modalSubtitle}</p>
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

        <div className="import-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'karaoke'}
            className={`import-tab ${tab === 'karaoke' ? 'is-active' : ''}`}
            onClick={() => setTab('karaoke')}
          >
            <Search size={16} />
            <span>{t.importTabKaraoke}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'youtube'}
            className={`import-tab ${tab === 'youtube' ? 'is-active' : ''}`}
            onClick={() => setTab('youtube')}
          >
            <Youtube size={16} />
            <span>{t.importTabYoutube}</span>
          </button>
        </div>

        {tab === 'karaoke' && (
          <>
            <form className="karaoke-search-form" onSubmit={handleKaraokeSearch}>
              <div className="karaoke-search-input-wrap">
                <Search size={17} className="search-icon" />
                <input
                  type="text"
                  className="search-input"
                  value={karaokeQuery}
                  onChange={(e) => setKaraokeQuery(e.target.value)}
                  placeholder={t.karaokeSearchPlaceholder}
                  autoFocus
                />
              </div>
              <button
                type="submit"
                className="pill-btn pill-btn-accent"
                disabled={!karaokeQuery.trim() || karaokeLoading}
              >
                {karaokeLoading ? (
                  <Loader2 size={15} className="spin-icon" />
                ) : (
                  <Search size={15} />
                )}
                <span>{t.karaokeSearchBtn}</span>
              </button>
            </form>

            {karaokeLoading && (
              <div className="yt-status-row">
                <Loader2 size={16} className="spin-icon" />
                <span>{t.karaokeSearching}</span>
              </div>
            )}

            {!karaokeLoading && karaokeError && (
              <div className="karaoke-feedback">
                <p className="modal-subtitle">{t.karaokeSearchError}</p>
              </div>
            )}

            {!karaokeLoading && !karaokeError && hasSearchedKaraoke && karaokeResults.length === 0 && (
              <p className="modal-subtitle">{t.karaokeNoResults}</p>
            )}

            {!karaokeLoading && karaokeResults.length > 0 && (
              <div className="yt-preview-list">
                <p className="modal-subtitle">{t.karaokeResultsCount(karaokeResults.length)}</p>
                {karaokeResults.map((song) => {
                  const alreadyInCatalog = existingIds.has(song.id) || addedIds.has(song.id);
                  const isAddingThis = addingId === song.id;
                  return (
                    <div key={song.id} className="karaoke-result-item">
                      <img
                        src={song.imageUrl}
                        alt={song.title}
                        className="karaoke-result-thumb"
                        loading="lazy"
                      />
                      <div className="karaoke-result-info">
                        <p className="queue-song-title" title={song.title}>
                          {song.title}
                        </p>
                        <p className="queue-song-artist" title={song.artist}>
                          {song.artist}
                        </p>
                      </div>
                      <button
                        type="button"
                        className={`pill-btn ${alreadyInCatalog ? '' : 'pill-btn-accent'}`}
                        disabled={alreadyInCatalog || Boolean(addingId)}
                        onClick={() => handleAddKaraokeSong(song)}
                      >
                        {isAddingThis ? (
                          <Loader2 size={14} className="spin-icon" />
                        ) : alreadyInCatalog ? (
                          <Check size={14} />
                        ) : (
                          <Plus size={14} />
                        )}
                        <span>{alreadyInCatalog ? t.karaokeAdded : t.karaokeAddOne}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="player-footer">
              <div className="header-actions">
                {hasCustomSongs && (
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={() => {
                      onResetCustom();
                      onClose();
                    }}
                  >
                    <RotateCcw size={15} />
                    <span>{t.resetCustom}</span>
                  </button>
                )}
              </div>
            </div>
          </>
        )}

        {tab === 'youtube' && (
          <>
            <form className="karaoke-search-form" onSubmit={handleYouTubeSearch}>
              <div className="karaoke-search-input-wrap">
                <Search size={17} className="search-icon" />
                <input
                  type="text"
                  className="search-input"
                  value={ytQuery}
                  onChange={(e) => setYtQuery(e.target.value)}
                  placeholder={t.youtubeSearchPlaceholder}
                  autoFocus
                />
              </div>
              <button
                type="submit"
                className="pill-btn pill-btn-accent"
                disabled={!ytQuery.trim() || ytLoading}
              >
                {ytLoading ? (
                  <Loader2 size={15} className="spin-icon" />
                ) : (
                  <Search size={15} />
                )}
                <span>{t.karaokeSearchBtn}</span>
              </button>
            </form>

            {ytLoading && (
              <div className="yt-status-row">
                <Loader2 size={16} className="spin-icon" />
                <span>{t.youtubeSearching}</span>
              </div>
            )}

            {!ytLoading && ytError && (
              <div className="karaoke-feedback">
                <p className="modal-subtitle">{t.youtubeSearchError}</p>
              </div>
            )}

            {!ytLoading && !ytError && hasSearchedYt && ytResults.length === 0 && (
              <p className="modal-subtitle">{t.youtubeNoResults}</p>
            )}

            {!ytLoading && ytResults.length > 0 && (
              <div className="yt-preview-list">
                <p className="modal-subtitle">{t.youtubeResultsCount(ytResults.length)}</p>
                {ytResults.map((song) => {
                  const alreadyInCatalog = existingIds.has(song.id) || addedIds.has(song.id);
                  return (
                    <div key={song.id} className="karaoke-result-item">
                      <img
                        src={song.imageUrl}
                        alt={song.title}
                        className="karaoke-result-thumb"
                        loading="lazy"
                      />
                      <div className="karaoke-result-info">
                        <p className="queue-song-title" title={song.title}>
                          {song.title}
                        </p>
                        <p className="queue-song-artist" title={song.artist}>
                          {song.artist}
                        </p>
                      </div>
                      <button
                        type="button"
                        className={`pill-btn ${alreadyInCatalog ? '' : 'pill-btn-accent'}`}
                        disabled={alreadyInCatalog}
                        onClick={() => handleAddYouTubeSong(song)}
                      >
                        {alreadyInCatalog ? <Check size={14} /> : <Plus size={14} />}
                        <span>{alreadyInCatalog ? t.karaokeAdded : t.karaokeAddOne}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="player-footer">
              <div className="header-actions">
                {hasCustomSongs && (
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={() => {
                      onResetCustom();
                      onClose();
                    }}
                  >
                    <RotateCcw size={15} />
                    <span>{t.resetCustom}</span>
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
