import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioSettings } from '../types';
import {
  YTPlayer,
  YtItem,
  loadFavorites,
  makeVideoItem,
  loadYouTubeApi,
  parseYouTubeInput,
  saveFavorites,
  ytErrorText,
} from '../utils/youtube';

const ENDED = 0;
const PLAYING = 1;
const PAUSED = 2;
const CUED = 5;

interface Options {
  audioSettings: AudioSettings;
  /** 只有目前音源是 YouTube 時才回報播放狀態給外層 */
  active: boolean;
  onPlayingChange: (playing: boolean) => void;
}

export interface YouTubeMusic {
  favorites: YtItem[];
  currentKey: string | null;
  currentItem: YtItem | null;
  nowTitle: string | null;
  nowVideoId: string | null;
  isPlaying: boolean;
  isReady: boolean;
  currentTime: number;
  duration: number;
  errorMsg: string | null;
  notice: string | null;
  containerRef: React.RefObject<HTMLDivElement | null>;
  addFromInput: (raw: string) => { ok: boolean; message: string };
  removeFavorite: (key: string) => void;
  moveFavorite: (from: number, to: number) => void;
  playItem: (item: YtItem, queue?: YtItem[]) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (t: number) => void;
  pause: () => void;
  clearError: () => void;
  /** 登入後同步時用：整批換掉收藏 */
  replaceFavorites: (list: YtItem[]) => void;
  /** 收藏一首影片（已存在就略過），回傳是否新增 */
  addVideo: (videoId: string, title?: string) => boolean;
  showNotice: (msg: string) => void;
}

