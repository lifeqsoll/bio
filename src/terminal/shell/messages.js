const MESSAGES = {
  en: {
    unknownCommand: (name) => `copland-sh: ${name}: command not found`,
    parseError: (detail) => `Syntax error: ${detail}`,
    commandError: (detail) => `Command failed: ${detail}`,
    fileError: (detail) => `Virtual filesystem error: ${detail}`,
    outputLimit: "[output truncated: virtual shell output limit reached]\n",
    commandLimit: "Command limit reached for one input.\n",
    pipelineLimit: "Pipeline limit reached for one input.\n",
    interrupted: "^C\n",
    completionError: "Cannot complete this path in the virtual filesystem.",
  },
  ru: {
    unknownCommand: (name) => `copland-sh: ${name}: команда не найдена`,
    parseError: (detail) => `Синтаксическая ошибка: ${detail}`,
    commandError: (detail) => `Команда завершилась с ошибкой: ${detail}`,
    fileError: (detail) => `Ошибка виртуальной файловой системы: ${detail}`,
    outputLimit: "[вывод сокращён: достигнут лимит виртуальной оболочки]\n",
    commandLimit: "Достигнут лимит команд для одного ввода.\n",
    pipelineLimit: "Достигнут лимит этапов конвейера.\n",
    interrupted: "^C\n",
    completionError: "Этот путь нельзя дополнить в виртуальной файловой системе.",
  },
};

export function resolveShellLocale(session = {}) {
  const lang = String(session.env?.LANG ?? "").toLowerCase();
  if (/^(en|en[_-])/.test(lang)) return "en";
  if (/^(ru|ru[_-])/.test(lang)) return "ru";
  return session.locale === "ru" ? "ru" : "en";
}

export function shellMessage(session, key, ...args) {
  const table = MESSAGES[resolveShellLocale(session)];
  const value = table[key];
  return typeof value === "function" ? value(...args) : value ?? String(key);
}
