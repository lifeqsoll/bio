import { HOME_PATH } from "../../filesystem/seed.js";
import { normalizePath } from "../../filesystem/vfs.js";
import { PROFILE } from "../../data/profile.js";

export function createShellSession({
  id = "tty-1",
  cwd = HOME_PATH,
  env = {},
  locale = "en",
  terminalSize = {},
  aliases = {},
  history = [],
  jobs = [],
  startedAt = Date.now(),
} = {}) {
  const language = locale === "ru" ? "ru" : "en";
  const home = typeof env.HOME === "string" && env.HOME ? normalizePath(env.HOME) : HOME_PATH;
  const currentDirectory = normalizePath(cwd ?? env.PWD ?? home);
  return {
    id,
    cwd: currentDirectory,
    env: {
      HOME: home,
      PWD: currentDirectory,
      USER: PROFILE.identity.nickname,
      SHELL: "/bin/copland-sh",
      PATH: "/bin",
      TERM: "xterm-kitty",
      LANG: language === "ru" ? "ru_RU.UTF-8" : "en_US.UTF-8",
      ...env,
      HOME: home,
      PWD: currentDirectory,
    },
    aliases: { ...aliases },
    history: [...history],
    jobs: [...jobs],
    lastExitCode: 0,
    startedAt,
    locale: language,
    terminalSize: {
      columns: Number.isFinite(terminalSize.columns) ? Math.max(20, Math.floor(terminalSize.columns)) : 80,
      rows: Number.isFinite(terminalSize.rows) ? Math.max(5, Math.floor(terminalSize.rows)) : 24,
    },
  };
}
