import { useEffect, useState } from "react";
import { PROFILE } from "../data/profile.js";
import { NAVI_CONFIG } from "../config/navi.js";
import AppIcon from "../components/icons/AppIcon.jsx";
import { useAudio } from "../audio/AudioProvider.jsx";

const IDLE_MESSAGES = {
  en: ["SYSTEM IDLE", "NAVI STANDBY", "WIRED CONNECTED", "AWAITING INPUT"],
  ru: ["СИСТЕМА ОЖИДАЕТ", "NAVI В РЕЖИМЕ ОЖИДАНИЯ", "СВЯЗЬ WIRED УСТАНОВЛЕНА", "ОЖИДАНИЕ ВВОДА"],
};

function formatClock(date, locale) {
  return new Intl.DateTimeFormat(locale === "ru" ? "ru-RU" : "en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(date);
}

export default function LifecycleScreen({ state, lang, onResume, onPowerOn }) {
  const { playing, position, track } = useAudio();
  const [now, setNow] = useState(() => new Date());
  const [messageIndex, setMessageIndex] = useState(0);
  const active = ["SCREENSAVER", "LOCKED", "SHUTDOWN", "OFF"].includes(state);

  useEffect(() => {
    if (!active) return undefined;
    let index = 0;
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    const messageTimer = state === "SCREENSAVER" ? window.setInterval(() => { index = (index + 1) % IDLE_MESSAGES[lang].length; setMessageIndex(index); }, 5200) : 0;
    return () => { window.clearInterval(timer); if (messageTimer) window.clearInterval(messageTimer); };
  }, [active, lang, state]);

  if (!active) return null;
  const ru = lang === "ru";
  const date = new Intl.DateTimeFormat(ru ? "ru-RU" : "en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now);
  const status = state === "LOCKED" ? (ru ? "СЕАНС ЗАБЛОКИРОВАН" : "SESSION LOCKED") : state === "SHUTDOWN" ? (ru ? "ЗАВЕРШЕНИЕ СЕАНСА" : "ENDING SESSION") : state === "OFF" ? (ru ? "COPLAND ВЫКЛЮЧЕНА" : "COPLAND IS OFF") : IDLE_MESSAGES[lang][messageIndex];
  const instruction = state === "LOCKED" ? (ru ? "НАЖМИТЕ ЛЮБУЮ КЛАВИШУ, ЧТОБЫ РАЗБЛОКИРОВАТЬ" : "PRESS ANY KEY TO UNLOCK") : (ru ? "НАЖМИТЕ ЛЮБУЮ КЛАВИШУ, ЧТОБЫ ВЕРНУТЬСЯ" : "PRESS ANY KEY TO RESUME");
  return <section className={`lifecycle-screen lifecycle-${state.toLowerCase()}`} role="dialog" aria-modal="true" aria-label={state === "LOCKED" ? (ru ? "Экран блокировки" : "Lock screen") : (ru ? "Заставка Copland" : "Copland screensaver")}>
    <header className="lifecycle-screen-head"><span><AppIcon name="emblem" size={18} /> COPLAND OS / NAVI</span><small>{state === "SCREENSAVER" ? "STANDBY" : state === "LOCKED" ? "LOCKED" : state}</small></header>
    <div className="lifecycle-screen-center"><span className="lifecycle-status"><i />{status}</span><time>{formatClock(now, lang)}</time><span className="lifecycle-date">{date}</span><h1>{PROFILE.identity.nickname.toUpperCase()}</h1><p className="lifecycle-session">{PROFILE.role[ru ? "ru" : "en"]} · {NAVI_CONFIG.systemName}</p>
      {playing && <div className="lifecycle-now-playing"><AppIcon name="media" size={15} /><span><small>{ru ? "СЕЙЧАС ИГРАЕТ" : "NOW PLAYING"}</small><strong>{track.title} · {track.artist}</strong><i>{Math.floor(position / 60).toString().padStart(2, "0")}:{Math.floor(position % 60).toString().padStart(2, "0")}</i></span><div className="lifecycle-cava" aria-label={ru ? "Декоративная анимация, не анализ спектра" : "Decorative animation, not spectrum analysis"}>{Array.from({ length: 24 }, (_, index) => <i key={index} style={{ "--bar-index": index }} />)}</div></div>}
      {state === "OFF" ? <button className="lifecycle-power" type="button" onClick={onPowerOn}><AppIcon name="emblem" size={17} />{ru ? "ВКЛЮЧИТЬ" : "POWER ON"}</button> : state === "SHUTDOWN" ? <p className="lifecycle-shutdown-message">{ru ? "МЕХАНИЗМ СВОДИТ СИГНАЛ К ЯДРУ…" : "THE MECHANISM IS FOLDING BACK TO ITS CORE…"}</p> : <><p className="lifecycle-prompt">{instruction}</p><button className="lifecycle-resume" type="button" onClick={onResume}>{state === "LOCKED" ? (ru ? "РАЗБЛОКИРОВАТЬ" : "UNLOCK") : (ru ? "ВЕРНУТЬСЯ" : "RESUME")}</button></>}
    </div>
    <footer className="lifecycle-screen-foot"><span>{ru ? "УКАЗАТЕЛЬ МОЖНО СВОБОДНО ПЕРЕМЕЩАТЬ" : "POINTER REMAINS UNRESTRICTED"}</span><span>NO DATA TRANSMISSION</span></footer>
  </section>;
}
