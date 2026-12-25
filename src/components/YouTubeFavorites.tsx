import React, { useState } from 'react';
import { ExternalLink, ListMusic, Plus, Trash2 } from 'lucide-react';
import { YouTubeMusic } from '../hooks/useYouTubeMusic';
import { YtItem, ytThumb, ytWatchUrl } from '../utils/youtube';

interface Props {
  yt: YouTubeMusic;
  isNight: boolean;
  primaryText: string;
  mutedText: string;
  accentCol: string;
  borderCol: string;
  onUserInteract: () => void;
  /** 登入後的「我的 YouTube」區塊（第二階段） */
  accountSlot?: React.ReactNode;
}

export const YouTubeFavorites: React.FC<Props> = ({
  yt,
  isNight,
  primaryText,
  mutedText,
  accentCol,
  borderCol,
  onUserInteract,
  accountSlot,
}) => {
  const [input, setInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    onUserInteract();
    const r = yt.addFromInput(input);
    if (r.ok) {
      setInput('');
      setInputError(null);
    } else {
      setInputError(r.message);
    }
  };

  const rowBorder = isNight ? 'rgba(117, 135, 138, 0.12)' : 'rgba(117, 135, 138, 0.35)';
  const activeBg = isNight ? 'rgba(201, 164, 92, 0.14)' : 'rgba(120, 146, 98, 0.12)';

  const renderRow = (item: YtItem) => {
    const active = item.key === yt.currentKey;
    const thumb = ytThumb(item);
    return (
      <div
        key={item.key}
        onClick={() => {
          onUserInteract();
          yt.playItem(item);
        }}
        className="flex items-center gap-2.5 px-2 py-1.5 border-b last:border-b-0 cursor-pointer transition-colors"
        style={{ borderColor: rowBorder, backgroundColor: active ? activeBg : 'transparent' }}
      >
        <div
          className="relative w-16 h-9 rounded-md overflow-hidden shrink-0 flex items-center justify-center"
          style={{ backgroundColor: isNight ? 'rgba(31,30,28,0.6)' : 'rgba(117,135,138,0.18)' }}
        >
          {thumb ? (
            <img
              src={thumb}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              style={{ filter: item.blocked ? 'grayscale(1) opacity(0.5)' : 'sepia(0.18)' }}
            />
          ) : (
            <ListMusic className="w-4 h-4" style={{ color: mutedText }} />
          )}
          {item.kind === 'playlist' && (
            <span
              className="absolute bottom-0 right-0 text-[9px] px-1 leading-4 rounded-tl"
              style={{ backgroundColor: 'rgba(31,30,28,0.78)', color: '#F5EFE0' }}
            >
              清單
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div
            className="text-sm truncate"
            style={{
              color: active ? accentCol : primaryText,
              fontWeight: active ? 600 : 400,
              textDecoration: item.blocked ? 'line-through' : 'none',
              opacity: item.blocked ? 0.6 : 1,
            }}
            title={item.title}
          >
            {item.title}
          </div>
          {item.blocked && (
            <div className="text-[11px]" style={{ color: '#9D2933' }}>
              版權方不開放嵌入，只能到 YouTube 聽
            </div>
          )}
        </div>

        <a
          href={ytWatchUrl(item, active ? yt.nowVideoId : null)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          aria-label={`到 YouTube 開啟「${item.title}」`}
          title="到 YouTube 開啟"
          className="w-8 h-9 flex items-center justify-center rounded-lg shrink-0 hover:opacity-80"
          style={{ color: mutedText }}
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            yt.removeFavorite(item.key);
          }}
          aria-label={`從收藏移除「${item.title}」`}
          className="w-8 h-9 flex items-center justify-center rounded-lg cursor-pointer shrink-0 hover:opacity-80"
          style={{ color: mutedText }}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-2">
      <form onSubmit={submit} className="flex items-center gap-2">
        <input
          type="url"
          inputMode="url"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (inputError) setInputError(null);
          }}
          placeholder="貼上 YouTube 影片或播放清單網址"
          aria-label="YouTube 網址"
          className="flex-1 min-w-0 min-h-[38px] px-3 rounded-lg text-sm outline-none border"
          style={{
            borderColor: borderCol,
            backgroundColor: isNight ? 'rgba(31, 30, 28, 0.42)' : 'rgba(245, 239, 224, 0.8)',
            color: primaryText,
          }}
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg text-xs font-medium cursor-pointer transition-opacity hover:opacity-90 whitespace-nowrap"
          style={{ backgroundColor: accentCol, color: isNight ? '#2A2F3A' : '#F5EFE0' }}
        >
          <Plus className="w-3.5 h-3.5" />
          收藏並播放
        </button>
      </form>

      {(inputError || yt.errorMsg || yt.notice) && (
        <p className="text-xs" style={{ color: inputError || yt.errorMsg ? '#9D2933' : accentCol }} aria-live="polite">
          {inputError ?? yt.errorMsg ?? yt.notice}
        </p>
      )}

      {accountSlot}

      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium" style={{ color: mutedText }}>
          我的收藏（{yt.favorites.length}）・存在這台裝置的瀏覽器
        </span>
        {yt.nowVideoId && !yt.favorites.some((f) => f.key === `v:${yt.nowVideoId}`) && (
          <button
            type="button"
            onClick={() => {
              onUserInteract();
              if (yt.addVideo(yt.nowVideoId!, yt.nowTitle ?? undefined)) yt.showNotice('已把正在播的歌加進收藏');
            }}
            className="inline-flex items-center gap-1 px-2 min-h-[30px] rounded-md text-[11px] cursor-pointer border whitespace-nowrap"
            style={{ borderColor: borderCol, color: accentCol }}
          >
            <Plus className="w-3 h-3" />
            收藏正在播的歌
          </button>
        )}
      </div>
      <div
        className="max-h-44 sm:max-h-48 overflow-y-auto ink-scroll rounded-xl border"
        style={{
          borderColor: borderCol,
          backgroundColor: isNight ? 'rgba(31, 30, 28, 0.42)' : 'rgba(245, 239, 224, 0.65)',
        }}
      >
        {yt.favorites.length === 0 ? (
          <div className="py-7 px-4 text-center space-y-1.5">
            <p className="text-sm" style={{ color: mutedText }}>
              還沒有收藏
            </p>
            <p className="text-xs" style={{ color: mutedText }}>
              在 YouTube 按「分享」複製連結，貼到上面就能在這裡播，下次打開還在
            </p>
          </div>
        ) : (
          yt.favorites.map(renderRow)
        )}
      </div>
    </div>
  );
};
