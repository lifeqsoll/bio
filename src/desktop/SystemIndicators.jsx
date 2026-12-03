import { useEffect, useState } from "react";

function formatTime(date, lang) {
  return new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(date);
}

function formatDate(date, lang) {
  return new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

export default function SystemIndicators({ lang }) {
  const [now, setNow] = useState(() => new Date());
  const [uptime, setUptime] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const tick = () => { setNow(new Date()); setUptime(Math.floor((Date.now() - start) / 1000)); };
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);
  const hours = String(Math.floor(uptime / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((uptime % 3600) / 60)).padStart(2, "0");
  const seconds = String(uptime % 60).padStart(2, "0");
  return (
    <div className="system-indicators">
      <div className="system-status" aria-label={lang === "ru" ? "Виртуальный статус системы" : "Virtual system status"}><span><i /> NAVI / ACTIVE</span><span>SESSION {hours}:{minutes}:{seconds}</span></div>
      <div className="system-clock"><span>{formatDate(now, lang)}</span><strong>{formatTime(now, lang)}</strong></div>
      <span className="indicator-tag">VIRTUAL<br />ENVIRONMENT</span>
    </div>
  );
}
