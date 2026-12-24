import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  GripVertical,
  Music,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatTime } from '../constants';
import { AudioSettings, RepeatMode, TrackMeta } from '../types';
import {
  addTrackFiles,
  deleteTrackById,
  getAllTrackMeta,
  getTrackBlob,
  saveTrackOrder,
} from '../utils/musicDb';
import { FadePresence } from './FadePresence';

interface MusicPlayerProps {
  isNight: boolean;
  audioSettings: AudioSettings;
  onUpdateAudioSettings: (patch: Partial<AudioSettings>) => void;
  onPlayingChange: (playing: boolean) => void;
  onUserInteract: () => void;
}

function createInkArtworkDataUrl(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.fillStyle = '#F5EFE0';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#75878A';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 220, 220);
  // Ink drop spirit silhouette
  ctx.fillStyle = '#1F1E1C';
  ctx.beginPath();
  ctx.moveTo(128, 66);
  ctx.bezierCurveTo(148, 102, 182, 126, 180, 162);
  ctx.bezierCurveTo(178, 194, 154, 206, 128, 206);
  ctx.bezierCurveTo(102, 206, 78, 194, 76, 162);
  ctx.bezierCurveTo(74, 126, 108, 102, 128, 66);
  ctx.fill();
  ctx.fillStyle = '#F5EFE0';
  ctx.beginPath();
  ctx.arc(110, 160, 7, 0, Math.PI * 2);
  ctx.arc(146, 160, 7, 0, Math.PI * 2);
  ctx.fill();
  // Small vermilion seal
  ctx.strokeStyle = '#9D2933';
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, 26, 26);
  ctx.fillStyle = '#9D2933';
  ctx.font = 'bold 14px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('墨', 45, 46);
  return canvas.toDataURL('image/png');
}

