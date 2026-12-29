import { type ChangeEvent, type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  FileUp,
  Loader2,
  Plus,
  PlusCircle,
  RotateCcw,
  Search,
  Trash2,
  Youtube,
  X,
} from 'lucide-react';
import type { Language, Song } from '../types';
import { getCopy } from '../i18n';
import { parseSongLines } from '../utils/songParser';
import { enrichSongsArtwork } from '../utils/artworkLookup';
import { extractYouTubeVideoId, fetchYouTubeSongMetadata } from '../utils/youtube';
import { searchKaraokeCoIl } from '../utils/karaokeSearch';

interface ImportModalProps {
  isOpen: boolean;
  lang: Language;
  existingIds: Set<string>;
  hasCustomSongs: boolean;
  onClose: () => void;
  onImport: (newSongs: Song[]) => void;
  onResetCustom: () => void;
}

type ImportTab = 'karaoke' | 'youtube' | 'text';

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

  // karaoke.co.il search state
  const [karaokeQuery, setKaraokeQuery] = useState('');
  const [karaokeResults, setKaraokeResults] = useState<Song[]>([]);
  const [karaokeLoading, setKaraokeLoading] = useState(false);
  const [karaokeError, setKaraokeError] = useState(false);
  const [hasSearchedKaraoke, setHasSearchedKaraoke] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);

  // YouTube import state
  const [ytInput, setYtInput] = useState('');
  const [ytSongs, setYtSongs] = useState<Song[]>([]);
  const [ytLoading, setYtLoading] = useState(false);

  // Text list import state
  const [text, setText] = useState('');
  const [isImporting, setIsImporting] = useState(false);

  const t = getCopy(lang);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const parsedYoutubeLinks = useMemo(() => {
    const tokens = ytInput
      .split(/[\s\r\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const uniqueByVideoId = new Map<string, string>();
    let duplicateCount = 0;

    for (const token of tokens) {
      const videoId = extractYouTubeVideoId(token);
      if (!videoId) continue;
      const songId = `yt_${videoId}`;
      if (existingIds.has(songId)) {
        duplicateCount += 1;
        continue;
      }
      if (!uniqueByVideoId.has(videoId)) {
        uniqueByVideoId.set(videoId, token);
      }
    }

    return {
      entries: Array.from(uniqueByVideoId.entries()),
      duplicateCount,
    };
  }, [ytInput, existingIds]);

  useEffect(() => {
    if (!isOpen || tab !== 'youtube') return;

    const entries = parsedYoutubeLinks.entries;
    if (entries.length === 0) {
      setYtSongs([]);
      setYtLoading(false);
      return;
    }

    let cancelled = false;
    setYtLoading(true);

    const timer = window.setTimeout(async () => {
      const fetched = await Promise.all(entries.map(([, url]) => fetchYouTubeSongMetadata(url)));
      if (cancelled) return;
      setYtSongs(fetched.filter((s): s is Song => Boolean(s)));
      setYtLoading(false);
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isOpen, tab, parsedYoutubeLinks]);

  const preview = useMemo(() => {
    if (!text.trim()) return { songs: [], skipped: 0, duplicates: 0 };
    return parseSongLines(text, existingIds);
  }, [text, existingIds]);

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

  const handleAddKaraokeSong = async (song: Song) => {
    if (existingIds.has(song.id) || addingId) return;
    setAddingId(song.id);
    try {
      const enriched = await enrichSongsArtwork([song]);
      onImport(enriched);
    } finally {
      setAddingId(null);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = reader.result;
      if (typeof content === 'string') {
        setText((prev) => (prev ? `${prev}\n${content}` : content));
      }
    };
    reader.readAsText(file);
  };

  const handleUpdateYtSong = (id: string, field: 'title' | 'artist', value: string) => {
    setYtSongs((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const handleRemoveYtSong = (id: string) => {
    setYtSongs((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSubmitYoutube = () => {
    const validSongs = ytSongs.filter((s) => s.title.trim());
    if (validSongs.length === 0) return;
    onImport(
      validSongs.map((s) => ({
        ...s,
        title: s.title.trim(),
        artist: s.artist.trim() || 'YouTube',
      })),
    );
    setYtInput('');
    setYtSongs([]);
    onClose();
  };

  const handleSubmitText = async () => {
    if (preview.songs.length === 0 || isImporting) return;
    setIsImporting(true);
    try {
      const enriched = await enrichSongsArtwork(preview.songs);
      onImport(enriched);
      setText('');
      onClose();
    } finally {
      setIsImporting(false);
    }
  };

  const modalSubtitle =
    tab === 'karaoke'
      ? t.karaokeSearchDesc
      : tab === 'youtube'
        ? t.youtubeLinkDesc
        : t.importModalDesc;

  const directKaraokeUrl = karaokeQuery.trim()
    ? `https://www.karaoke.co.il/searchresults.php?Sstr=${encodeURIComponent(karaokeQuery.trim())}`
    : 'https://www.karaoke.co.il/';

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
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'text'}
            className={`import-tab ${tab === 'text' ? 'is-active' : ''}`}
            onClick={() => setTab('text')}
          >
            <FileUp size={16} />
            <span>{t.importTabText}</span>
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
                <a
                  href={directKaraokeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pill-btn"
                >
                  <ExternalLink size={14} />
                  <span>{t.karaokeOpenSite}</span>
                </a>
              </div>
            )}

            {!karaokeLoading && !karaokeError && hasSearchedKaraoke && karaokeResults.length === 0 && (
              <p className="modal-subtitle">{t.karaokeNoResults}</p>
            )}

            {!karaokeLoading && karaokeResults.length > 0 && (
              <div className="yt-preview-list">
                <p className="modal-subtitle">{t.karaokeResultsCount(karaokeResults.length)}</p>
                {karaokeResults.map((song) => {
                  const alreadyInCatalog = existingIds.has(song.id);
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

              <a
                href={directKaraokeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-btn"
              >
                <ExternalLink size={14} />
                <span>{t.karaokeOpenSite}</span>
              </a>
            </div>
          </>
        )}

        {tab === 'youtube' && (
          <>
            <textarea
              className="import-textarea import-textarea-sm"
              value={ytInput}
              onChange={(e) => setYtInput(e.target.value)}
              placeholder={t.youtubePlaceholder}
              dir="ltr"
            />

            {ytLoading && (
              <div className="yt-status-row">
                <Loader2 size={16} className="spin-icon" />
                <span>{t.youtubeFetching}</span>
              </div>
            )}

            {!ytLoading && ytInput.trim() && ytSongs.length === 0 && (
              <p className="modal-subtitle">
                {parsedYoutubeLinks.duplicateCount > 0
                  ? t.youtubeDuplicate
                  : t.youtubeNoValidLinks}
              </p>
            )}

            {ytSongs.length > 0 && (
              <div className="yt-preview-list">
                <p className="modal-subtitle">{t.youtubeReadyCount(ytSongs.length)}</p>
                {ytSongs.map((song) => (
                  <div key={song.id} className="yt-preview-item">
                    <img src={song.imageUrl} alt={song.title} className="yt-preview-thumb" />
                    <div className="yt-preview-fields">
                      <label className="yt-field">
                        <span>{t.youtubeFieldTitle}</span>
                        <input
                          type="text"
                          value={song.title}
                          onChange={(e) => handleUpdateYtSong(song.id, 'title', e.target.value)}
                        />
                      </label>
                      <label className="yt-field">
                        <span>{t.youtubeFieldArtist}</span>
                        <input
                          type="text"
                          value={song.artist}
                          onChange={(e) => handleUpdateYtSong(song.id, 'artist', e.target.value)}
                        />
                      </label>
                    </div>
                    <button
                      type="button"
                      className="icon-mini-btn danger"
                      onClick={() => handleRemoveYtSong(song.id)}
                      aria-label={t.remove}
                      title={t.remove}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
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

              <button
                type="button"
                className="pill-btn pill-btn-accent"
                disabled={ytLoading || ytSongs.length === 0}
                onClick={handleSubmitYoutube}
              >
                <PlusCircle size={15} />
                <span>{t.importBtn}</span>
              </button>
            </div>
          </>
        )}

        {tab === 'text' && (
          <>
            <textarea
              className="import-textarea"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t.importPlaceholder}
              dir="auto"
            />

            {text.trim() && (
              <p className="modal-subtitle">
                {t.importPreview(preview.songs.length, preview.duplicates, preview.skipped)}
              </p>
            )}

            <div className="player-footer">
              <div className="header-actions">
                <label className="pill-btn">
                  <FileUp size={15} />
                  <span>{t.uploadTxt}</span>
                  <input
                    type="file"
                    accept=".txt,.csv,text/plain"
                    hidden
                    onChange={handleFileChange}
                  />
                </label>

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

              <button
                type="button"
                className="pill-btn pill-btn-accent"
                disabled={preview.songs.length === 0 || isImporting}
                onClick={handleSubmitText}
              >
                <PlusCircle size={15} />
                <span>{t.importBtn}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
