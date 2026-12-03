import { WIRED_STORY, normalizeWiredAnswer } from "./story.js";
import { getBrowserStorage, virtualFileSystem } from "../filesystem/vfs.js";
import { HOME_PATH } from "../filesystem/seed.js";

export const WIRED_STORAGE_KEY = "copland-wired-progress-v1";
const STATE_VERSION = 1;

function readSaved(storage, story) {
  try {
    const raw = storage?.getItem(WIRED_STORAGE_KEY);
    if (!raw) return { connected: false, solvedIds: [], discoveredClues: [], secretEndingSeen: false };
    const value = JSON.parse(raw);
    const levelIds = new Set(story.levels.map((item) => item.id));
    const projectIds = new Set(story.projects);
    const solvedIds = Array.isArray(value?.solvedIds) ? value.solvedIds.filter((id, index, all) => levelIds.has(id) && all.indexOf(id) === index) : [];
    const orderedSolved = story.levels.filter((item) => solvedIds.includes(item.id)).map((item) => item.id);
    const contiguous = [];
    for (const id of orderedSolved) {
      if (story.levels[contiguous.length]?.id !== id) break;
      contiguous.push(id);
    }
    const discoveredClues = Array.isArray(value?.discoveredClues) ? value.discoveredClues.filter((id, index, all) => projectIds.has(id) && all.indexOf(id) === index) : [];
    return {
      connected: value?.version === STATE_VERSION && Boolean(value.connected),
      solvedIds: contiguous,
      discoveredClues,
      secretEndingSeen: contiguous.length === story.levels.length
        && story.projects.every((id) => discoveredClues.includes(id))
        && Boolean(value?.secretEndingSeen),
    };
  } catch {
    return { connected: false, solvedIds: [], discoveredClues: [], secretEndingSeen: false };
  }
}

export function createWiredState({ storage = getBrowserStorage(), vfs = virtualFileSystem, story = WIRED_STORY } = {}) {
  let state = readSaved(storage, story);
  const listeners = new Set();

  const persist = () => {
    if (!storage) return;
    try {
      storage.setItem(WIRED_STORAGE_KEY, JSON.stringify({ version: STATE_VERSION, ...state }));
    } catch {
      // The game remains usable for this session if browser storage is unavailable.
    }
  };
  const emit = () => { for (const listener of listeners) { try { listener(); } catch { /* observers cannot break a game transition */ } } };
  const update = (next) => { state = next; persist(); emit(); };
  const currentLevel = () => story.levels[state.solvedIds.length] ?? null;
  const secretEndingAvailable = () => state.solvedIds.length === story.levels.length && story.projects.every((id) => state.discoveredClues.includes(id));

  const api = {
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    getProgress() {
      const current = currentLevel();
      return {
        connected: state.connected,
        currentIndex: state.solvedIds.length,
        currentLevelId: current?.id ?? null,
        levelCount: story.levels.length,
        solvedIds: [...state.solvedIds],
        fragments: state.solvedIds.map((id) => story.levels.find((item) => item.id === id)?.fragment).filter(Boolean),
        complete: state.solvedIds.length === story.levels.length,
        discoveredClues: [...state.discoveredClues],
        secretEndingAvailable: secretEndingAvailable(),
        secretEndingSeen: state.secretEndingSeen,
        secretEnding: state.secretEndingSeen ? story.secretEnding : null,
      };
    },
    connect() {
      if (!state.connected) update({ ...state, connected: true });
      return { status: "connected", progress: api.getProgress() };
    },
    submitAnswer(levelId, answer) {
      if (!state.connected) return { status: "not-connected", progress: api.getProgress() };
      const current = currentLevel();
      if (!current) return { status: "complete", progress: api.getProgress() };
      if (current.id !== levelId) return { status: "out-of-sequence", progress: api.getProgress() };
      const normalized = normalizeWiredAnswer(answer);
      if (!normalized || !current.answers.some((accepted) => normalizeWiredAnswer(accepted) === normalized)) {
        return { status: "incorrect", progress: api.getProgress() };
      }
      try {
        api.unlockWiredFile(current.fragment.id);
      } catch (error) {
        return { status: "storage-error", error, progress: api.getProgress() };
      }
      update({ ...state, connected: true, solvedIds: [...state.solvedIds, current.id] });
      return { status: "correct", fragment: current.fragment, progress: api.getProgress() };
    },
    discoverProjectClue(projectId) {
      if (!story.projects.includes(projectId)) return { status: "unknown-project", clues: api.getDiscoveredClues() };
      if (state.discoveredClues.includes(projectId)) return { status: "already-discovered", clues: api.getDiscoveredClues() };
      update({ ...state, discoveredClues: [...state.discoveredClues, projectId] });
      return { status: "discovered", clues: api.getDiscoveredClues() };
    },
    getDiscoveredClues() { return [...state.discoveredClues]; },
    unlockWiredFile(fragmentId) {
      const fragment = story.levels.map((item) => item.fragment).find((item) => item.id === fragmentId);
      if (!fragment) return { status: "unknown-fragment" };
      const path = `${HOME_PATH}/Documents/${fragment.fileName}`;
      const existing = vfs.stat(path);
      if (existing) return { status: "already-present", path };
      const content = typeof fragment.content === "string" ? fragment.content : `${fragment.content.en}\n\n${fragment.content.ru}`;
      vfs.writeFile(path, content, { mimeType: "text/plain" });
      return { status: "unlocked", path };
    },
    openSecretEnding() {
      if (!secretEndingAvailable()) return { status: "locked", progress: api.getProgress() };
      if (!state.secretEndingSeen) update({ ...state, secretEndingSeen: true });
      return { status: "opened", ending: story.secretEnding, progress: api.getProgress() };
    },
    restart() {
      state = { connected: false, solvedIds: [], discoveredClues: [], secretEndingSeen: false };
      try { storage?.removeItem(WIRED_STORAGE_KEY); } catch { /* session state is still reset */ }
      emit();
      return api.getProgress();
    },
  };
  return api;
}

export const wiredState = createWiredState();

if (typeof window !== "undefined") {
  window.addEventListener("copland:wired-clue", (event) => {
    wiredState.discoverProjectClue(event.detail?.projectId);
  });
}
