function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

export const PROFILE = deepFreeze({
  identity: {
    nickname: "emosensei",
    username: "lifeqsoll",
    age: 17,
  },
  education: {
    en: "High school student",
    ru: "Старшеклассник",
  },
  role: {
    en: "AI & ML Developer",
    ru: "Разработчик AI и ML",
  },
  developmentEnvironment: {
    operatingSystem: "Arch Linux",
    mainLanguages: ["Python", "Rust"],
    editor: "Visual Studio Code",
    terminal: "Kitty",
    compositor: "Hyprland",
    desktopShell: "Caelestia",
  },
  spokenLanguages: ["English", "Russian"],
  about: {
    en: "I am a high school student and AI & ML developer focused on computer vision, machine learning, cybersecurity, and systems engineering.",
    ru: "Я школьник и разработчик в области AI и ML. Мои направления — компьютерное зрение, машинное обучение, кибербезопасность и системная инженерия.",
  },
  focusAreas: [
    { en: "Deep Learning", ru: "Глубокое обучение" },
    { en: "Computer Vision", ru: "Компьютерное зрение" },
    { en: "Multimodal Learning", ru: "Мультимодальное обучение" },
    { en: "OpenCLIP / Vision-Language Models", ru: "OpenCLIP / модели «зрение — язык»" },
    { en: "Linux Security", ru: "Безопасность Linux" },
    { en: "Security Automation", ru: "Автоматизация безопасности" },
    { en: "Systems Engineering", ru: "Системная инженерия" },
    { en: "Rust and low-level development", ru: "Rust и низкоуровневая разработка" },
  ],
  research: {
    en: "Current interests include robust computer vision, multimodal learning, anomaly detection, Linux security tooling, and systems engineering. These are areas of study, not claims of published research.",
    ru: "Интересуюсь надёжным компьютерным зрением, мультимодальным обучением, обнаружением аномалий, инструментами безопасности Linux и системной инженерией. Это направления изучения, а не заявления о публикациях.",
  },
  achievements: [
    {
      id: "roai-2026",
      title: { en: "ROAI 2026", ru: "ROAI 2026" },
      en: "74th of 43,023 participants; completed the proctored main stage.",
      ru: "74-е место из 43 023 участников; пройден основной этап с прокторингом.",
    },
    {
      id: "international-ai-challenge",
      title: { en: "International AI Challenge", ru: "International AI Challenge" },
      en: "Main-stage participant.",
      ru: "Участник основного этапа.",
    },
  ],
  currentWorkProjectIds: ["rustcraft", "pentagra"],
  contacts: [
    { id: "github", label: { en: "GitHub", ru: "GitHub" }, value: "github.com/lifeqsoll", href: "https://github.com/lifeqsoll" },
    { id: "telegram", label: { en: "Telegram", ru: "Telegram" }, value: "@emosensei", href: "https://t.me/emosensei" },
    { id: "x", label: { en: "X", ru: "X" }, value: "@lifeqsoll", href: "https://x.com/lifeqsoll" },
    { id: "email", label: { en: "Email", ru: "Почта" }, value: "lifeqsoll@gmail.com", href: "mailto:lifeqsoll@gmail.com" },
  ],
});