export const MusicPlayer: React.FC<MusicPlayerProps> = ({
  isNight,
  audioSettings,
  onUpdateAudioSettings,
  onPlayingChange,
  onUserInteract,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [tracks, setTracks] = useState<TrackMeta[]>([]);
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [importing, setImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Pointer-based drag reorder state (works on both mouse & touch)
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const loadedTrackIdRef = useRef<string | null>(null);
  const artworkRef = useRef<string>('');
  const tracksRef = useRef<TrackMeta[]>([]);
  const currentIdRef = useRef<string | null>(null);
  const settingsRef = useRef(audioSettings);
  const isSeekingRef = useRef(false);

  useEffect(() => { tracksRef.current = tracks; }, [tracks]);
  useEffect(() => { currentIdRef.current = currentTrackId; }, [currentTrackId]);
  useEffect(() => { settingsRef.current = audioSettings; }, [audioSettings]);

  // Load persisted playlist from IndexedDB on mount
  useEffect(() => {
    let active = true;
    getAllTrackMeta()
      .then((list) => {
        if (!active) return;
        setTracks(list);
        if (list.length > 0) setCurrentTrackId(list[0].id);
      })
      .catch(() => {
        if (active) setErrorMsg('無法讀取本地音樂庫');
      });
    return () => {
      active = false;
    };
  }, []);

  // Generate artwork once for Media Session
  useEffect(() => {
    try {
      artworkRef.current = createInkArtworkDataUrl();
    } catch {
      artworkRef.current = '';
    }
  }, []);

  // Keep audio element volume synced with musicVolume and masterMuted
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = audioSettings.masterMuted ? 0 : audioSettings.musicVolume;
    audio.muted = audioSettings.masterMuted;
  }, [audioSettings.musicVolume, audioSettings.masterMuted]);

  const loadAndMaybePlay = useCallback(async (trackId: string, autoPlay: boolean) => {
    const audio = audioRef.current;
    if (!audio) return;
    setErrorMsg(null);
    const blob = await getTrackBlob(trackId);
    if (!blob) {
      setErrorMsg('找不到音檔資料，請重新匯入');
      return;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    const url = URL.createObjectURL(blob);
    objectUrlRef.current = url;
    audio.src = url;
    loadedTrackIdRef.current = trackId;
    audio.currentTime = 0;
    setCurrentTrackId(trackId);
    setCurrentTime(0);

    const meta = tracksRef.current.find((t) => t.id === trackId);
    setDuration(meta?.duration ?? 0);

    if (autoPlay) {
      try {
        await audio.play();
      } catch {
        setIsPlaying(false);
        onPlayingChange(false);
      }
    }
  }, [onPlayingChange]);

  const handleNext = useCallback((fromEnded = false) => {
    const list = tracksRef.current;
    if (list.length === 0) return;
    const settings = settingsRef.current;
    const idx = list.findIndex((t) => t.id === currentIdRef.current);

    if (fromEnded && settings.repeatMode === 'one' && idx >= 0) {
      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        void audio.play();
      }
      return;
    }

    let nextIdx = idx + 1;
    if (settings.shuffle && list.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * list.length);
      } while (nextIdx === idx);
    } else if (nextIdx >= list.length) {
      if (fromEnded && settings.repeatMode === 'off') {
        setIsPlaying(false);
        onPlayingChange(false);
        if (audioRef.current) audioRef.current.currentTime = 0;
        setCurrentTime(0);
        return;
      }
      nextIdx = 0;
    }

    void loadAndMaybePlay(list[nextIdx].id, true);
  }, [loadAndMaybePlay, onPlayingChange]);

  const handlePrev = useCallback(() => {
    const list = tracksRef.current;
    const audio = audioRef.current;
    if (list.length === 0) return;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    const idx = list.findIndex((t) => t.id === currentIdRef.current);
    const prevIdx = idx <= 0 ? list.length - 1 : idx - 1;
    void loadAndMaybePlay(list[prevIdx].id, true);
  }, [loadAndMaybePlay]);

  const togglePlay = useCallback(async () => {
    onUserInteract();
    const audio = audioRef.current;
    if (!audio) return;
    if (tracksRef.current.length === 0) {
      setExpanded(true);
      fileInputRef.current?.click();
      return;
    }

    if (isPlaying) {
      audio.pause();
      return;
    }

    const targetId = currentIdRef.current ?? tracksRef.current[0].id;
    if (loadedTrackIdRef.current !== targetId || !objectUrlRef.current) {
      await loadAndMaybePlay(targetId, true);
    } else {
      try {
        await audio.play();
      } catch {
        await loadAndMaybePlay(targetId, true);
      }
    }
  }, [isPlaying, loadAndMaybePlay, onUserInteract]);

  // Attach Media Session API metadata & handlers
  const currentTrack = tracks.find((t) => t.id === currentTrackId) ?? null;

  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: '墨靈小築',
        album: '自選伴讀樂曲',
        artwork: artworkRef.current
          ? [{ src: artworkRef.current, sizes: '256x256', type: 'image/png' }]
          : [],
      });
      navigator.mediaSession.setActionHandler('play', () => { void togglePlay(); });
      navigator.mediaSession.setActionHandler('pause', () => { audioRef.current?.pause(); });
      navigator.mediaSession.setActionHandler('previoustrack', () => handlePrev());
      navigator.mediaSession.setActionHandler('nexttrack', () => handleNext(false));
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (audioRef.current && typeof details.seekTime === 'number') {
          audioRef.current.currentTime = details.seekTime;
          setCurrentTime(details.seekTime);
        }
      });
    } catch {
      // MediaSession unsupported partial implementation
    }
  }, [currentTrack, handleNext, handlePrev, togglePlay]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    } catch {
      // Ignore
    }
  }, [isPlaying]);

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  const handleImportFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    onUserInteract();
    setImporting(true);
    setErrorMsg(null);
    try {
      const files = Array.from(fileList).filter(
        (f) => f.type.startsWith('audio/') || /\.(mp3|m4a|ogg|wav)$/i.test(f.name)
      );
      if (files.length === 0) {
        setErrorMsg('請選擇 mp3、m4a、ogg 或 wav 音樂檔案');
        return;
      }
      const added = await addTrackFiles(files, tracks.length);
      setTracks((prev) => {
        const next = [...prev, ...added];
        if (!currentTrackId && added.length > 0) {
          setCurrentTrackId(added[0].id);
          setDuration(added[0].duration);
        }
        return next;
      });
    } catch {
      setErrorMsg('匯入失敗，請確認瀏覽器儲存空間是否充足');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleDeleteTrack = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteTrackById(id);
    const remaining = tracks.filter((t) => t.id !== id);
    setTracks(remaining);
    if (currentTrackId === id) {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
      loadedTrackIdRef.current = null;
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      setIsPlaying(false);
      onPlayingChange(false);
      setCurrentTime(0);
      if (remaining.length > 0) {
        setCurrentTrackId(remaining[0].id);
        setDuration(remaining[0].duration);
      } else {
        setCurrentTrackId(null);
        setDuration(0);
      }
    }
  };

  // Drag reorder via pointer events (mouse + touch)
  const handleGripPointerDown = (idx: number, e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingIdx(idx);
    setDragOverIdx(idx);
  };

  const handleGripPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (draggingIdx === null) return;
    const y = e.clientY;
    for (let i = 0; i < rowRefs.current.length; i++) {
      const el = rowRefs.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (y >= rect.top && y <= rect.bottom) {
        if (dragOverIdx !== i) setDragOverIdx(i);
        break;
      }
    }
  };

  const handleGripPointerUp = async () => {
    if (draggingIdx === null || dragOverIdx === null) {
      setDraggingIdx(null);
      setDragOverIdx(null);
      return;
    }
    if (draggingIdx !== dragOverIdx) {
      const next = [...tracks];
      const [moved] = next.splice(draggingIdx, 1);
      next.splice(dragOverIdx, 0, moved);
      const reindexed = next.map((t, i) => ({ ...t, order: i }));
      setTracks(reindexed);
      await saveTrackOrder(reindexed.map((t) => t.id));
    }
    setDraggingIdx(null);
    setDragOverIdx(null);
  };

  const cycleRepeatMode = () => {
    const order: RepeatMode[] = ['all', 'one', 'off'];
    const next = order[(order.indexOf(audioSettings.repeatMode) + 1) % order.length];
    onUpdateAudioSettings({ repeatMode: next });
  };

  const repeatLabel =
    audioSettings.repeatMode === 'one' ? '單曲循環' : audioSettings.repeatMode === 'all' ? '全部循環' : '不循環';

  const surfaceBg = isNight ? 'rgba(42, 47, 58, 0.96)' : 'rgba(237, 227, 204, 0.96)';
  const borderCol = isNight ? 'rgba(117, 135, 138, 0.24)' : 'rgba(117, 135, 138, 0.7)';
  const primaryText = isNight ? '#F5EFE0' : '#1F1E1C';
  const mutedText = isNight ? '#75878A' : '#424C50';
  const accentCol = isNight ? '#C9A45C' : '#789262';

  return (
    <>
      <audio
        ref={audioRef}
        preload="auto"
        onPlay={() => {
          setIsPlaying(true);
          onPlayingChange(true);
        }}
        onPause={() => {
          setIsPlaying(false);
          onPlayingChange(false);
        }}
        onEnded={() => handleNext(true)}
        onTimeUpdate={(e) => {
          if (!isSeekingRef.current) {
            setCurrentTime(e.currentTarget.currentTime);
          }
        }}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onError={() => {
          setErrorMsg('此音檔無法解碼播放');
          setIsPlaying(false);
          onPlayingChange(false);
        }}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept=".mp3,.m4a,.ogg,.wav,audio/*"
        multiple
        className="hidden"
        onChange={handleImportFiles}
      />

      {/* Expanded player backdrop (always mounted via FadePresence) */}
      <FadePresence
        open={expanded}
        variant="fade"
        className="fixed inset-0 z-40"
        style={{ backgroundColor: 'rgba(42, 47, 58, 0.36)' }}
        onClick={() => setExpanded(false)}
      >
        <div className="w-full h-full" aria-hidden="true" />
      </FadePresence>

      {/* Slim mini player bar stays in normal flow so it NEVER blocks mid-page buttons */}
      <div
        className="relative z-30 mt-auto lighting-transition backdrop-blur-md"
        style={{
          backgroundColor: surfaceBg,
          borderTop: `1px solid ${borderCol}`,
          color: primaryText,
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        {/* Slim mini player bar (always visible, ~56px height) */}
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => {
              onUserInteract();
              setExpanded((v) => !v);
            }}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer min-h-[44px]"
            aria-expanded={expanded}
            aria-label={expanded ? '收合音樂播放器' : '展開音樂播放器'}
          >
            <span
              className="w-8 h-8 rounded-md flex items-center justify-center shrink-0"
              style={{
                backgroundColor: isNight ? 'rgba(201, 164, 92, 0.16)' : 'rgba(120, 146, 98, 0.14)',
                color: accentCol,
              }}
            >
              <Music className="w-4 h-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium truncate">
                {currentTrack ? currentTrack.title : '尚未匯入樂曲'}
              </div>
              <div className="text-[11px] tabular-nums truncate" style={{ color: mutedText }}>
                {currentTrack
                  ? `${formatTime(currentTime)} / ${formatTime(duration)}`
                  : '點擊展開，自裝置匯入音檔'}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                onUserInteract();
                handlePrev();
              }}
              aria-label="上一首"
              disabled={tracks.length === 0}
              className="hidden sm:flex w-10 h-10 items-center justify-center rounded-lg cursor-pointer disabled:opacity-35"
              style={{ color: primaryText }}
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => void togglePlay()}
              aria-label={isPlaying ? '暫停音樂' : '播放音樂'}
              className="w-11 h-11 flex items-center justify-center rounded-full cursor-pointer transition-transform active:scale-95"
              style={{ backgroundColor: accentCol, color: isNight ? '#2A2F3A' : '#F5EFE0' }}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 translate-x-0.5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                onUserInteract();
                handleNext(false);
              }}
              aria-label="下一首"
              disabled={tracks.length === 0}
              className="hidden sm:flex w-10 h-10 items-center justify-center rounded-lg cursor-pointer disabled:opacity-35"
              style={{ color: primaryText }}
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                onUserInteract();
                setExpanded((v) => !v);
              }}
              aria-label={expanded ? '收合播放清單' : '展開播放清單'}
              className="w-10 h-10 flex items-center justify-center rounded-lg cursor-pointer"
              style={{ color: mutedText }}
            >
              {expanded ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
            </button>
          </div>
        </div>

      </div>

      {/* Expanded player drawer overlay (kept mounted via FadePresence for smooth 0.45s slide+fade) */}
      <FadePresence
        open={expanded}
        variant="drawer-up"
        className="fixed bottom-0 left-0 right-0 z-50 backdrop-blur-md lighting-transition"
        style={{
          backgroundColor: surfaceBg,
          borderTop: `1px solid ${borderCol}`,
          color: primaryText,
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-12 flex items-center justify-between border-b" style={{ borderColor: borderCol }}>
          <span className="text-sm font-display font-medium truncate">
            {currentTrack ? currentTrack.title : '自選伴讀音樂抽屜'}
          </span>
          <button
            type="button"
            onClick={() => setExpanded(false)}
            aria-label="收合音樂播放器"
            className="inline-flex items-center gap-1 px-2 min-h-[38px] rounded-lg text-xs cursor-pointer"
            style={{ color: mutedText }}
          >
            收合
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-4 pt-3">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Transport & Seek & Volume */}
              <div className="lg:col-span-5 space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs tabular-nums" style={{ color: mutedText }}>
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(duration)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, duration)}
                    step={0.1}
                    value={Math.min(currentTime, Math.max(1, duration))}
                    disabled={!currentTrack}
                    aria-label="播放進度"
                    onPointerDown={() => { isSeekingRef.current = true; }}
                    onChange={(e) => setCurrentTime(Number(e.target.value))}
                    onPointerUp={(e) => {
                      const val = Number((e.target as HTMLInputElement).value);
                      if (audioRef.current) audioRef.current.currentTime = val;
                      isSeekingRef.current = false;
                    }}
                    onKeyUp={(e) => {
                      const val = Number((e.target as HTMLInputElement).value);
                      if (audioRef.current) audioRef.current.currentTime = val;
                      isSeekingRef.current = false;
                    }}
                    className="ink-slider w-full cursor-pointer disabled:opacity-40"
                  />
                </div>

                {/* Transport buttons */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateAudioSettings({ shuffle: !audioSettings.shuffle })}
                    aria-label={audioSettings.shuffle ? '關閉隨機播放' : '開啟隨機播放'}
                    title={audioSettings.shuffle ? '隨機播放：開' : '隨機播放：關'}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg cursor-pointer"
                    style={{
                      color: audioSettings.shuffle ? '#C9A45C' : mutedText,
                      backgroundColor: audioSettings.shuffle
                        ? 'rgba(201, 164, 92, 0.14)'
                        : 'transparent',
                    }}
                  >
                    <Shuffle className="w-4 h-4" />
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePrev()}
                      disabled={tracks.length === 0}
                      aria-label="上一首"
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg cursor-pointer disabled:opacity-35"
                    >
                      <SkipBack className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void togglePlay()}
                      aria-label={isPlaying ? '暫停' : '播放'}
                      className="w-12 h-12 flex items-center justify-center rounded-full cursor-pointer transition-transform active:scale-95"
                      style={{ backgroundColor: accentCol, color: isNight ? '#2A2F3A' : '#F5EFE0' }}
                    >
                      {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 translate-x-0.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNext(false)}
                      disabled={tracks.length === 0}
                      aria-label="下一首"
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg cursor-pointer disabled:opacity-35"
                    >
                      <SkipForward className="w-5 h-5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={cycleRepeatMode}
                    aria-label={repeatLabel}
                    title={repeatLabel}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg cursor-pointer"
                    style={{
                      color: audioSettings.repeatMode === 'off' ? mutedText : '#C9A45C',
                      backgroundColor:
                        audioSettings.repeatMode !== 'off'
                          ? 'rgba(201, 164, 92, 0.14)'
                          : 'transparent',
                    }}
                  >
                    {audioSettings.repeatMode === 'one' ? (
                      <Repeat1 className="w-4 h-4" />
                    ) : (
                      <Repeat className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Volume control */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onUpdateAudioSettings({ masterMuted: !audioSettings.masterMuted })}
                    aria-label={audioSettings.masterMuted ? '取消靜音' : '靜音'}
                    className="w-9 h-9 flex items-center justify-center cursor-pointer"
                    style={{ color: audioSettings.masterMuted ? '#9D2933' : mutedText }}
                  >
                    {audioSettings.masterMuted || audioSettings.musicVolume === 0 ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={audioSettings.musicVolume}
                    aria-label="音樂音量"
                    onChange={(e) =>
                      onUpdateAudioSettings({
                        musicVolume: Number(e.target.value),
                        masterMuted: false,
                      })
                    }
                    className="ink-slider flex-1 cursor-pointer"
                  />
                  <span className="text-xs tabular-nums w-9 text-right" style={{ color: mutedText }}>
                    {Math.round(audioSettings.musicVolume * 100)}%
                  </span>
                </div>

                <p className="text-[11px]" style={{ color: mutedText }}>
                  檔案僅存於本機瀏覽器，不會上傳任何伺服器 · {repeatLabel}
                </p>
              </div>

              {/* Right: Playlist with import & drag-reorder */}
              <div className="lg:col-span-7 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium" style={{ color: mutedText }}>
                    播放清單（{tracks.length} 首，拖曳左側排序）
                  </span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={importing}
                    className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg text-xs font-medium cursor-pointer transition-opacity hover:opacity-90 whitespace-nowrap"
                    style={{
                      backgroundColor: accentCol,
                      color: isNight ? '#2A2F3A' : '#F5EFE0',
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {importing ? '匯入中…' : '匯入音樂'}
                  </button>
                </div>

                {errorMsg && (
                  <p className="text-xs" style={{ color: '#9D2933' }}>
                    {errorMsg}
                  </p>
                )}

                <div
                  className="max-h-48 sm:max-h-52 overflow-y-auto ink-scroll rounded-xl border"
                  style={{
                    borderColor: borderCol,
                    backgroundColor: isNight ? 'rgba(31, 30, 28, 0.42)' : 'rgba(245, 239, 224, 0.65)',
                  }}
                >
                  {tracks.length === 0 ? (
                    <div className="py-8 px-4 text-center space-y-2">
                      <p className="text-sm" style={{ color: mutedText }}>
                        清單尚無樂曲
                      </p>
                      <p className="text-xs" style={{ color: mutedText }}>
                        支援 mp3、m4a、ogg、wav，可一次選取多首
                      </p>
                    </div>
                  ) : (
                    tracks.map((track, idx) => {
                      const active = track.id === currentTrackId;
                      const isOver = dragOverIdx === idx && draggingIdx !== null && draggingIdx !== idx;
                      return (
                        <div
                          key={track.id}
                          ref={(el) => { rowRefs.current[idx] = el; }}
                          onClick={() => {
                            onUserInteract();
                            void loadAndMaybePlay(track.id, true);
                          }}
                          className="flex items-center gap-2 px-2 py-1.5 border-b last:border-b-0 cursor-pointer transition-colors"
                          style={{
                            borderColor: isNight
                              ? 'rgba(117, 135, 138, 0.12)'
                              : 'rgba(117, 135, 138, 0.35)',
                            backgroundColor: isOver
                              ? 'rgba(201, 164, 92, 0.22)'
                              : active
                              ? isNight
                                ? 'rgba(201, 164, 92, 0.14)'
                                : 'rgba(120, 146, 98, 0.12)'
                              : 'transparent',
                            opacity: draggingIdx === idx ? 0.55 : 1,
                          }}
                        >
                          <button
                            type="button"
                            onPointerDown={(e) => handleGripPointerDown(idx, e)}
                            onPointerMove={handleGripPointerMove}
                            onPointerUp={() => void handleGripPointerUp()}
                            onPointerCancel={() => {
                              setDraggingIdx(null);
                              setDragOverIdx(null);
                            }}
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`拖曳調整「${track.title}」順序`}
                            className="w-8 h-9 flex items-center justify-center cursor-grab active:cursor-grabbing touch-none shrink-0"
                            style={{ color: mutedText }}
                          >
                            <GripVertical className="w-4 h-4" />
                          </button>

                          <div className="min-w-0 flex-1">
                            <div
                              className="text-sm truncate"
                              style={{ color: active ? accentCol : primaryText, fontWeight: active ? 600 : 400 }}
                            >
                              {track.title}
                            </div>
                          </div>

                          <span className="text-xs tabular-nums shrink-0" style={{ color: mutedText }}>
                            {formatTime(track.duration)}
                          </span>

                          <button
                            type="button"
                            onClick={(e) => void handleDeleteTrack(track.id, e)}
                            aria-label={`刪除「${track.title}」`}
                            className="w-9 h-9 flex items-center justify-center rounded-lg cursor-pointer shrink-0 hover:opacity-80"
                            style={{ color: mutedText }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
      </FadePresence>
    </>
  );
};
