import { useEffect, useMemo, useState } from "react";
import AppIcon from "../components/icons/AppIcon.jsx";
import { PROJECTS } from "../data/projects.js";
import { WIRED_STORY } from "./story.js";
import { wiredState } from "./wiredState.js";
import { virtualFileSystem } from "../filesystem/vfs.js";
import { HOME_PATH } from "../filesystem/seed.js";

const COPY = {
  en: {
    kicker: "WIRED TERMINAL / LOCAL STORY",
    offline: "CONNECTION: OFFLINE",
    online: "CONNECTION: SIMULATED / LOCAL",
    title: "An unexpected signal reached this terminal.",
    subtitle: "Seven fragments. One return channel. Nothing is sent outside this browser.",
    connect: "ESTABLISH CONNECTION",
    connectHint: "The session state is stored in this browser only.",
    packet: "PACKET",
    of: "OF",
    fragment: "RECEIVED FRAGMENT",
    answer: "RESPONSE",
    answerPlaceholder: "type a response",
    transmit: "TRANSMIT",
    wrong: "The line stays quiet. Check the packet and try again.",
    right: "RESPONSE ACCEPTED. A fragment was saved in Documents.",
    sequence: "This packet is out of sequence. Follow the current signal.",
    disconnected: "Establish the local connection first.",
    hint: "READ LOCAL HINT",
    hideHint: "HIDE HINT",
    hintLabel: `HINT FROM ${HOME_PATH}/.wired`,
    readError: "The local hint file is unavailable.",
    complete: "The line falls quiet. The archive holds seven replies now.",
    ending: "OPEN SECRET ENDING",
    endingLocked: "Explore all four project workspaces and collect their optional fragments to align the side channels.",
    clues: "SIDE CHANNELS",
    projects: "OPEN PROJECT",
    reset: "START OVER",
    resetNote: "Restart clears WIRED progress and discovered side-channel IDs. Unlocked Documents and other files stay in place.",
    files: "VIEW DOCUMENTS",
    filePath: `${HOME_PATH}/Documents/`,
    back: "RETURN TO WIRED",
    endingTag: "SECRET ROUTE / LOCAL ARCHIVE",
    established: "CONNECTION ESTABLISHED",
    accessibleProgress: "Story progress",
    clueFound: "FOUND",
    clueMissing: "NOT FOUND",
  },
  ru: {
    kicker: "WIRED TERMINAL / ЛОКАЛЬНАЯ ИСТОРИЯ",
    offline: "СОЕДИНЕНИЕ: ОТКЛЮЧЕНО",
    online: "СОЕДИНЕНИЕ: СИМУЛЯЦИЯ / ЛОКАЛЬНО",
    title: "Неожиданный сигнал достиг этого терминала.",
    subtitle: "Семь фрагментов. Один обратный канал. Данные не покидают этот браузер.",
    connect: "УСТАНОВИТЬ СОЕДИНЕНИЕ",
    connectHint: "Состояние сессии хранится только в этом браузере.",
    packet: "ПАКЕТ",
    of: "ИЗ",
    fragment: "ПОЛУЧЕН ФРАГМЕНТ",
    answer: "ОТВЕТ",
    answerPlaceholder: "введи ответ",
    transmit: "ПЕРЕДАТЬ",
    wrong: "Линия молчит. Проверь пакет и попробуй ещё раз.",
    right: "ОТВЕТ ПРИНЯТ. Фрагмент сохранён в Documents.",
    sequence: "Пакет вне очереди. Следуй текущему сигналу.",
    disconnected: "Сначала установи локальное соединение.",
    hint: "ЧИТАТЬ ЛОКАЛЬНУЮ ПОДСКАЗКУ",
    hideHint: "СКРЫТЬ ПОДСКАЗКУ",
    hintLabel: `ПОДСКАЗКА ИЗ ${HOME_PATH}/.wired`,
    readError: "Локальный файл подсказки недоступен.",
    complete: "Линия затихает. В архиве теперь семь ответов.",
    ending: "ОТКРЫТЬ СЕКРЕТНУЮ КОНЦОВКУ",
    endingLocked: "Исследуй все четыре проекта и собери их необязательные фрагменты, чтобы соединить боковые каналы.",
    clues: "БОКОВЫЕ КАНАЛЫ",
    projects: "ОТКРЫТЬ ПРОЕКТ",
    reset: "НАЧАТЬ ЗАНОВО",
    resetNote: "Перезапуск очищает прогресс WIRED и найденные боковые каналы. Файлы в Documents и остальные данные остаются.",
    files: "ОТКРЫТЬ ДОКУМЕНТЫ",
    filePath: `${HOME_PATH}/Documents/`,
    back: "ВЕРНУТЬСЯ В WIRED",
    endingTag: "СЕКРЕТНЫЙ МАРШРУТ / ЛОКАЛЬНЫЙ АРХИВ",
    established: "СОЕДИНЕНИЕ УСТАНОВЛЕНО",
    accessibleProgress: "Прогресс истории",
    clueFound: "НАЙДЕН",
    clueMissing: "НЕ НАЙДЕН",
  },
};

