import { useEffect, useRef, useState } from "react";
import { MEDIA_CONFIG } from "../config/media.js";
import AppIcon from "../components/icons/AppIcon.jsx";
import { useAudio } from "./AudioProvider.jsx";

const BAR_COUNT = 56;
const PLAYER_MODE_KEY = "copland-player-mode-v1";

function readMode() {
  try { return ["compact", "expanded", "hidden"].includes(window.localStorage.getItem(PLAYER_MODE_KEY)) ? window.localStorage.getItem(PLAYER_MODE_KEY) : "compact"; } catch { return "compact"; }
}

function mmss(seconds) {
  return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}

function CavaBars({ playing, reducedMotion }) {
  return <div className={`media-cava${playing ? " is-playing" : ""}${reducedMotion ? " is-static" : ""}`} role="img" aria-label="Decorative playback animation; no audio spectrum analysis">{Array.from({ length: BAR_COUNT }, (_, index) => <i key={index} style={{ "--bar-index": index, "--bar-seed": `${0.2 + ((index * 17) % 43) / 100}` }} />)}</div>;
}

export default function MediaPlayer({ lang, variant = "desktop" }) {
  const { status, playing, volume, setVolume, muted, setMuted, repeat, setRepeat, duration, position, track, togglePlayback, seek } = useAudio();
  const ru = lang === "ru";
  const embedded = variant === "app";
  const [mode, setMode] = useState(readMode);
  const previousMode = useRef("compact");
  const hideTimer = useRef(0);
  const reducedMotion = (() => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.localStorage.getItem("navi-reduced-motion-v1") === "true"; } catch { return false; } })();
  const persistMode = (next) => {
    window.clearTimeout(hideTimer.current);
    if (next !== "hidden") previousMode.current = next;
    setMode(next);
    try { window.localStorage.setItem(PLAYER_MODE_KEY, next); } catch { /* session-only preference */ }
  };
  const hide = () => {
    previousMode.current = mode === "expanded" ? "expanded" : "compact";
    setMode("hiding");
    try { window.localStorage.setItem(PLAYER_MODE_KEY, "hidden"); } catch { /* session-only preference */ }
    hideTimer.current = window.setTimeout(() => setMode("hidden"), reducedMotion ? 0 : 360);
  };
  useEffect(() => () => window.clearTimeout(hideTimer.current), []);
  const play = () => {
    if (!playing && !embedded) {
      let autoExpand = true;
      try { autoExpand = window.localStorage.getItem("copland-player-auto-expand-v1") !== "false"; } catch { /* default to expanding */ }
      if (autoExpand) persistMode("expanded");
    }
    togglePlayback();
  };
  const statusText = status === "loading" ? (ru ? "ПОДКЛЮЧЕНИЕ К SOUNDCLOUD" : "CONNECTING TO SOUNDCLOUD") : status === "error" ? (ru ? "ТРЕК НЕДОСТУПЕН" : "TRACK UNAVAILABLE") : playing ? (ru ? "ВОСПРОИЗВОДИТСЯ" : "NOW PLAYING") : (ru ? "ГОТОВО К ЗАПУСКУ" : "READY TO PLAY");

  if (!embedded && mode === "hidden") return <button type="button" className={`media-player-hidden${playing ? " is-playing" : ""}`} onClick={() => persistMode(previousMode.current)} aria-label={ru ? "Показать плеер" : "Show media player"} title={ru ? "Показать плеер" : "Show media player"}><AppIcon name="media" size={19} /><i /></button>;

  return <section className={`media-player ${embedded ? "media-player-app" : ""} ${!embedded ? `is-${mode}` : "is-expanded"}${playing ? " is-playing" : ""}`} aria-label={ru ? "Медиаплеер" : "Media player"}>
    <div className="media-player-head"><span className={`media-playhead${playing ? " is-playing" : ""}`}><AppIcon name="media" size={16} /></span><div className="media-track-meta"><small>{ru ? "ЗВУКОВОЙ КАНАЛ / SOUNDCLOUD" : "SOUND CHANNEL / SOUNDCLOUD"}</small><strong>{track.title || MEDIA_CONFIG.title}</strong><span>{track.artist || MEDIA_CONFIG.artist}</span></div>
      {!embedded && <div className="media-player-window-controls"><button type="button" onClick={() => persistMode(mode === "expanded" ? "compact" : "expanded")} aria-label={mode === "expanded" ? (ru ? "Свернуть плеер" : "Collapse player") : (ru ? "Развернуть плеер" : "Expand player")}>{mode === "expanded" ? "−" : "□"}</button><button type="button" onClick={hide} aria-label={ru ? "Скрыть плеер" : "Hide player"}>×</button></div>}
    </div>
    {mode === "expanded" || embedded ? <><div className="media-expanded-content"><div className="media-artwork">{track.artworkUrl ? <img src={track.artworkUrl} alt="" /> : <AppIcon name="media" size={34} />}<span>{track.title || MEDIA_CONFIG.title}<small>{track.artist || MEDIA_CONFIG.artist}</small></span></div><CavaBars playing={playing} reducedMotion={reducedMotion} /><p className="media-visualizer-note">{ru ? "Декоративная анимация воспроизведения · анализ звука недоступен" : "Decorative playback animation · audio analysis unavailable"}</p></div></> : null}
    <div className="media-player-controls"><button type="button" disabled={status !== "ready"} onClick={play} aria-label={playing ? (ru ? "Пауза" : "Pause") : (ru ? "Воспроизвести" : "Play")}>{playing ? "Ⅱ" : "▶"}</button><label className="media-seek"><span>{mmss(position)}</span><input aria-label={ru ? "Позиция воспроизведения" : "Playback position"} type="range" min="0" max={duration || 1} value={Math.min(position, duration || 0)} disabled={status !== "ready"} onChange={(event) => seek(event.target.value)} /><span>{mmss(duration)}</span></label><button type="button" className={repeat ? "is-selected" : ""} aria-pressed={repeat} onClick={() => setRepeat((value) => !value)} aria-label={ru ? "Повтор трека" : "Repeat track"}>↻</button><button type="button" onClick={() => setMuted((value) => !value)} aria-label={muted ? (ru ? "Включить звук" : "Unmute") : (ru ? "Выключить звук" : "Mute")}>{muted ? "×" : "◖"}</button><input className="media-volume" type="range" min="0" max="1" step="0.01" value={volume} onChange={(event) => setVolume(Number(event.target.value))} aria-label={ru ? "Громкость музыки" : "Music volume"} /></div>
    <p className="media-player-status"><i className={status} />{statusText}<a href={track.permalinkUrl || MEDIA_CONFIG.attributionUrl} target="_blank" rel="noreferrer">{ru ? "Открыть на SoundCloud ↗" : "Open on SoundCloud ↗"}</a></p>
    {embedded && <p className="media-attribution">{ru ? "Плеер SoundCloud встроен с сохранением авторства и ссылки на источник." : "SoundCloud player embedded with source attribution."}</p>}
  </section>;
}
