// Google Identity Services（純前端 token 模式）。只拿短期存取權杖，不經過任何伺服器。
import { GOOGLE_CLIENT_ID } from '../config';

export const SCOPE_READ = 'https://www.googleapis.com/auth/youtube.readonly';
export const SCOPE_WRITE = 'https://www.googleapis.com/auth/youtube';

interface TokenResponse {
  access_token?: string;
  expires_in?: number | string;
  scope?: string;
  error?: string;
  error_description?: string;
}

interface TokenClient {
  requestAccessToken(overrides?: { prompt?: string; scope?: string; include_granted_scopes?: boolean }): void;
}

interface GoogleOAuth2 {
  initTokenClient(config: {
    client_id: string;
    scope: string;
    include_granted_scopes?: boolean;
    callback: (resp: TokenResponse) => void;
    error_callback?: (err: { type?: string; message?: string }) => void;
  }): TokenClient;
  revoke(token: string, done?: () => void): void;
  hasGrantedAllScopes(resp: TokenResponse, ...scopes: string[]): boolean;
}

declare global {
  interface Window {
    google?: { accounts?: { oauth2?: GoogleOAuth2 } };
  }
}

export interface GoogleToken {
  accessToken: string;
  expiresAt: number;
  scopes: string[];
}

const TOKEN_KEY = 'moling.google.token.v1';

export function isGoogleConfigured(): boolean {
  return GOOGLE_CLIENT_ID.endsWith('.apps.googleusercontent.com');
}

let gisPromise: Promise<GoogleOAuth2> | null = null;

export function loadGis(): Promise<GoogleOAuth2> {
  const ready = window.google?.accounts?.oauth2;
  if (ready) return Promise.resolve(ready);
  if (gisPromise) return gisPromise;
  gisPromise = new Promise<GoogleOAuth2>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => {
      const o = window.google?.accounts?.oauth2;
      if (o) resolve(o);
      else reject(new Error('gis missing'));
    };
    s.onerror = () => {
      gisPromise = null;
      reject(new Error('Google 登入元件載入失敗'));
    };
    document.head.appendChild(s);
  });
  return gisPromise;
}

/** 分頁重新整理後，一小時內的權杖還能用（只存在這個分頁的 sessionStorage） */
export function loadSavedToken(): GoogleToken | null {
  try {
    const raw = sessionStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const t = JSON.parse(raw) as GoogleToken;
    if (!t.accessToken || t.expiresAt < Date.now() + 60_000) return null;
    return t;
  } catch {
    return null;
  }
}

export function saveToken(t: GoogleToken | null): void {
  try {
    if (t) sessionStorage.setItem(TOKEN_KEY, JSON.stringify(t));
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

/**
 * 跳出 Google 授權視窗。必須在使用者點擊的當下呼叫（GIS 需先載入好），否則會被擋彈窗。
 */
export function requestToken(
  oauth2: GoogleOAuth2,
  scope: string,
  opts: { silent?: boolean } = {}
): Promise<GoogleToken> {
  return new Promise<GoogleToken>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope,
      include_granted_scopes: true,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error_description || resp.error || '授權失敗'));
          return;
        }
        const expiresIn = Number(resp.expires_in ?? 3600);
        resolve({
          accessToken: resp.access_token,
          expiresAt: Date.now() + expiresIn * 1000,
          scopes: (resp.scope ?? scope).split(' ').filter(Boolean),
        });
      },
      error_callback: (err) => {
        reject(new Error(err.type === 'popup_closed' ? '授權視窗被關掉了' : err.message || '授權失敗'));
      },
    });
    client.requestAccessToken({ prompt: opts.silent ? '' : undefined });
  });
}

export function revokeToken(t: GoogleToken | null): void {
  const o = window.google?.accounts?.oauth2;
  if (o && t) {
    try {
      o.revoke(t.accessToken);
    } catch {
      // ignore
    }
  }
  saveToken(null);
}

export function hasScope(t: GoogleToken | null, scope: string): boolean {
  return !!t && t.scopes.includes(scope);
}
