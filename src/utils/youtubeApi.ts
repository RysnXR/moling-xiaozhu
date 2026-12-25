// YouTube Data API v3：讀自己的清單、喜歡的影片，以及把收藏同步到一個私人清單。
import { GoogleToken } from './googleAuth';

const API = 'https://www.googleapis.com/youtube/v3';
export const SYNC_PLAYLIST_TITLE = '墨靈小築收藏';

export class AuthExpiredError extends Error {}

async function call<T>(token: GoogleToken, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token.accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (res.status === 401) throw new AuthExpiredError('登入已過期，請重新登入');
  if (!res.ok) {
    let msg = `YouTube 回應錯誤（${res.status}）`;
    try {
      const j = await res.json();
      const reason = j?.error?.errors?.[0]?.reason as string | undefined;
      if (reason === 'quotaExceeded') msg = '今天的 YouTube 查詢額度用完了，明天再試';
      else if (reason === 'insufficientPermissions') msg = '權限不足，請重新授權';
      else if (j?.error?.message) msg = j.error.message;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export interface MyChannel {
  title: string;
  thumbnail?: string;
}

export interface MyPlaylist {
  id: string;
  title: string;
  count: number;
  thumbnail?: string;
}

export interface VideoBrief {
  videoId: string;
  title: string;
}

interface Thumbs { default?: { url: string }; medium?: { url: string } }

export async function getMyChannel(token: GoogleToken): Promise<MyChannel | null> {
  const j = await call<{ items?: { snippet: { title: string; thumbnails?: Thumbs } }[] }>(
    token,
    'channels?part=snippet&mine=true'
  );
  const it = j.items?.[0];
  if (!it) return null;
  return { title: it.snippet.title, thumbnail: it.snippet.thumbnails?.default?.url };
}

export async function listMyPlaylists(token: GoogleToken): Promise<MyPlaylist[]> {
  const out: MyPlaylist[] = [];
  let pageToken = '';
  for (let i = 0; i < 4; i++) {
    const j = await call<{
      nextPageToken?: string;
      items?: { id: string; snippet: { title: string; thumbnails?: Thumbs }; contentDetails: { itemCount: number } }[];
    }>(token, `playlists?part=snippet,contentDetails&mine=true&maxResults=50${pageToken ? `&pageToken=${pageToken}` : ''}`);
    for (const p of j.items ?? []) {
      out.push({
        id: p.id,
        title: p.snippet.title,
        count: p.contentDetails.itemCount,
        thumbnail: p.snippet.thumbnails?.medium?.url ?? p.snippet.thumbnails?.default?.url,
      });
    }
    if (!j.nextPageToken) break;
    pageToken = j.nextPageToken;
  }
  return out;
}

export async function listPlaylistVideos(token: GoogleToken, playlistId: string, max = 200): Promise<VideoBrief[]> {
  const out: VideoBrief[] = [];
  let pageToken = '';
  while (out.length < max) {
    const j = await call<{
      nextPageToken?: string;
      items?: { snippet: { title: string; resourceId?: { videoId?: string } } }[];
    }>(token, `playlistItems?part=snippet&playlistId=${encodeURIComponent(playlistId)}&maxResults=50${pageToken ? `&pageToken=${pageToken}` : ''}`);
    for (const it of j.items ?? []) {
      const vid = it.snippet.resourceId?.videoId;
      // 已刪除或私人影片的標題會是 Deleted video / Private video，略過
      if (vid && it.snippet.title !== 'Deleted video' && it.snippet.title !== 'Private video') {
        out.push({ videoId: vid, title: it.snippet.title });
      }
    }
    if (!j.nextPageToken) break;
    pageToken = j.nextPageToken;
  }
  return out.slice(0, max);
}

export async function listLikedVideos(token: GoogleToken, max = 200): Promise<VideoBrief[]> {
  const out: VideoBrief[] = [];
  let pageToken = '';
  while (out.length < max) {
    const j = await call<{ nextPageToken?: string; items?: { id: string; snippet: { title: string } }[] }>(
      token,
      `videos?part=snippet&myRating=like&maxResults=50${pageToken ? `&pageToken=${pageToken}` : ''}`
    );
    for (const v of j.items ?? []) out.push({ videoId: v.id, title: v.snippet.title });
    if (!j.nextPageToken) break;
    pageToken = j.nextPageToken;
  }
  return out.slice(0, max);
}

/** 找到或建立「墨靈小築收藏」私人清單 */
export async function ensureSyncPlaylist(token: GoogleToken): Promise<string> {
  const mine = await listMyPlaylists(token);
  const found = mine.find((p) => p.title === SYNC_PLAYLIST_TITLE);
  if (found) return found.id;
  const created = await call<{ id: string }>(token, 'playlists?part=snippet,status', {
    method: 'POST',
    body: JSON.stringify({
      snippet: { title: SYNC_PLAYLIST_TITLE, description: '由墨靈小築同步的收藏歌曲' },
      status: { privacyStatus: 'private' },
    }),
  });
  return created.id;
}

export async function addVideoToPlaylist(token: GoogleToken, playlistId: string, videoId: string): Promise<void> {
  await call(token, 'playlistItems?part=snippet', {
    method: 'POST',
    body: JSON.stringify({
      snippet: { playlistId, resourceId: { kind: 'youtube#video', videoId } },
    }),
  });
}
