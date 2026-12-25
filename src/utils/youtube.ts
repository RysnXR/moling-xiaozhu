// YouTube 嵌入播放器相關工具：網址解析、收藏夾（localStorage）、IFrame API 載入。
// 只用 YouTube 官方 IFrame Player，不下載也不轉存任何影音。

export type YtItemKind = 'video' | 'playlist';

export interface YtItem {
  /** 唯一鍵：v:影片ID 或 p:清單ID */
  key: string;
  kind: YtItemKind;
  videoId?: string;
  listId?: string;
  /** 臨時清單（例如登入後讀到的「喜歡的影片」），只播放不存進收藏 */
  videoIds?: string[];
  /** 從清單網址貼上時，指定從哪首開始 */
  startVideoId?: string;
  title: string;
  /** 標題是否還是暫定（等播放器回報真正的標題） */
  placeholderTitle?: boolean;
  /** 版權方不允許嵌入或已下架 */
  blocked?: boolean;
  addedAt: number;
}

const FAV_KEY = 'moling.yt.favorites.v1';
const SOURCE_KEY = 'moling.music.source.v1';

const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const LIST_ID_RE = /^[A-Za-z0-9_-]{10,64}$/;

export type ParseResult =
  | { ok: true; item: YtItem }
  | { ok: false; reason: string };

/** 解析使用者貼上的 YouTube 影片或播放清單網址（也接受 11 碼影片 ID）。 */
export function parseYouTubeInput(raw: string): ParseResult {
  const text = raw.trim();
  if (!text) return { ok: false, reason: '請先貼上 YouTube 網址' };

  if (VIDEO_ID_RE.test(text)) {
    return { ok: true, item: makeVideoItem(text) };
  }

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return { ok: false, reason: '看不懂這個網址，請貼 YouTube 影片或播放清單的連結' };
  }

  const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '').toLowerCase();
  const isYoutube =
    host === 'youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com' ||
    host === 'youtu.be';
  if (!isYoutube) {
    return { ok: false, reason: '目前只支援 YouTube 的連結' };
  }

  let videoId: string | null = null;
  if (host === 'youtu.be') {
    videoId = url.pathname.split('/').filter(Boolean)[0] ?? null;
  } else {
    videoId = url.searchParams.get('v');
    if (!videoId) {
      const m = url.pathname.match(/^\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})/);
      if (m) videoId = m[1];
    }
  }
  if (videoId && !VIDEO_ID_RE.test(videoId)) videoId = null;

  const listId = url.searchParams.get('list');
  const validList = listId && LIST_ID_RE.test(listId) ? listId : null;
  // RD 開頭是 YouTube 自動產生的「合輯」，嵌入播放器常無法播放，改存單曲
  const isMix = !!validList && validList.startsWith('RD');

  if (validList && !isMix) {
    return {
      ok: true,
      item: {
        key: `p:${validList}`,
        kind: 'playlist',
        listId: validList,
        startVideoId: videoId ?? undefined,
        title: '播放清單',
        placeholderTitle: true,
        addedAt: Date.now(),
      },
    };
  }
  if (videoId) return { ok: true, item: makeVideoItem(videoId) };

  return { ok: false, reason: '這個連結裡找不到影片或播放清單' };
}

export function makeVideoItem(videoId: string, title?: string): YtItem {
  return {
    key: `v:${videoId}`,
    kind: 'video',
    videoId,
    title: title ?? '讀取標題中…',
    placeholderTitle: !title,
    addedAt: Date.now(),
  };
}

export function ytThumb(item: YtItem): string | null {
  const id = item.videoId ?? item.startVideoId;
  return id ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : null;
}

export function ytWatchUrl(item: YtItem, currentVideoId?: string | null): string {
  if (item.kind === 'playlist' && item.listId) {
    const v = currentVideoId ?? item.startVideoId;
    return v
      ? `https://www.youtube.com/watch?v=${v}&list=${item.listId}`
      : `https://www.youtube.com/playlist?list=${item.listId}`;
  }
  return `https://www.youtube.com/watch?v=${item.videoId ?? currentVideoId ?? ''}`;
}

export function loadFavorites(): YtItem[] {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter(
      (x): x is YtItem =>
        x && typeof x.key === 'string' && (x.kind === 'video' || x.kind === 'playlist')
    );
  } catch {
    return [];
  }
}

export function saveFavorites(list: YtItem[]): void {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(list));
  } catch {
    // 儲存空間滿或被停用時略過
  }
}

export type MusicSource = 'yt' | 'local';

export function loadMusicSource(): MusicSource {
  try {
    return localStorage.getItem(SOURCE_KEY) === 'local' ? 'local' : 'yt';
  } catch {
    return 'yt';
  }
}

export function saveMusicSource(s: MusicSource): void {
  try {
    localStorage.setItem(SOURCE_KEY, s);
  } catch {
    // ignore
  }
}

// ---- IFrame API ----

export interface YTPlayer {
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  loadVideoById(videoId: string): void;
  cueVideoById(videoId: string): void;
  loadPlaylist(arg: { list: string; listType: 'playlist'; index?: number } | string[], index?: number): void;
  cuePlaylist(arg: { list: string; listType: 'playlist'; index?: number } | string[], index?: number): void;
  nextVideo(): void;
  previousVideo(): void;
  playVideoAt(index: number): void;
  getPlaylist(): string[] | null;
  getPlaylistIndex(): number;
  setVolume(v: number): void;
  mute(): void;
  unMute(): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  getVideoData(): { video_id?: string; title?: string; author?: string };
  setShuffle(on: boolean): void;
  setLoop(on: boolean): void;
  destroy(): void;
}

interface YTNamespace {
  Player: new (
    el: HTMLElement | string,
    opts: {
      width?: string | number;
      height?: string | number;
      videoId?: string;
      host?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YTPlayer }) => void;
        onStateChange?: (e: { data: number; target: YTPlayer }) => void;
        onError?: (e: { data: number; target: YTPlayer }) => void;
      };
    }
  ) => YTPlayer;
  PlayerState: { UNSTARTED: -1; ENDED: 0; PLAYING: 1; PAUSED: 2; BUFFERING: 3; CUED: 5 };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;

export function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      if (window.YT) resolve(window.YT);
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = () => {
      apiPromise = null;
      reject(new Error('YouTube 播放器載入失敗'));
    };
    document.head.appendChild(s);
  });
  return apiPromise;
}

/** 把 IFrame 錯誤碼轉成看得懂的中文 */
export function ytErrorText(code: number): string {
  switch (code) {
    case 101:
    case 150:
    case 153:
      return '這首的版權方不允許在其他網站播放，只能到 YouTube 聽';
    case 100:
      return '這部影片已被刪除或設為私人';
    case 2:
      return '影片網址有誤，請重新貼一次';
    case 5:
      return '這部影片無法在瀏覽器播放器中播放';
    default:
      return `YouTube 播放器發生錯誤（代碼 ${code}）`;
  }
}