function hasReducedMotion() {
  try {
    return document.documentElement.classList.contains("reduce-motion")
      || window.matchMedia("(prefers-reduced-motion: reduce)").matches
      || window.localStorage.getItem("navi-reduced-motion-v1") === "true";
  } catch {
    return false;
  }
}

export default function WiredApp({ lang, onOpen }) {
  const locale = lang === "ru" ? "ru" : "en";
  const text = COPY[locale];
  const [revision, setRevision] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [hint, setHint] = useState("");
  const [hintOpen, setHintOpen] = useState(false);
  const [secret, setSecret] = useState(false);
  const [printedText, setPrintedText] = useState("");
  const [reducedMotion, setReducedMotion] = useState(hasReducedMotion);
  const progress = useMemo(() => wiredState.getProgress(), [revision]);
  const current = WIRED_STORY.levels.find((item) => item.id === progress.currentLevelId);
  const narrative = secret
    ? WIRED_STORY.secretEnding.body[locale]
    : current
      ? current.narrative[locale]
      : progress.complete
        ? text.complete
        : "";

  useEffect(() => wiredState.subscribe(() => setRevision((value) => value + 1)), []);

  useEffect(() => {
    const updateMotion = () => setReducedMotion(hasReducedMotion());
    window.addEventListener("navi-preferences-change", updateMotion);
    window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.("change", updateMotion);
    return () => {
      window.removeEventListener("navi-preferences-change", updateMotion);
      window.matchMedia("(prefers-reduced-motion: reduce)").removeEventListener?.("change", updateMotion);
    };
  }, []);

  useEffect(() => {
    setHint("");
    setHintOpen(false);
    setAnswer("");
  }, [current?.id, progress.complete, secret]);

  useEffect(() => {
    if (!progress.connected || !narrative || reducedMotion) {
      setPrintedText(narrative);
      return undefined;
    }
    setPrintedText("");
    let position = 0;
    const timer = window.setInterval(() => {
      position += 1;
      setPrintedText(narrative.slice(0, position));
      if (position >= narrative.length) window.clearInterval(timer);
    }, 17);
    return () => window.clearInterval(timer);
  }, [narrative, progress.connected, reducedMotion]);

  const toggleHint = () => {
    if (hintOpen) {
      setHintOpen(false);
      return;
    }
    try {
      const hintFile = virtualFileSystem.readFile(current.hintPath);
      const [english, russian] = hintFile.split(/\n\nRU\n/);
      setHint(locale === "ru" ? russian?.replace(/^EN\n/, "") : english?.replace(/^EN\n/, ""));
      setHintOpen(true);
    } catch {
      setHint(text.readError);
      setHintOpen(true);
    }
  };

  const submit = (event) => {
    event.preventDefault();
    const result = wiredState.submitAnswer(current?.id, answer);
    if (result.status === "correct") {
      setFeedback(text.right);
      setAnswer("");
    } else if (result.status === "incorrect") setFeedback(text.wrong);
    else if (result.status === "out-of-sequence") setFeedback(text.sequence);
    else if (result.status === "not-connected") setFeedback(text.disconnected);
    else if (result.status === "storage-error") setFeedback(locale === "ru" ? "Не удалось сохранить фрагмент в виртуальную файловую систему." : "The fragment could not be saved to the virtual filesystem.");
    else setFeedback(text.complete);
  };

  const startOver = () => {
    wiredState.restart();
    setSecret(false);
    setFeedback("");
  };

  const openEnding = () => {
    const result = wiredState.openSecretEnding();
    if (result.status === "opened") setSecret(true);
  };

  return <div className="wired-app">
    <header className="wired-heading">
      <div><span className="app-kicker">{text.kicker}</span><h2>WIRED TERMINAL</h2></div>
      <span className={`wired-connection ${progress.connected ? "is-connected" : ""}`}><i />{progress.connected ? text.online : text.offline}</span>
    </header>

    {!progress.connected ? <section className="wired-intro">
      <span className="wired-node-mark" aria-hidden="true"><AppIcon name="wired" size={36} /></span>
      <p>{text.title}</p>
      <small>{text.subtitle}</small>
      <button type="button" className="wired-action" onClick={() => wiredState.connect()}>{text.connect}<b>↗</b></button>
      <small>{text.connectHint}</small>
    </section> : secret ? <section className="wired-secret">
      <span className="app-kicker">{text.endingTag}</span>
      <h3>{WIRED_STORY.secretEnding.title[locale]}</h3>
      <p className="wired-typewriter">{printedText}<span aria-hidden="true">▌</span></p>
      <button type="button" onClick={() => setSecret(false)}>{text.back}</button>
    </section> : <section className="wired-stage">
      <div className="wired-progress-meta"><span>{progress.complete ? text.established : `${text.packet} ${String(progress.currentIndex + 1).padStart(2, "0")} ${text.of} ${String(progress.levelCount).padStart(2, "0")}`}</span><small>{progress.solvedIds.length}/{progress.levelCount} {text.accessibleProgress}</small></div>
      <div className="wired-progress-track" aria-label={`${progress.solvedIds.length} of ${progress.levelCount} levels solved`}>
        {WIRED_STORY.levels.map((item, index) => <span key={item.id} className={progress.solvedIds.includes(item.id) ? "is-solved" : index === progress.currentIndex ? "is-current" : ""} />)}
      </div>
      <p className="wired-typewriter" aria-live="off">{printedText}<span aria-hidden="true">{progress.complete ? "" : "▌"}</span></p>
      {progress.fragments.length > 0 && <aside className="wired-received-fragment"><span className="app-kicker">{text.fragment} / {String(progress.fragments.length).padStart(2, "0")}</span><p>{progress.fragments.at(-1).content[locale]}</p><small>{text.filePath}{progress.fragments.at(-1).fileName}</small></aside>}
      {current && <>
        <div className="wired-prompt-block"><span className="app-kicker">{text.answer} / {current.id.toUpperCase()}</span><p>{current.prompt[locale]}</p></div>
        <form className="wired-answer-form" onSubmit={submit}>
          <label htmlFor="wired-answer">{text.answer}</label>
          <div><input id="wired-answer" value={answer} onChange={(event) => { setAnswer(event.target.value); if (feedback) setFeedback(""); }} placeholder={text.answerPlaceholder} autoComplete="off" spellCheck="false" /><button type="submit">{text.transmit}<b>↗</b></button></div>
        </form>
        <button type="button" className="wired-hint-toggle" onClick={toggleHint}>{hintOpen ? text.hideHint : text.hint}</button>
        {hintOpen && <aside className="wired-hint"><span>{text.hintLabel} / {current.id}</span><p>{hint}</p></aside>}
      </>}
      {progress.complete && <div className="wired-completion"><p>{text.complete}</p><button type="button" onClick={() => onOpen?.("files")}>{text.files}<b>↗</b></button></div>}
      {feedback && <p className="wired-feedback" role="status" aria-live="polite">{feedback}</p>}
    </section>}

    <section className="wired-side-channels">
      <div className="wired-side-heading"><span>{text.clues}</span><small>{progress.discoveredClues.length}/{WIRED_STORY.projects.length}</small></div>
      <ul>{WIRED_STORY.projects.map((id) => {
        const project = PROJECTS[id];
        const found = progress.discoveredClues.includes(id);
        return <li key={id}><span className={found ? "is-found" : ""}><AppIcon name={id} size={16} />{project.name}</span><small>{found ? text.clueFound : text.clueMissing}</small>{!found && <button type="button" onClick={() => onOpen?.(id)}>{text.projects}</button>}</li>;
      })}</ul>
      {progress.secretEndingAvailable && !secret && <button type="button" className="wired-secret-action" onClick={openEnding}>{text.ending}<b>↗</b></button>}
      {!progress.secretEndingAvailable && <p className="wired-secret-requirement">{text.endingLocked}</p>}
    </section>

    <footer className="wired-footer"><div><button type="button" onClick={startOver}>{text.reset}</button><small>{text.resetNote}</small></div><small>{progress.connected ? `${progress.solvedIds.length} / ${progress.levelCount}` : "NODE_07 / OFFLINE"}</small></footer>
  </div>;
}
