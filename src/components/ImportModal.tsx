import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SearchX,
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
type SearchErrorKind = 'timeout' | 'network' | 'cancelled' | null;

const KARAOKE_SUGGESTIONS_HE = [
  'פאר טסי',
  'ישי ריבו',
  'חנן בן ארי',
  'אייל גולן',
  'אושר כהן',
  'עדן בן זקן',
];

const KARAOKE_SUGGESTIONS_EN = [
  'Peer Tasi',
  'Ishay Ribo',
  'Hanan Ben Ari',
  'Eyal Golan',
];

const YT_SUGGESTIONS_HE = [
  'פאר טסי קריוקי',
  'ישי ריבו קריוקי',
  'חנן בן ארי קריוקי',
  'קריוקי מזרחי',
];

const YT_SUGGESTIONS_EN = [
  'Israeli karaoke',
  'Eyal Golan karaoke',
  'Ishay Ribo karaoke',
];

const SKELETON_ROWS = [0, 1, 2, 3];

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
  const [karaokeError, setKaraokeError] = useState<SearchErrorKind>(null);
  const [karaokeElapsed, setKaraokeElapsed] = useState(0);
  const [hasSearchedKaraoke, setHasSearchedKaraoke] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addError, setAddError] = useState(false);
  const [addedIds, setAddedIds] = useState<Set<string>>(() => new Set());

  // YouTube search state
  const [ytQuery, setYtQuery] = useState('');
  const [ytResults, setYtResults] = useState<Song[]>([]);
  const [ytLoading, setYtLoading] = useState(false);
  const [ytError, setYtError] = useState<SearchErrorKind>(null);
  const [ytElapsed, setYtElapsed] = useState(0);
  const [hasSearchedYt, setHasSearchedYt] = useState(false);

  const karaokeAbortRef = useRef<AbortController | null>(null);
  const ytAbortRef = useRef<AbortController | null>(null);
  const karaokeReqIdRef = useRef(0);
  const ytReqIdRef = useRef(0);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const t = getCopy(lang);

  // Elapsed timer for catalog search
  useEffect(() => {
    if (!karaokeLoading) {
      setKaraokeElapsed(0);
      return;
    }
    setKaraokeElapsed(0);
    const interval = window.setInterval(() => {
      setKaraokeElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [karaokeLoading]);

  // Elapsed timer for YouTube search
  useEffect(() => {
    if (!ytLoading) {
      setYtElapsed(0);
      return;
    }
    setYtElapsed(0);
    const interval = window.setInterval(() => {
      setYtElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [ytLoading]);

  // Cancel any in-flight searches when modal closes
  useEffect(() => {
    if (isOpen) return;
    karaokeAbortRef.current?.abort();
    ytAbortRef.current?.abort();
    setKaraokeLoading(false);
    setYtLoading(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const runKaraokeSearch = useCallback(async (rawQuery: string) => {
    const q = rawQuery.trim();
    if (!q) return;

    karaokeAbortRef.current?.abort();
    const controller = new AbortController();
    karaokeAbortRef.current = controller;
    const reqId = ++karaokeReqIdRef.current;

    setKaraokeQuery(rawQuery);
    setKaraokeLoading(true);
    setKaraokeError(null);
    setAddError(false);
    setHasSearchedKaraoke(true);

    try {
      const results = await searchKaraokeCoIl(q, controller.signal);
      if (reqId !== karaokeReqIdRef.current) return;
      setKaraokeResults(results);
    } catch (err) {
      if (reqId !== karaokeReqIdRef.current) return;
      setKaraokeResults([]);
      if (err instanceof Error && err.name === 'TimeoutError') {
        setKaraokeError('timeout');
      } else if (err instanceof Error && err.name === 'AbortError') {
        setKaraokeError('cancelled');
      } else {
        setKaraokeError('network');
      }
    } finally {
      if (reqId === karaokeReqIdRef.current) {
        setKaraokeLoading(false);
        karaokeAbortRef.current = null;
      }
    }
  }, []);

  const runYouTubeSearch = useCallback(async (rawQuery: string) => {
    const q = rawQuery.trim();
    if (!q) return;

    ytAbortRef.current?.abort();
    const controller = new AbortController();
    ytAbortRef.current = controller;
    const reqId = ++ytReqIdRef.current;

    setYtQuery(rawQuery);
    setYtLoading(true);
    setYtError(null);
    setHasSearchedYt(true);

    try {
      const results = await searchYouTubeSongs(q, controller.signal);
      if (reqId !== ytReqIdRef.current) return;
      setYtResults(results);
    } catch (err) {
      if (reqId !== ytReqIdRef.current) return;
      setYtResults([]);
      if (err instanceof Error && err.name === 'TimeoutError') {
        setYtError('timeout');
      } else if (err instanceof Error && err.name === 'AbortError') {
        setYtError('cancelled');
      } else {
        setYtError('network');
      }
    } finally {
      if (reqId === ytReqIdRef.current) {
        setYtLoading(false);
        ytAbortRef.current = null;
      }
    }
  }, []);

  if (!isOpen) return null;

  const isKaraoke = tab === 'karaoke';
  const activeQuery = isKaraoke ? karaokeQuery : ytQuery;
  const activeLoading = isKaraoke ? karaokeLoading : ytLoading;
  const activeError = isKaraoke ? karaokeError : ytError;
  const activeElapsed = isKaraoke ? karaokeElapsed : ytElapsed;
  const activeHasSearched = isKaraoke ? hasSearchedKaraoke : hasSearchedYt;
  const activeResults = isKaraoke ? karaokeResults : ytResults;
  const suggestions = isKaraoke
    ? lang === 'he'
      ? KARAOKE_SUGGESTIONS_HE
      : KARAOKE_SUGGESTIONS_EN
    : lang === 'he'
      ? YT_SUGGESTIONS_HE
      : YT_SUGGESTIONS_EN;

  const otherTab: ImportTab = isKaraoke ? 'youtube' : 'karaoke';
  const otherTabShortLabel =
    otherTab === 'youtube'
      ? lang === 'he'
        ? 'יוטיוב'
        : 'YouTube'
      : lang === 'he'
        ? 'מאגר קריוקי'
        : 'Karaoke Catalog';

  const loadingStatusText =
    activeElapsed >= 7
      ? t.karaokeSearchingSlow(activeElapsed)
      : activeElapsed >= 3
        ? t.karaokeSearchingFetching(activeElapsed)
        : isKaraoke
          ? t.karaokeSearching
          : t.youtubeSearching;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isKaraoke) {
      void runKaraokeSearch(karaokeQuery);
    } else {
      void runYouTubeSearch(ytQuery);
    }
  };

  const handleCancelActiveSearch = () => {
    if (isKaraoke) {
      karaokeAbortRef.current?.abort();
    } else {
      ytAbortRef.current?.abort();
    }
  };

  const handleQueryChange = (value: string) => {
    if (isKaraoke) {
      setKaraokeQuery(value);
      if (karaokeError) setKaraokeError(null);
    } else {
      setYtQuery(value);
      if (ytError) setYtError(null);
    }
  };

  const handleClearQuery = () => {
    if (isKaraoke) {
      setKaraokeQuery('');
      setKaraokeError(null);
    } else {
      setYtQuery('');
      setYtError(null);
    }
    searchInputRef.current?.focus();
  };

  const handleSuggestionClick = (suggestion: string) => {
    if (isKaraoke) {
      void runKaraokeSearch(suggestion);
    } else {
      void runYouTubeSearch(suggestion);
    }
  };

  const handleSwitchAndSearchOtherTab = () => {
    const queryToCopy = activeQuery.trim();
    setTab(otherTab);
    if (!queryToCopy) return;
    if (otherTab === 'youtube') {
      void runYouTubeSearch(queryToCopy);
    } else {
      void runKaraokeSearch(queryToCopy);
    }
  };

  const handleAddKaraokeSong = async (result: KaraokeSearchResult) => {
    if (existingIds.has(result.id) || addedIds.has(result.id) || addingId) return;
    setAddingId(result.id);
    setAddError(false);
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
    } catch {
      setAddError(true);
    } finally {
      setAddingId(null);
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

  const modalSubtitle = isKaraoke ? t.karaokeSearchDesc : t.youtubeSearchDesc;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={t.importModalTitle}
      onClick={onClose}
    >
      <div className="modal-card import-modal-card" onClick={(e) => e.stopPropagation()}>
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
            aria-selected={isKaraoke}
            className={`import-tab ${isKaraoke ? 'is-active' : ''}`}
            onClick={() => setTab('karaoke')}
          >
            <Search size={16} />
            <span>{t.importTabKaraoke}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isKaraoke}
            className={`import-tab ${!isKaraoke ? 'is-active' : ''}`}
            onClick={() => setTab('youtube')}
          >
            <Youtube size={16} />
            <span>{t.importTabYoutube}</span>
          </button>
        </div>

        <form className="karaoke-search-form" onSubmit={handleSubmit}>
          <div className="karaoke-search-input-wrap">
            <Search size={17} className="search-icon" />
            <input
              ref={searchInputRef}
              type="search"
              enterKeyHint="search"
              className="search-input"
              value={activeQuery}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder={isKaraoke ? t.karaokeSearchPlaceholder : t.youtubeSearchPlaceholder}
              autoFocus
            />
            {activeQuery && (
              <button
                type="button"
                className="search-clear"
                onClick={handleClearQuery}
                aria-label={t.clearSearch}
                title={t.clearSearch}
              >
                <X size={15} />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="pill-btn pill-btn-accent karaoke-search-submit"
            disabled={!activeQuery.trim() || activeLoading}
          >
            {activeLoading ? (
              <Loader2 size={15} className="spin-icon" />
            ) : (
              <Search size={15} />
            )}
            <span>{t.karaokeSearchBtn}</span>
          </button>
        </form>

        {/* Quick suggestions before searching */}
        {!activeLoading && !activeHasSearched && (
          <div className="search-suggestions">
            <span className="search-suggestions-label">{t.karaokeSuggestionsLabel}</span>
            <div className="search-suggestions-list">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="suggestion-chip"
                  onClick={() => handleSuggestionClick(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Clear loading progress + shimmer skeleton rows */}
        {activeLoading && (
          <div className="search-loading-panel" role="status" aria-live="polite">
            <div className="search-loading-bar" aria-hidden="true">
              <div className="search-loading-bar-fill" />
            </div>

            <div className="search-loading-meta">
              <div className="yt-status-row">
                <Loader2 size={16} className="spin-icon" />
                <span>{loadingStatusText}</span>
              </div>
              <button
                type="button"
                className="pill-btn search-cancel-btn"
                onClick={handleCancelActiveSearch}
              >
                <X size={14} />
                <span>{t.karaokeCancelSearch}</span>
              </button>
            </div>

            <div className="search-skeleton-list" aria-hidden="true">
              {SKELETON_ROWS.map((idx) => (
                <div key={idx} className="search-skeleton-item">
                  <div className="skeleton-box skeleton-thumb" />
                  <div className="skeleton-lines">
                    <div className="skeleton-box skeleton-title" />
                    <div className="skeleton-box skeleton-artist" />
                  </div>
                  <div className="skeleton-box skeleton-btn" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error / timeout / cancelled feedback with retry & cross-tab action */}
        {!activeLoading && activeError && (
          <div className="search-feedback-card" role="alert">
            <AlertCircle size={22} className="search-feedback-icon" />
            <div className="search-feedback-text">
              <p className="search-feedback-message">
                {activeError === 'timeout'
                  ? t.karaokeSearchTimeout
                  : activeError === 'cancelled'
                    ? t.karaokeSearchCancelled
                    : isKaraoke
                      ? t.karaokeSearchError
                      : t.youtubeSearchError}
              </p>
            </div>
            <div className="search-feedback-actions">
              {activeQuery.trim() && (
                <button
                  type="button"
                  className="pill-btn pill-btn-accent"
                  onClick={() =>
                    isKaraoke
                      ? void runKaraokeSearch(karaokeQuery)
                      : void runYouTubeSearch(ytQuery)
                  }
                >
                  <RefreshCw size={14} />
                  <span>{t.karaokeRetry}</span>
                </button>
              )}
              <button
                type="button"
                className="pill-btn"
                onClick={handleSwitchAndSearchOtherTab}
              >
                {otherTab === 'youtube' ? <Youtube size={14} /> : <Search size={14} />}
                <span>{t.karaokeTryOtherTab(otherTabShortLabel)}</span>
              </button>
            </div>
          </div>
        )}

        {/* Empty results state */}
        {!activeLoading &&
          !activeError &&
          activeHasSearched &&
          activeResults.length === 0 && (
            <div className="search-feedback-card">
              <SearchX size={22} className="search-feedback-icon is-muted" />
              <p className="search-feedback-message">
                {isKaraoke ? t.karaokeNoResults : t.youtubeNoResults}
              </p>
              <div className="search-feedback-actions">
                <button
                  type="button"
                  className="pill-btn pill-btn-accent"
                  onClick={handleSwitchAndSearchOtherTab}
                >
                  {otherTab === 'youtube' ? <Youtube size={14} /> : <Search size={14} />}
                  <span>{t.karaokeTryOtherTab(otherTabShortLabel)}</span>
                </button>
              </div>
            </div>
          )}

        {/* Results list */}
        {!activeLoading && activeResults.length > 0 && (
          <div className="yt-preview-list">
            <div className="results-status-bar">
              <p className="modal-subtitle">
                {isKaraoke
                  ? t.karaokeResultsCount(karaokeResults.length)
                  : t.youtubeResultsCount(ytResults.length)}
              </p>
              {isKaraoke && addingId && (
                <span className="results-adding-hint">
                  <Loader2 size={13} className="spin-icon" />
                  <span>{t.karaokeAddingHint}</span>
                </span>
              )}
              {isKaraoke && addError && !addingId && (
                <span className="results-error-hint">{t.karaokeAddError}</span>
              )}
            </div>

            {activeResults.map((song) => {
              const alreadyInCatalog = existingIds.has(song.id) || addedIds.has(song.id);
              const isAddingThis = isKaraoke && addingId === song.id;
              return (
                <div
                  key={song.id}
                  className={`karaoke-result-item ${alreadyInCatalog ? 'is-added' : ''}`}
                >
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
                    className={`pill-btn karaoke-add-btn ${alreadyInCatalog ? 'is-added' : 'pill-btn-accent'}`}
                    disabled={alreadyInCatalog || (isKaraoke && Boolean(addingId))}
                    onClick={() =>
                      isKaraoke
                        ? void handleAddKaraokeSong(song as KaraokeSearchResult)
                        : handleAddYouTubeSong(song)
                    }
                  >
                    {isAddingThis ? (
                      <Loader2 size={14} className="spin-icon" />
                    ) : alreadyInCatalog ? (
                      <Check size={14} />
                    ) : (
                      <Plus size={14} />
                    )}
                    <span>
                      {isAddingThis
                        ? t.karaokeAddingSong
                        : alreadyInCatalog
                          ? t.karaokeAdded
                          : t.karaokeAddOne}
                    </span>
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
      </div>
    </div>
  );
}
