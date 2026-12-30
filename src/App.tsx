import { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Flame,
  Globe,
  ListMusic,
  Mic2,
  Play,
  PlusCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { INITIAL_SONGS } from './data/songs';
import { useLocalStorage } from './hooks/useLocalStorage';
import { getCopy } from './i18n';
import type { Language, Song, SongStats } from './types';
import { SongCard } from './components/SongCard';
import { UpNextSidebar } from './components/UpNextSidebar';
import { PlayerModal } from './components/PlayerModal';
import { ImportModal } from './components/ImportModal';

const MAX_QUEUE = 5;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function App() {
  const [lang, setLang] = useLocalStorage<Language>('karaoke.lang', 'he');
  const [customSongs, setCustomSongs] = useLocalStorage<Song[]>('karaoke.customSongs', []);
  const [hiddenSongIds, setHiddenSongIds] = useLocalStorage<string[]>('karaoke.hiddenSongIds', []);
  const [queueIds, setQueueIds] = useLocalStorage<string[]>('karaoke.queueIds', []);
  const [statsById, setStatsById] = useLocalStorage<Record<string, SongStats>>(
    'karaoke.statsById',
    {},
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [activeSong, setActiveSong] = useState<Song | null>(null);
  const [isQueueOpenMobile, setIsQueueOpenMobile] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const t = getCopy(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Remove the previously added broken test entry ("תני לי" with wrong id 2038)
  useEffect(() => {
    setCustomSongs((prev) =>
      prev.some((s) => s.id === '2038') ? prev.filter((s) => s.id !== '2038') : prev,
    );
    setQueueIds((prev) =>
      prev.includes('2038') ? prev.filter((id) => id !== '2038') : prev,
    );
  }, [setCustomSongs, setQueueIds]);

  const hiddenIdSet = useMemo(() => new Set(hiddenSongIds), [hiddenSongIds]);
  const allSongs = useMemo(
    () => [...customSongs, ...INITIAL_SONGS].filter((s) => !hiddenIdSet.has(s.id)),
    [customSongs, hiddenIdSet],
  );

  const songById = useMemo(() => {
    const map = new Map<string, Song>();
    for (const song of allSongs) map.set(song.id, song);
    return map;
  }, [allSongs]);

  const existingIds = useMemo(() => new Set(allSongs.map((s) => s.id)), [allSongs]);

  const mostLovedSongs = useMemo(() => {
    return [...allSongs]
      .sort((a, b) => {
        const statsA = statsById[a.id];
        const statsB = statsById[b.id];
        const scoreA =
          (statsA?.loved ? 100 : 0) + (statsA?.plays ?? 0) * 3 + (a.defaultRank ?? 0);
        const scoreB =
          (statsB?.loved ? 100 : 0) + (statsB?.plays ?? 0) * 3 + (b.defaultRank ?? 0);
        return scoreB - scoreA;
      })
      .slice(0, 10);
  }, [allSongs, statsById]);

  const searchResults = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    if (!normalized) return [];
    const tokens = normalized.split(/\s+/).filter(Boolean);
    return allSongs.filter((song) => {
      const haystack = `${song.title} ${song.artist}`.toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }, [allSongs, searchQuery]);

  const queueSongs = useMemo(
    () => queueIds.map((id) => songById.get(id)).filter((s): s is Song => Boolean(s)),
    [queueIds, songById],
  );

  const queueIdSet = useMemo(() => new Set(queueSongs.map((s) => s.id)), [queueSongs]);
  const isQueueFull = queueSongs.length >= MAX_QUEUE;
  const isSearching = searchQuery.trim().length > 0;

  const recordPlay = (songId: string) => {
    setStatsById((prev) => {
      const current = prev[songId] ?? { loved: false, plays: 0 };
      return {
        ...prev,
        [songId]: { ...current, plays: current.plays + 1 },
      };
    });
  };

  const handlePlaySong = (song: Song) => {
    recordPlay(song.id);
    setActiveSong(song);
  };

  const handleToggleLove = (songId: string) => {
    setStatsById((prev) => {
      const current = prev[songId] ?? { loved: false, plays: 0 };
      return {
        ...prev,
        [songId]: { ...current, loved: !current.loved },
      };
    });
  };

  const handleToggleQueue = (song: Song) => {
    if (queueIdSet.has(song.id)) {
      setQueueIds((prev) => prev.filter((id) => id !== song.id));
      return;
    }
    if (queueSongs.length >= MAX_QUEUE) {
      setToast(t.toastQueueFull);
      return;
    }
    setQueueIds((prev) => [...prev, song.id]);
    setToast(t.toastAddedQueue(song.title));
  };

  const handlePlayFromQueue = (song: Song) => {
    setQueueIds((prev) => prev.filter((id) => id !== song.id));
    setIsQueueOpenMobile(false);
    handlePlaySong(song);
  };

  const handlePlayNext = () => {
    const nextSong = queueSongs[0];
    if (!nextSong) return;
    handlePlayFromQueue(nextSong);
  };

  const handleMoveQueueItem = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= queueIds.length) return;
    setQueueIds((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const handleRemoveQueueItem = (songId: string) => {
    setQueueIds((prev) => prev.filter((id) => id !== songId));
  };

  const handleImportSongs = (newSongs: Song[]) => {
    const newIds = new Set(newSongs.map((s) => s.id));
    setHiddenSongIds((prev) => prev.filter((id) => !newIds.has(id)));
    setCustomSongs((prev) => [...newSongs, ...prev]);
    setToast(t.toastImported(newSongs.length));
  };

  const handleRemoveSong = (song: Song) => {
    const isCustom = customSongs.some((s) => s.id === song.id);
    if (isCustom) {
      setCustomSongs((prev) => prev.filter((s) => s.id !== song.id));
    } else {
      setHiddenSongIds((prev) => (prev.includes(song.id) ? prev : [...prev, song.id]));
    }
    setQueueIds((prev) => prev.filter((id) => id !== song.id));
    if (activeSong?.id === song.id) setActiveSong(null);
    setToast(t.toastRemovedSong(song.title));
  };

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  return (
    <div className="app-shell">
      <main className="main-stage">
        <header className="stage-header">
          <div className="header-top">
            <div className="brand-wrap">
              <div className="brand-logo" aria-hidden="true">
                <Mic2 size={22} />
              </div>
              <div>
                <h1 className="brand-title">{t.brand}</h1>
                <p className="brand-subtitle">{t.subtitle}</p>
              </div>
            </div>

            <div className="header-actions">
              {installPrompt && (
                <button
                  type="button"
                  className="pill-btn pill-btn-accent"
                  onClick={handleInstallApp}
                >
                  <Download size={15} />
                  <span>{t.installApp}</span>
                </button>
              )}

              <button
                type="button"
                className="pill-btn"
                onClick={() => setIsImportOpen(true)}
              >
                <PlusCircle size={15} />
                <span>{t.importSongs}</span>
              </button>

              <button
                type="button"
                className="pill-btn"
                onClick={() => setLang((prev) => (prev === 'he' ? 'en' : 'he'))}
              >
                <Globe size={15} />
                <span>{t.langToggle}</span>
              </button>
            </div>
          </div>

          <div className="search-bar">
            <Search size={18} className="search-icon" />
            <input
              type="search"
              className="search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
            />
            {isSearching && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setSearchQuery('')}
                aria-label={t.clearSearch}
                title={t.clearSearch}
              >
                <X size={15} />
              </button>
            )}
          </div>
        </header>

        {isSearching && (
          <section className="section-block" aria-label={t.searchResultsTitle}>
            <div className="section-header">
              <div className="section-title-wrap">
                <div className="section-badge-icon" aria-hidden="true">
                  <Search size={17} />
                </div>
                <h2 className="section-title">{t.searchResultsTitle}</h2>
              </div>
              <span className="section-meta">{t.songsCount(searchResults.length)}</span>
            </div>

            {searchResults.length === 0 ? (
              <div className="empty-state">
                <h3>{t.noResultsTitle}</h3>
                <p>{t.noResultsBody}</p>
                <button
                  type="button"
                  className="pill-btn"
                  onClick={() => setSearchQuery('')}
                >
                  {t.clearSearch}
                </button>
              </div>
            ) : (
              <div className="catalog-grid">
                {searchResults.map((song) => (
                  <SongCard
                    key={song.id}
                    song={song}
                    lang={lang}
                    isLoved={Boolean(statsById[song.id]?.loved)}
                    isQueued={queueIdSet.has(song.id)}
                    isQueueFull={isQueueFull}
                    onPlay={handlePlaySong}
                    onToggleLove={handleToggleLove}
                    onAddToQueue={handleToggleQueue}
                    onRemove={handleRemoveSong}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        <section className="section-block" aria-label={t.mostLovedTitle}>
          <div className="section-header">
            <div className="section-title-wrap">
              <div className="section-badge-icon" aria-hidden="true">
                <Flame size={18} />
              </div>
              <h2 className="section-title">{t.mostLovedTitle}</h2>
            </div>
            <span className="section-meta">{t.mostLovedHint}</span>
          </div>

          <div className="loved-grid">
            {mostLovedSongs.map((song, idx) => (
              <SongCard
                key={song.id}
                song={song}
                lang={lang}
                rank={idx + 1}
                isLoved={Boolean(statsById[song.id]?.loved)}
                isQueued={queueIdSet.has(song.id)}
                isQueueFull={isQueueFull}
                onPlay={handlePlaySong}
                onToggleLove={handleToggleLove}
                onAddToQueue={handleToggleQueue}
                onRemove={handleRemoveSong}
              />
            ))}
          </div>
        </section>

        {!isSearching && (
          <section className="section-block" aria-label={t.allSongsTitle}>
            <div className="section-header">
              <div className="section-title-wrap">
                <div className="section-badge-icon" aria-hidden="true">
                  <Sparkles size={17} />
                </div>
                <h2 className="section-title">{t.allSongsTitle}</h2>
              </div>
              <span className="section-meta">{t.songsCount(allSongs.length)}</span>
            </div>

            <div className="catalog-grid">
              {allSongs.map((song) => (
                <SongCard
                  key={song.id}
                  song={song}
                  lang={lang}
                  isLoved={Boolean(statsById[song.id]?.loved)}
                  isQueued={queueIdSet.has(song.id)}
                  isQueueFull={isQueueFull}
                  onPlay={handlePlaySong}
                  onToggleLove={handleToggleLove}
                  onAddToQueue={handleToggleQueue}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      <UpNextSidebar
        lang={lang}
        queue={queueSongs}
        isOpenMobile={isQueueOpenMobile}
        onCloseMobile={() => setIsQueueOpenMobile(false)}
        onPlayNext={handlePlayNext}
        onPlaySongFromQueue={handlePlayFromQueue}
        onMoveItem={handleMoveQueueItem}
        onRemoveItem={handleRemoveQueueItem}
        onClearQueue={() => setQueueIds([])}
      />

      <div className="mobile-queue-dock">
        <button
          type="button"
          className="dock-open-btn"
          onClick={() => setIsQueueOpenMobile(true)}
        >
          <ListMusic size={18} />
          <span className="dock-badge">{queueSongs.length}/5</span>
          <span className="dock-title">
            {queueSongs[0] ? queueSongs[0].title : t.upNextTitle}
          </span>
        </button>

        <button
          type="button"
          className="dock-play-btn"
          disabled={queueSongs.length === 0}
          onClick={handlePlayNext}
        >
          <Play size={14} fill="currentColor" />
          <span>{t.playNext}</span>
        </button>
      </div>

      <PlayerModal
        song={activeSong}
        lang={lang}
        isLoved={activeSong ? Boolean(statsById[activeSong.id]?.loved) : false}
        hasNextInQueue={queueSongs.length > 0}
        onClose={() => setActiveSong(null)}
        onToggleLove={handleToggleLove}
        onPlayNextFromQueue={handlePlayNext}
      />

      <ImportModal
        isOpen={isImportOpen}
        lang={lang}
        existingIds={existingIds}
        hasCustomSongs={customSongs.length > 0 || hiddenSongIds.length > 0}
        onClose={() => setIsImportOpen(false)}
        onImport={handleImportSongs}
        onResetCustom={() => {
          setCustomSongs([]);
          setHiddenSongIds([]);
        }}
      />

      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
