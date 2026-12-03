import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { MEDIA_CONFIG } from "../config/media.js";
import { getSoundCloudEmbedUrl, loadSoundCloudWidget } from "./soundCloudWidget.js";
import { unlockSystemAudio } from "../system/systemAudio.js";

const AudioContext = createContext(null);
const WIDGET_EVENTS = ["READY", "PLAY", "PAUSE", "FINISH", "PLAY_PROGRESS", "ERROR"];
const DEFAULT_MUSIC_VOLUME = 0.9;

function readPreference(key, fallback) {
  try { return window.localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}

function readMusicVolume() {
  const stored = readPreference("copland-volume-v1", null);
  if (stored === null) return DEFAULT_MUSIC_VOLUME;
  const parsed = Number(stored);
  if (parsed === 0.65 && readPreference("copland-volume-custom-v1", "false") !== "true") return DEFAULT_MUSIC_VOLUME;
  return Number.isFinite(parsed) ? Math.min(1, Math.max(0, parsed)) : DEFAULT_MUSIC_VOLUME;
}

export function AudioProvider({ children }) {
  const iframeRef = useRef(null);
  const widgetRef = useRef(null);
  const callbacksRef = useRef(null);
  const repeatRef = useRef(false);
  const durationRef = useRef(0);
  const [status, setStatus] = useState("loading");
  const [playing, setPlaying] = useState(false);
  const [volume, setVolumeState] = useState(readMusicVolume);
  const setVolume = useCallback((nextValue) => {
    const numeric = Number(typeof nextValue === "function" ? nextValue(volume) : nextValue);
    if (!Number.isFinite(numeric)) return;
    const next = Math.min(1, Math.max(0, numeric));
    setVolumeState(next);
    try { window.localStorage.setItem("copland-volume-custom-v1", "true"); } catch { /* session-only preference */ }
  }, [volume]);
  const [muted, setMuted] = useState(() => readPreference("copland-muted-v1", "false") === "true");
  const [repeat, setRepeat] = useState(() => readPreference("copland-repeat-v1", "false") === "true");
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [track, setTrack] = useState({ title: MEDIA_CONFIG.title, artist: MEDIA_CONFIG.artist, artworkUrl: MEDIA_CONFIG.artworkUrl, permalinkUrl: MEDIA_CONFIG.attributionUrl });
  repeatRef.current = repeat;
  durationRef.current = duration;

  useEffect(() => {
    try {
      window.localStorage.setItem("copland-volume-v1", String(volume));
      window.localStorage.setItem("copland-muted-v1", String(muted));
      window.localStorage.setItem("copland-repeat-v1", String(repeat));
    } catch { /* preferences remain available for this visit */ }
  }, [volume, muted, repeat]);

  useEffect(() => {
    const unlock = () => unlockSystemAudio();
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    let disposed = false;
    const bindWidget = async () => {
      try {
        const Widget = await loadSoundCloudWidget();
        if (disposed || !iframeRef.current) return;
        const widget = Widget(iframeRef.current);
        widgetRef.current = widget;
        const events = Widget.Events;
        const handlers = {
          READY: () => {
            if (disposed) return;
            setStatus("ready");
            widget.setVolume(muted ? 0 : Math.round(volume * 100));
            widget.getCurrentSound((sound) => {
              if (disposed || !sound) return;
              setTrack({ title: sound.title || MEDIA_CONFIG.title, artist: sound.user?.username || MEDIA_CONFIG.artist, artworkUrl: sound.artwork_url || sound.user?.avatar_url || null, permalinkUrl: sound.permalink_url || MEDIA_CONFIG.attributionUrl });
              setDuration(Number(sound.duration || 0) / 1000);
            });
          },
          PLAY: () => setPlaying(true),
          PAUSE: () => setPlaying(false),
          FINISH: () => {
            setPlaying(false);
            if (repeatRef.current) { widget.seekTo(0); widget.play(); }
            else setPosition(0);
          },
          PLAY_PROGRESS: (event) => {
            setPosition(Math.max(0, Number(event?.currentPosition || 0) / 1000));
            if (!durationRef.current) widget.getDuration((value) => { const seconds = Number(value || 0) / 1000; durationRef.current = seconds; setDuration(seconds); });
          },
          ERROR: () => { setStatus("error"); setPlaying(false); },
        };
        callbacksRef.current = Object.entries(handlers).map(([key, callback]) => [events[key], callback]);
        callbacksRef.current.forEach(([event, callback]) => widget.bind(event, callback));
      } catch {
        if (!disposed) setStatus("error");
      }
    };
    void bindWidget();
    return () => {
      disposed = true;
      if (widgetRef.current && callbacksRef.current) callbacksRef.current.forEach(([event, callback]) => widgetRef.current.unbind?.(event, callback));
      callbacksRef.current = null;
      widgetRef.current = null;
    };
  }, []);

  useEffect(() => {
    const widget = widgetRef.current;
    if (widget && status === "ready") widget.setVolume(muted ? 0 : Math.round(volume * 100));
  }, [volume, muted, status]);

  const togglePlayback = useCallback(() => {
    const widget = widgetRef.current;
    if (!widget || status !== "ready") return;
    try { widget.toggle(); } catch { setStatus("error"); }
  }, [status]);
  const seek = useCallback((value) => {
    const next = Number(value);
    if (!widgetRef.current || status !== "ready" || !Number.isFinite(next)) return;
    try { widgetRef.current.seekTo(Math.max(0, next * 1000)); } catch { setStatus("error"); }
  }, [status]);
  const preview = useCallback(() => {
    unlockSystemAudio();
    togglePlayback();
  }, [togglePlayback]);

  const value = useMemo(() => ({ status, source: MEDIA_CONFIG.trackUrl, failed: status === "error", playing, volume, setVolume, muted, setMuted, repeat, setRepeat, duration, position, track, togglePlayback, seek, preview }), [status, playing, volume, muted, repeat, duration, position, track, togglePlayback, seek, preview]);
  return <AudioContext.Provider value={value}>{children}<iframe ref={iframeRef} className="soundcloud-widget-embed" title="SoundCloud audio transport" aria-hidden="true" tabIndex={-1} allow="autoplay" scrolling="no" frameBorder="no" src={getSoundCloudEmbedUrl(MEDIA_CONFIG.trackUrl)} /></AudioContext.Provider>;
}

export function useAudio() {
  const value = useContext(AudioContext);
  if (!value) throw new Error("useAudio must be used inside AudioProvider.");
  return value;
}
