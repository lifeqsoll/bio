import { routeFor } from "../routing.js";
import { PROFILE } from "../data/profile.js";

const navItems = [
  ["terminal", { en: "Terminal", ru: "Терминал" }],
  ["projects", { en: "Projects", ru: "Проекты" }],
  ["about", { en: "About", ru: "Обо мне" }],
  ["contact", { en: "Contact", ru: "Контакты" }],
];

export default function Navigation({ lang, onLanguageChange, route }) {
  const label = lang === "ru" ? "ru" : "en";
  return (
    <header className="topbar">
      <a className="brand" href={routeFor("home")} aria-label="WIRED OS home">
        {PROFILE.identity.username}<span className="brand-mark"> / wired</span>
      </a>
      <nav className="nav-links" aria-label={label === "ru" ? "Основная навигация" : "Main navigation"}>
        {navItems.map(([page, names]) => (
          <a
            href={routeFor(page)}
            aria-current={route.page === page || (page === "projects" && route.page === "project") ? "page" : undefined}
            key={page}
          >
            {names[label]}
          </a>
        ))}
      </nav>
      <div className="lang-switch" aria-label="Language">
        <button type="button" aria-pressed={label === "en"} onClick={() => onLanguageChange("en")}>EN</button>
        <button type="button" aria-pressed={label === "ru"} onClick={() => onLanguageChange("ru")}>RU</button>
      </div>
    </header>
  );
}