const PRESENTATION = {
  en: {
    title: "USER IDENTIFICATION",
    sections: {
      identity: "IDENTITY",
      environment: "DEVELOPMENT ENVIRONMENT",
      spokenLanguages: "LANGUAGES SPOKEN",
      focusAreas: "FOCUS AREAS",
      achievements: "ACHIEVEMENTS",
      currentWork: "CURRENTLY WORKING ON",
      contacts: "CONTACT",
      about: "ABOUT",
      research: "RESEARCH INTERESTS",
    },
    fields: {
      nickname: "Nickname",
      username: "GitHub username",
      age: "Age",
      education: "Education",
      role: "Role",
      operatingSystem: "Operating system",
      mainLanguages: "Main languages",
      editor: "Editor",
      terminal: "Terminal",
      compositor: "Wayland compositor",
      desktopShell: "Desktop shell",
      runtime: "Virtual environment",
    },
    runtimeDescription: "Browser simulation",
  },
  ru: {
    title: "ИДЕНТИФИКАЦИЯ ПОЛЬЗОВАТЕЛЯ",
    sections: {
      identity: "ПРОФИЛЬ",
      environment: "СРЕДА РАЗРАБОТКИ",
      spokenLanguages: "ЯЗЫКИ ОБЩЕНИЯ",
      focusAreas: "НАПРАВЛЕНИЯ",
      achievements: "ДОСТИЖЕНИЯ",
      currentWork: "ТЕКУЩАЯ РАБОТА",
      contacts: "КОНТАКТЫ",
      about: "ОБО МНЕ",
      research: "ИНТЕРЕСЫ",
    },
    fields: {
      nickname: "Псевдоним",
      username: "Имя на GitHub",
      age: "Возраст",
      education: "Образование",
      role: "Роль",
      operatingSystem: "Операционная система",
      mainLanguages: "Основные языки программирования",
      editor: "Редактор",
      terminal: "Терминал",
      compositor: "Wayland-композитор",
      desktopShell: "Оболочка рабочего стола",
      runtime: "Виртуальная среда",
    },
    runtimeDescription: "Браузерная симуляция",
  },
};

function configuredOptionalFields(profile, labels) {
  return ["institution", "location"].flatMap((key) => {
    const value = profile[key];
    return typeof value === "string" && value.trim()
      ? [{ key, label: labels.fields[key] ?? key, value: value.trim() }]
      : [];
  });
}

export function getProfilePresentation(locale = "en", profile = PROFILE) {
  const lang = locale === "ru" ? "ru" : "en";
  const labels = PRESENTATION[lang];
  const environment = profile.developmentEnvironment;
  const identityFields = [
    { key: "nickname", label: labels.fields.nickname, value: profile.identity.nickname },
    { key: "username", label: labels.fields.username, value: profile.identity.username },
    { key: "age", label: labels.fields.age, value: String(profile.identity.age) },
    { key: "education", label: labels.fields.education, value: profile.education[lang] },
    { key: "role", label: labels.fields.role, value: profile.role[lang] },
    ...configuredOptionalFields(profile, labels),
  ];
  const environmentFields = [
    { key: "operatingSystem", label: labels.fields.operatingSystem, value: environment.operatingSystem },
    { key: "mainLanguages", label: labels.fields.mainLanguages, value: environment.mainLanguages.join(", ") },
    { key: "editor", label: labels.fields.editor, value: environment.editor },
    { key: "terminal", label: labels.fields.terminal, value: environment.terminal },
    { key: "compositor", label: labels.fields.compositor, value: environment.compositor },
    { key: "desktopShell", label: labels.fields.desktopShell, value: environment.desktopShell },
  ];
  const spoken = lang === "ru" ? ["Английский", "Русский"] : profile.spokenLanguages;

  return {
    locale: lang,
    title: labels.title,
    sections: [
      { id: "identity", title: labels.sections.identity, fields: identityFields },
      { id: "environment", title: labels.sections.environment, fields: environmentFields },
      { id: "spokenLanguages", title: labels.sections.spokenLanguages, items: spoken },
      { id: "focusAreas", title: labels.sections.focusAreas, items: profile.focusAreas.map((item) => item[lang]) },
      { id: "achievements", title: labels.sections.achievements, items: profile.achievements.map((item) => ({ title: item.title[lang], detail: item[lang] })) },
      { id: "currentWork", title: labels.sections.currentWork, projectIds: [...profile.currentWorkProjectIds] },
      { id: "contacts", title: labels.sections.contacts, items: profile.contacts.map((item) => ({ id: item.id, label: item.label[lang], value: item.value, href: item.href })) },
      { id: "about", title: labels.sections.about, body: profile.about[lang] },
      { id: "research", title: labels.sections.research, body: profile.research[lang] },
    ],
    runtime: {
      label: labels.fields.runtime,
      name: "Copland OS Enterprise",
      description: labels.runtimeDescription,
    },
  };
}
