import Navigation from "./Navigation.jsx";

export default function AppShell({ children, lang, onLanguageChange, route, navigate }) {
  return (
    <div className="app-shell">
      <Navigation lang={lang} onLanguageChange={onLanguageChange} route={route} navigate={navigate} />
      <main className="app-main" id="main-content" tabIndex={-1}>
        {children}
      </main>
      <footer className="shell-footer">
        <span>WIRED OS / PERSONAL INTERFACE</span>
        <span>VIRTUAL ENVIRONMENT · BROWSER ONLY</span>
      </footer>
    </div>
  );
}