export function useYouTubeMusic({ audioSettings, active, onPlayingChange }: Options): YouTubeMusic {
  const [favorites, setFavorites] = useState<YtItem[]>(() => loadFavorites());
  const [currentKey, setCurrentKey] = useState<string | null>(null);
  const [currentItem, setCurrentItem] = useState<YtItem | null>(null);
  const [nowTitle, setNowTitle] = useState<string | null>(null);
  const [nowVideoId, setNowVideoId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const creatingRef = useRef<Promise<YTPlayer> | null>(null);
  const favoritesRef = useRef(favorites);
  const queueRef = useRef<YtItem[]>([]);
  const currentRef = useRef<YtItem | null>(null);
  const settingsRef = useRef(audioSettings);
  const activeRef = useRef(active);
  const onPlayingRef = useRef(onPlayingChange);
  const skipTimerRef = useRef<number | null>(null);
  const endedTimerRef = useRef<number | null>(null);

  useEffect(() => { favoritesRef.current = favorites; saveFavorites(favorites); }, [favorites]);
  useEffect(() => { settingsRef.current = audioSettings; }, [audioSettings]);
  useEffect(() => { onPlayingRef.current = onPlayingChange; }, [onPlayingChange]);
  useEffect(() => {
    activeRef.current = active;
    if (!active && playerRef.current) {
      try { playerRef.current.pauseVideo(); } catch { /* ignore */ }
    }
  }, [active]);

  const applyVolume = useCallback((p: YTPlayer | null) => {
    if (!p) return;
    const s = settingsRef.current;
    try {
      p.setVolume(Math.round(s.musicVolume * 100));
      if (s.masterMuted || s.musicVolume === 0) p.mute();
      else p.unMute();
    } catch { /* player not ready */ }
  }, []);

  useEffect(() => {
    applyVolume(playerRef.current);
  }, [audioSettings.musicVolume, audioSettings.masterMuted, applyVolume]);

  const clearTimers = () => {
    if (skipTimerRef.current) { window.clearTimeout(skipTimerRef.current); skipTimerRef.current = null; }
    if (endedTimerRef.current) { window.clearTimeout(endedTimerRef.current); endedTimerRef.current = null; }
  };

  const setPlaying = (v: boolean) => {
    setIsPlaying(v);
    if (activeRef.current || !v) onPlayingRef.current(v);
  };

  // ---- 佇列移動（前後首） ----
  const pickNeighbor = useCallback((dir: 1 | -1, fromEnded: boolean): YtItem | null => {
    const queue = queueRef.current.filter((q) => !q.blocked || q.key === currentRef.current?.key);
    if (queue.length === 0) return null;
    const idx = queue.findIndex((q) => q.key === currentRef.current?.key);
    const s = settingsRef.current;
    if (s.shuffle && queue.length > 1 && dir === 1) {
      let n = idx;
      while (n === idx) n = Math.floor(Math.random() * queue.length);
      return queue[n];
    }
    let n = idx + dir;
    if (n >= queue.length) {
      if (fromEnded && s.repeatMode === 'off') return null;
      n = 0;
    }
    if (n < 0) n = queue.length - 1;
    const target = queue[n];
    if (target.key === currentRef.current?.key && queue.length === 1 && !fromEnded) return target;
    return target;
  }, []);

  const loadIntoPlayer = useCallback((p: YTPlayer, item: YtItem, autoplay: boolean) => {
    clearTimers();
    setErrorMsg(null);
    setCurrentTime(0);
    setDuration(0);
    if (item.kind === 'video' && item.videoId) {
      if (autoplay) p.loadVideoById(item.videoId);
      else p.cueVideoById(item.videoId);
    } else if (item.videoIds && item.videoIds.length > 0) {
      if (autoplay) p.loadPlaylist(item.videoIds, 0);
      else p.cuePlaylist(item.videoIds, 0);
    } else if (item.listId) {
      const arg = { list: item.listId, listType: 'playlist' as const, index: 0 };
      if (autoplay) p.loadPlaylist(arg);
      else p.cuePlaylist(arg);
    }
  }, []);

  const goTo = useCallback((item: YtItem | null) => {
    const p = playerRef.current;
    if (!item || !p) {
      setPlaying(false);
      return;
    }
    currentRef.current = item;
    setCurrentKey(item.key);
    setCurrentItem(item);
    loadIntoPlayer(p, item, true);
  }, [loadIntoPlayer]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleEnded = useCallback(() => {
    const p = playerRef.current;
    const cur = currentRef.current;
    if (!p || !cur) return;
    const s = settingsRef.current;
    if (s.repeatMode === 'one') {
      p.seekTo(0, true);
      p.playVideo();
      return;
    }
    const isList = cur.kind === 'playlist';
    if (isList) {
      const list = p.getPlaylist() ?? [];
      const i = p.getPlaylistIndex();
      if (list.length > 0 && i >= 0 && i < list.length - 1) {
        // 清單通常會自動接下一首；若 1.5 秒後還停著就幫它切
        endedTimerRef.current = window.setTimeout(() => {
          try {
            if (p.getPlayerState() === ENDED) p.nextVideo();
          } catch { /* ignore */ }
        }, 1500);
        return;
      }
    }
    goTo(pickNeighbor(1, true));
  }, [goTo, pickNeighbor]);

  const handleError = useCallback((code: number) => {
    const p = playerRef.current;
    const cur = currentRef.current;
    setErrorMsg(ytErrorText(code));
    setPlaying(false);
    if (!p || !cur) return;
    const embedBlocked = code === 101 || code === 150 || code === 153 || code === 100;
    if (cur.kind === 'video' && embedBlocked) {
      const mark = (f: YtItem): YtItem =>
        f.key === cur.key
          ? { ...f, blocked: true, ...(f.placeholderTitle ? { title: '無法在這裡播放的影片', placeholderTitle: false } : {}) }
          : f;
      setFavorites((prev) => prev.map(mark));
      queueRef.current = queueRef.current.map(mark);
      currentRef.current = mark(cur);
      setCurrentItem(currentRef.current);
    }
    // 自動跳下一首（清單內就跳清單的下一首）
    const isList = cur.kind === 'playlist';
    skipTimerRef.current = window.setTimeout(() => {
      try {
        if (isList) {
          const list = p.getPlaylist() ?? [];
          const i = p.getPlaylistIndex();
          if (i >= 0 && i < list.length - 1) {
            p.nextVideo();
            return;
          }
        }
        const nxt = pickNeighbor(1, true);
        if (nxt && nxt.key !== cur.key) goTo(nxt);
      } catch { /* ignore */ }
    }, 2800);
  }, [goTo, pickNeighbor]); // eslint-disable-line react-hooks/exhaustive-deps

  const handlersRef = useRef({ handleEnded, handleError });
  useEffect(() => { handlersRef.current = { handleEnded, handleError }; }, [handleEnded, handleError]);

  const ensurePlayer = useCallback((): Promise<YTPlayer> => {
    if (playerRef.current) return Promise.resolve(playerRef.current);
    if (creatingRef.current) return creatingRef.current;
    creatingRef.current = loadYouTubeApi().then(
      (YT) =>
        new Promise<YTPlayer>((resolve, reject) => {
          const host = containerRef.current;
          if (!host) {
            creatingRef.current = null;
            reject(new Error('no host'));
            return;
          }
          host.innerHTML = '';
          const mount = document.createElement('div');
          host.appendChild(mount);
          // eslint-disable-next-line no-new
          new YT.Player(mount, {
            width: '100%',
            height: '100%',
            playerVars: {
              playsinline: 1,
              rel: 0,
              modestbranding: 1,
              origin: window.location.origin,
            },
            events: {
              onReady: (e) => {
                playerRef.current = e.target;
                applyVolume(e.target);
                setIsReady(true);
                resolve(e.target);
              },
              onStateChange: (e) => {
                const p = e.target;
                if (e.data === PLAYING) {
                  setPlaying(true);
                  setErrorMsg(null);
                  try {
                    const d = p.getVideoData();
                    const vid = d.video_id ?? null;
                    setNowVideoId(vid);
                    if (d.title) {
                      setNowTitle(d.title);
                      const cur = currentRef.current;
                      if (cur && cur.placeholderTitle) {
                        const title = cur.kind === 'playlist' ? `清單・${d.title}` : d.title;
                        const patched = { ...cur, title, placeholderTitle: false };
                        currentRef.current = patched;
                        setCurrentItem(patched);
                        setFavorites((prev) => prev.map((f) => (f.key === cur.key ? patched : f)));
                        queueRef.current = queueRef.current.map((q) => (q.key === cur.key ? patched : q));
                      }
                    }
                    const dur = p.getDuration();
                    if (dur > 0) setDuration(dur);
                  } catch { /* ignore */ }
                } else if (e.data === PAUSED || e.data === CUED) {
                  setPlaying(false);
                } else if (e.data === ENDED) {
                  setPlaying(false);
                  handlersRef.current.handleEnded();
                }
              },
              onError: (e) => handlersRef.current.handleError(e.data),
            },
          });
        })
    );
    creatingRef.current.catch(() => {
      creatingRef.current = null;
      setErrorMsg('YouTube 播放器載入失敗，請檢查網路後再試');
    });
    return creatingRef.current;
  }, [applyVolume]); // eslint-disable-line react-hooks/exhaustive-deps

  // 播放中每 0.5 秒更新進度
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      const p = playerRef.current;
      if (!p) return;
      try {
        setCurrentTime(p.getCurrentTime());
        const d = p.getDuration();
        if (d > 0) setDuration(d);
      } catch { /* ignore */ }
    }, 500);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  useEffect(() => () => {
    clearTimers();
    try { playerRef.current?.destroy(); } catch { /* ignore */ }
  }, []);

  const playItem = useCallback((item: YtItem, queue?: YtItem[]) => {
    queueRef.current = queue ?? favoritesRef.current;
    currentRef.current = item;
    setCurrentKey(item.key);
    setCurrentItem(item);
    setNowTitle(item.placeholderTitle ? null : item.title);
    setNowVideoId(item.videoId ?? item.startVideoId ?? null);
    ensurePlayer()
      .then((p) => loadIntoPlayer(p, item, true))
      .catch(() => { /* error already shown */ });
  }, [ensurePlayer, loadIntoPlayer]);

  const toggle = useCallback(() => {
    const p = playerRef.current;
    if (isPlaying && p) {
      p.pauseVideo();
      return;
    }
    if (p && currentRef.current) {
      const st = p.getPlayerState();
      if (st === PAUSED || st === CUED) {
        p.playVideo();
        return;
      }
      loadIntoPlayer(p, currentRef.current, true);
      return;
    }
    const first = favoritesRef.current.find((f) => !f.blocked) ?? favoritesRef.current[0];
    if (first) playItem(first);
  }, [isPlaying, loadIntoPlayer, playItem]);

  const next = useCallback(() => {
    const p = playerRef.current;
    const cur = currentRef.current;
    if (!p || !cur) {
      toggle();
      return;
    }
    if (cur.kind === 'playlist') {
      const list = p.getPlaylist() ?? [];
      const i = p.getPlaylistIndex();
      if (i >= 0 && i < list.length - 1) {
        p.nextVideo();
        return;
      }
    }
    goTo(pickNeighbor(1, false));
  }, [goTo, pickNeighbor, toggle]);

  const prev = useCallback(() => {
    const p = playerRef.current;
    const cur = currentRef.current;
    if (!p || !cur) return;
    if (p.getCurrentTime() > 3) {
      p.seekTo(0, true);
      return;
    }
    if (cur.kind === 'playlist' && p.getPlaylistIndex() > 0) {
      p.previousVideo();
      return;
    }
    goTo(pickNeighbor(-1, false));
  }, [goTo, pickNeighbor]);

  const seek = useCallback((t: number) => {
    const p = playerRef.current;
    if (!p) return;
    p.seekTo(t, true);
    setCurrentTime(t);
  }, []);

  const pause = useCallback(() => {
    try { playerRef.current?.pauseVideo(); } catch { /* ignore */ }
  }, []);

  const addFromInput = useCallback((raw: string) => {
    const res = parseYouTubeInput(raw);
    if (!res.ok) return { ok: false, message: res.reason };
    const exists = favoritesRef.current.find((f) => f.key === res.item.key);
    if (exists) {
      playItem(exists);
      return { ok: true, message: '收藏裡已經有這首，直接幫你播放' };
    }
    const nextList = [...favoritesRef.current, res.item];
    favoritesRef.current = nextList;
    setFavorites(nextList);
    playItem(res.item, nextList);
    return { ok: true, message: res.item.kind === 'playlist' ? '已收藏這個播放清單' : '已收藏，開始播放' };
  }, [playItem]);

  const removeFavorite = useCallback((key: string) => {
    setFavorites((prevList) => prevList.filter((f) => f.key !== key));
    queueRef.current = queueRef.current.filter((q) => q.key !== key);
    if (currentRef.current?.key === key) {
      try { playerRef.current?.stopVideo(); } catch { /* ignore */ }
      currentRef.current = null;
      setCurrentKey(null);
      setCurrentItem(null);
      setNowTitle(null);
      setPlaying(false);
      setCurrentTime(0);
      setDuration(0);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const moveFavorite = useCallback((from: number, to: number) => {
    setFavorites((prevList) => {
      const nextList = [...prevList];
      const [m] = nextList.splice(from, 1);
      nextList.splice(to, 0, m);
      if (queueRef.current === prevList || queueRef.current.length === prevList.length) {
        queueRef.current = nextList;
      }
      return nextList;
    });
  }, []);

  const replaceFavorites = useCallback((list: YtItem[]) => {
    favoritesRef.current = list;
    setFavorites(list);
  }, []);

  const addVideo = useCallback((videoId: string, title?: string) => {
    const key = `v:${videoId}`;
    if (favoritesRef.current.some((f) => f.key === key)) return false;
    const item = makeVideoItem(videoId, title);
    const nextList = [...favoritesRef.current, item];
    favoritesRef.current = nextList;
    setFavorites(nextList);
    return true;
  }, []);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((n) => (n === msg ? null : n)), 2600);
  }, []);

  const addWithNotice = useCallback((raw: string) => {
    const r = addFromInput(raw);
    if (r.ok) showNotice(r.message);
    return r;
  }, [addFromInput, showNotice]);

  return {
    favorites,
    currentKey,
    currentItem,
    nowTitle,
    nowVideoId,
    isPlaying,
    isReady,
    currentTime,
    duration,
    errorMsg,
    notice,
    containerRef,
    addFromInput: addWithNotice,
    removeFavorite,
    moveFavorite,
    playItem,
    toggle,
    next,
    prev,
    seek,
    pause,
    clearError: () => setErrorMsg(null),
    replaceFavorites,
    addVideo,
    showNotice,
  };
}
