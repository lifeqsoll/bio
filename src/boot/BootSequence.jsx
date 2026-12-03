import { useEffect, useMemo, useState } from "react";

const lines = {
  en: [
    { type: "intro", text: "WIRED OS / x86_64" },
    { type: "plain", text: "Initializing virtual environment..." },
    { type: "ok", text: "Reached target Local File Systems." },
    { type: "ok", text: "Started Virtual Device Manager." },
    { type: "ok", text: "Mounted /home/emosensei." },
    { type: "ok", text: "Initialized signal processing subsystem." },
    { type: "ok", signal: true, text: "Loaded SysSpectogram module." },
    { type: "ok", text: "Loaded PENTAGRA workspace." },
    { type: "ok", text: "Loaded Gavel AI inference interface." },
    { type: "ok", text: "Loaded RustCraft-PSP environment." },
    { type: "ok", text: "Started Spectrogram Rendering Service." },
    { type: "ok", text: "Established connection to WIRED." },
    { type: "welcome", text: "Welcome to WIRED OS." },
    { type: "plain", text: "emosensei@wired login: guest" },
    { type: "ok", text: "Authentication successful." },
    { type: "plain", text: "Starting interactive session..." },
  ],
  ru: [
    { type: "intro", text: "WIRED OS / x86_64" },
    { type: "plain", text: "Инициализация виртуальной среды..." },
    { type: "ok", text: "Достигнута цель локальных файловых систем." },
    { type: "ok", text: "Запущен менеджер виртуальных устройств." },
    { type: "ok", text: "Подключен /home/emosensei." },
    { type: "ok", text: "Подсистема обработки сигналов инициализирована." },
    { type: "ok", signal: true, text: "Загружен модуль SysSpectogram." },
    { type: "ok", text: "Подготовлено пространство PENTAGRA." },
    { type: "ok", text: "Загружен интерфейс Gavel AI." },
    { type: "ok", text: "Подготовлена среда RustCraft-PSP." },
    { type: "ok", text: "Запущена служба отрисовки спектрограммы." },
    { type: "ok", text: "Установлено соединение с WIRED." },
    { type: "welcome", text: "Добро пожаловать в WIRED OS." },
    { type: "plain", text: "emosensei@wired login: guest" },
    { type: "ok", text: "Аутентификация успешна." },
    { type: "plain", text: "Запуск интерактивного сеанса..." },
  ],
};

const delays = [260, 330, 350, 310, 340, 320, 330, 320, 350, 310, 360, 420, 360, 320, 390];

export default function BootSequence({ active, lang = "en", onComplete, onSignalReady }) {
  const [shown, setShown] = useState(0);
  const sequence = useMemo(() => lines[lang] ?? lines.en, [lang]);

  useEffect(() => {
    if (!active) return undefined;
    let timer;
    let index = 0;
    setShown(0);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const revealNext = () => {
      if (index >= sequence.length) {
        timer = window.setTimeout(onComplete, reduced ? 100 : 280);
        return;
      }
      const line = sequence[index];
      setShown(index + 1);
      if (line.signal) onSignalReady();
      const delay = reduced ? 40 : (delays[index] ?? 320);
      index += 1;
      timer = window.setTimeout(revealNext, delay);
    };
    timer = window.setTimeout(revealNext, reduced ? 20 : 180);
    return () => window.clearTimeout(timer);
  }, [active, lang, onComplete, onSignalReady, sequence]);

  if (!active) return null;
  const ru = lang === "ru";
  return (
    <div className="boot-screen" role="dialog" aria-modal="true" aria-label={ru ? "Виртуальная последовательность загрузки" : "Virtual boot sequence"}>
      <div className="boot-terminal">
        <div className="boot-meta">
          <span>{ru ? "ВИРТУАЛЬНАЯ СРЕДА · НЕ ЗАГРУЗКА УСТРОЙСТВА" : "VIRTUAL ENVIRONMENT · NOT A DEVICE BOOT"}</span>
          <button type="button" className="boot-skip" onClick={onComplete}>{ru ? "Пропустить →" : "Skip →"}</button>
        </div>
        <div className="boot-lines" aria-live="polite" aria-relevant="additions">
          {sequence.slice(0, shown).map((line, index) => (
            <p className={`boot-line boot-${line.type}`} key={`${index}-${line.text}`}>
              {line.type === "ok" && <><span className="boot-ok">[ OK ]</span> </>}
              {line.text}
            </p>
          ))}
        </div>
        <div className="boot-progress" aria-hidden="true"><span style={{ width: `${Math.round((shown / sequence.length) * 100)}%` }} /></div>
      </div>
    </div>
  );
}
