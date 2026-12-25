import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, ListMusic, LogOut, RefreshCw, UploadCloud } from 'lucide-react';
import { YouTubeMusic } from '../hooks/useYouTubeMusic';
import {
  GoogleToken,
  SCOPE_READ,
  SCOPE_WRITE,
  hasScope,
  isGoogleConfigured,
  loadGis,
  loadSavedToken,
  requestToken,
  revokeToken,
  saveToken,
} from '../utils/googleAuth';
import {
  AuthExpiredError,
  MyChannel,
  MyPlaylist,
  addVideoToPlaylist,
  ensureSyncPlaylist,
  getMyChannel,
  listLikedVideos,
  listMyPlaylists,
  listPlaylistVideos,
  SYNC_PLAYLIST_TITLE,
} from '../utils/youtubeApi';
import { YtItem } from '../utils/youtube';

interface Props {
  yt: YouTubeMusic;
  isNight: boolean;
  primaryText: string;
  mutedText: string;
  accentCol: string;
  borderCol: string;
  onUserInteract: () => void;
}

type GisApi = Awaited<ReturnType<typeof loadGis>>;

const GUEST_KEY = 'moling.yt.guest.v1';
const PRIVACY_URL = `${import.meta.env.BASE_URL}privacy.html`;

export const YouTubeAccount: React.FC<Props> = ({
  yt,
  isNight,
  primaryText,
  mutedText,
  accentCol,
  borderCol,
  onUserInteract,
}) => {
  const [gis, setGis] = useState<GisApi | null>(null);
  const [token, setToken] = useState<GoogleToken | null>(() => loadSavedToken());
  const [channel, setChannel] = useState<MyChannel | null>(null);
  const [playlists, setPlaylists] = useState<MyPlaylist[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [askWrite, setAskWrite] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const tokenRef = useRef(token);
  const [guest, setGuest] = useState<boolean>(() => {
    try {
      return localStorage.getItem(GUEST_KEY) === '1';
    } catch {
      return false;
    }
  });
  const setGuestMode = (on: boolean) => {
    setGuest(on);
    try {
      if (on) localStorage.setItem(GUEST_KEY, '1');
      else localStorage.removeItem(GUEST_KEY);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    tokenRef.current = token;
    saveToken(token);
  }, [token]);

  // 先把 Google 登入元件載好，按按鈕時才能立刻跳出授權視窗
  useEffect(() => {
    if (!isGoogleConfigured()) return;
    loadGis().then(setGis).catch(() => setError('Google 登入元件載入失敗，請檢查網路'));
  }, []);

  const handleErr = useCallback((e: unknown) => {
    if (e instanceof AuthExpiredError) {
      setToken(null);
      setChannel(null);
      setPlaylists([]);
      setError('登入已過期，請再登入一次');
      return;
    }
    setError(e instanceof Error ? e.message : '發生錯誤');
  }, []);

  const loadAccount = useCallback(async (t: GoogleToken) => {
    setBusy('讀取你的 YouTube…');
    setError(null);
    try {
      const [ch, pls] = await Promise.all([getMyChannel(t), listMyPlaylists(t)]);
      setChannel(ch);
      setPlaylists(pls);
    } catch (e) {
      handleErr(e);
    } finally {
      setBusy(null);
    }
  }, [handleErr]);

  useEffect(() => {
    if (token && !channel && !busy) void loadAccount(token);
    // 只在第一次拿到權杖時讀取
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  if (!isGoogleConfigured()) return null;

  const signIn = () => {
    onUserInteract();
    if (!gis) {
      setError('登入元件還在載入，請過一兩秒再按一次');
      return;
    }
    setError(null);
    requestToken(gis, SCOPE_READ)
      .then((t) => {
        setGuestMode(false);
        setToken(t);
        void loadAccount(t);
      })
      .catch((e) => setError(e instanceof Error ? e.message : '登入失敗'));
  };

  const signOut = () => {
    revokeToken(tokenRef.current);
    setToken(null);
    setChannel(null);
    setPlaylists([]);
    setSyncMsg(null);
    setAskWrite(false);
  };

  const playRemote = async (id: string, title: string, kind: 'liked' | 'playlist') => {
    const t = tokenRef.current;
    if (!t) return;
    onUserInteract();
    setBusy(`載入「${title}」…`);
    setError(null);
    try {
      const vids = kind === 'liked' ? await listLikedVideos(t) : await listPlaylistVideos(t, id);
      if (vids.length === 0) {
        setError('這個清單裡沒有能播放的影片');
        return;
      }
      const item: YtItem = {
        key: `yt:${id}`,
        kind: 'playlist',
        videoIds: vids.map((v) => v.videoId),
        startVideoId: vids[0].videoId,
        title,
        addedAt: Date.now(),
      };
      yt.playItem(item, [item]);
    } catch (e) {
      handleErr(e);
    } finally {
      setBusy(null);
    }
  };

  const runSync = async (t: GoogleToken) => {
    setBusy('同步收藏中…');
    setError(null);
    setSyncMsg(null);
    try {
      const plId = await ensureSyncPlaylist(t);
      const remote = await listPlaylistVideos(t, plId, 500);
      const remoteIds = new Set(remote.map((r) => r.videoId));
      const localVideos = yt.favorites.filter((f) => f.kind === 'video' && f.videoId && !f.blocked);
      const toUpload = localVideos.filter((f) => !remoteIds.has(f.videoId!));
      let uploaded = 0;
      for (const f of toUpload) {
        await addVideoToPlaylist(t, plId, f.videoId!);
        uploaded++;
      }
      let pulled = 0;
      for (const r of remote) {
        if (yt.addVideo(r.videoId, r.title)) pulled++;
      }
      const lists = yt.favorites.filter((f) => f.kind === 'playlist').length;
      setSyncMsg(
        `已同步：存到 YouTube ${uploaded} 首，從 YouTube 帶回 ${pulled} 首。` +
          (lists > 0 ? ` 收藏裡的 ${lists} 個播放清單沒辦法放進清單，只留在這台裝置。` : '')
      );
      // 更新清單數量
      setPlaylists(await listMyPlaylists(t));
    } catch (e) {
      handleErr(e);
    } finally {
      setBusy(null);
    }
  };

  const startSync = () => {
    onUserInteract();
    const t = tokenRef.current;
    if (!t) return;
    if (hasScope(t, SCOPE_WRITE)) {
      void runSync(t);
      return;
    }
    setAskWrite(true);
  };

  const grantWriteAndSync = () => {
    onUserInteract();
    if (!gis) return;
    setAskWrite(false);
    requestToken(gis, `${SCOPE_READ} ${SCOPE_WRITE}`)
      .then((t) => {
        if (!hasScope(t, SCOPE_WRITE)) {
          setToken(t);
          setError('沒有拿到同步權限，收藏還是只存在這台裝置');
          return;
        }
        setToken(t);
        void runSync(t);
      })
      .catch((e) => setError(e instanceof Error ? e.message : '授權失敗'));
  };

  const panelBg = isNight ? 'rgba(31, 30, 28, 0.42)' : 'rgba(245, 239, 224, 0.65)';
  const chip =
    'inline-flex items-center gap-1.5 px-2.5 min-h-[32px] rounded-lg text-xs cursor-pointer border whitespace-nowrap transition-opacity hover:opacity-85 disabled:opacity-40';

  if (!token && guest) {
    return (
      <div className="rounded-xl border px-3 py-2 flex items-center justify-between gap-2" style={{ borderColor: borderCol, backgroundColor: panelBg }}>
        <span className="text-[11px]" style={{ color: mutedText }}>
          訪客模式：貼上 YouTube 連結就能播，收藏存在這台裝置
        </span>
        <button type="button" onClick={signIn} className={chip} style={{ borderColor: accentCol, color: accentCol }}>
          <span className="font-display font-semibold">G</span>
          改用 Google 登入
        </button>
        {error && <span className="text-[11px]" style={{ color: '#9D2933' }}>{error}</span>}
      </div>
    );
  }

  if (!token) {
    return (
      <div className="rounded-xl border px-3 py-2.5 flex flex-col gap-2" style={{ borderColor: borderCol, backgroundColor: panelBg }}>
        <span className="text-xs" style={{ color: primaryText }}>
          要怎麼聽歌？
        </span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              onUserInteract();
              setGuestMode(true);
            }}
            className={`${chip} justify-center`}
            style={{ borderColor: borderCol, color: primaryText }}
          >
            訪客進入（不登入）
          </button>
          <button
            type="button"
            onClick={signIn}
            className={`${chip} justify-center`}
            style={{ borderColor: accentCol, color: accentCol }}
          >
            <span className="font-display font-semibold">G</span>
            用 Google 帳號登入
          </button>
        </div>
        <span className="text-[11px]" style={{ color: mutedText }}>
          登入後可播你自己 YT 的播放清單和喜歡的影片，只讀取、不改動。這個作品沒有送 Google 審核，登入時會看到「Google 尚未驗證這個應用程式」，按「進階」再按「前往墨靈小築」就能繼續。
          <a href={PRIVACY_URL} target="_blank" rel="noopener" className="underline ml-1" style={{ color: accentCol }}>
            隱私權說明
          </a>
        </span>
        {error && <span className="text-[11px]" style={{ color: '#9D2933' }}>{error}</span>}
      </div>
    );
  }

  return (
    <div className="rounded-xl border px-3 py-2.5 flex flex-col gap-2" style={{ borderColor: borderCol, backgroundColor: panelBg }}>
      <div className="flex items-center gap-2 min-w-0">
        {channel?.thumbnail ? (
          <img src={channel.thumbnail} alt="" referrerPolicy="no-referrer" className="w-6 h-6 rounded-full shrink-0" />
        ) : (
          <span className="w-6 h-6 rounded-full shrink-0" style={{ backgroundColor: borderCol }} />
        )}
        <span className="text-xs truncate flex-1" style={{ color: primaryText }}>
          {channel ? `${channel.title} 的 YouTube` : '已登入'}
        </span>
        <button
          type="button"
          onClick={() => token && void loadAccount(token)}
          aria-label="重新讀取清單"
          title="重新讀取清單"
          className="w-7 h-7 flex items-center justify-center rounded-md cursor-pointer"
          style={{ color: mutedText }}
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={signOut}
          aria-label="登出 Google"
          title="登出"
          className="w-7 h-7 flex items-center justify-center rounded-md cursor-pointer"
          style={{ color: mutedText }}
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto ink-scroll pb-1">
        <button
          type="button"
          disabled={!!busy}
          onClick={() => void playRemote('liked', '喜歡的影片', 'liked')}
          className={chip}
          style={{ borderColor: borderCol, color: yt.currentKey === 'yt:liked' ? accentCol : primaryText }}
        >
          <Heart className="w-3.5 h-3.5" />
          喜歡的影片
        </button>
        {playlists.map((p) => (
          <button
            key={p.id}
            type="button"
            disabled={!!busy || p.count === 0}
            onClick={() => void playRemote(p.id, p.title, 'playlist')}
            className={chip}
            style={{ borderColor: borderCol, color: yt.currentKey === `yt:${p.id}` ? accentCol : primaryText }}
            title={`${p.title}（${p.count} 首）`}
          >
            <ListMusic className="w-3.5 h-3.5" />
            <span className="max-w-[9rem] truncate">{p.title}</span>
            <span style={{ color: mutedText }}>{p.count}</span>
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px]" style={{ color: mutedText }}>
          收藏想換裝置也能用？同步到你 YT 的私人清單「{SYNC_PLAYLIST_TITLE}」
        </span>
        <button
          type="button"
          disabled={!!busy}
          onClick={startSync}
          className={chip}
          style={{ borderColor: borderCol, color: accentCol }}
        >
          <UploadCloud className="w-3.5 h-3.5" />
          同步收藏
        </button>
      </div>

      {askWrite && (
        <div className="rounded-lg border px-2.5 py-2 text-[11px] space-y-1.5" style={{ borderColor: '#C9A45C', color: primaryText }}>
          <p>
            同步需要 Google 的「管理你的 YouTube 帳號」權限。墨靈小築只會建立一個私人清單「{SYNC_PLAYLIST_TITLE}」並把收藏加進去，
            但這個權限本身範圍較大，不想給就繼續只用這台裝置的收藏。
          </p>
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => setAskWrite(false)} className={chip} style={{ borderColor: borderCol, color: mutedText }}>
              先不要
            </button>
            <button type="button" onClick={grantWriteAndSync} className={chip} style={{ borderColor: accentCol, color: accentCol }}>
              了解，繼續授權
            </button>
          </div>
        </div>
      )}

      {(busy || error || syncMsg) && (
        <span className="text-[11px]" style={{ color: error ? '#9D2933' : mutedText }} aria-live="polite">
          {busy ?? error ?? syncMsg}
        </span>
      )}
    </div>
  );
};
