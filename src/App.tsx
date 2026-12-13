import { useEffect, useState } from "react";
import { t } from "./i18n";
import { RequestsList } from "./components/RequestsList";
import { QuoteForm } from "./components/QuoteForm";
import { SettingsPage } from "./components/SettingsPage";
import { DEFAULT_SETTINGS } from "./config";
import { loadRequests, loadSettings, saveRequests, saveSettings } from "./storage";
import type { ServiceRequest, Settings } from "./types";

type Tab = "quote" | "requests" | "settings";

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [requests, setRequests] = useState<ServiceRequest[]>(loadRequests);
  const [tab, setTab] = useState<Tab>("quote");

  useEffect(() => {
    document.documentElement.lang = settings.language;
    document.documentElement.dir = "ltr";
    document.title = t("appTitle", settings.language);
  }, [settings.language]);

  function persistRequests(next: ServiceRequest[]): boolean {
    const saved = saveRequests(next);
    setRequests(next);
    return saved;
  }

  function persistSettings(next: Settings): boolean {
    const saved = saveSettings(next);
    setSettings(next);
    return saved;
  }

  function resetSettings(): boolean {
    const defaults = { ...DEFAULT_SETTINGS, serviceRates: { ...DEFAULT_SETTINGS.serviceRates } };
    return persistSettings(defaults);
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="./" onClick={(event) => { event.preventDefault(); setTab("quote"); }}>
          <span className="brand-mark" aria-hidden="true">Q</span>
          <span>{t("appTitle", settings.language)}</span>
        </a>
        <nav className="tab-nav" aria-label={t("mainNavigation", settings.language)}>
          {([
            ["quote", "tabQuote"],
            ["requests", "tabRequests"],
            ["settings", "tabSettings"],
          ] as const).map(([id, label]) => (
            <button key={id} type="button" className={`nav-tab ${tab === id ? "active" : ""}`} aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}>
              {t(label, settings.language)}
              {id === "requests" && requests.length > 0 && <span className="nav-count">{new Intl.NumberFormat(settings.language === "hi" ? "hi-IN" : "en-US").format(requests.length)}</span>}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {tab === "quote" && <QuoteForm settings={settings} onSave={(request) => persistRequests([request, ...requests])} />}
        {tab === "requests" && <RequestsList requests={requests} settings={settings} onUpdate={persistRequests} />}
        {tab === "settings" && <SettingsPage settings={settings} onSave={persistSettings} onReset={resetSettings} />}
      </main>
      <footer className="site-footer">
        <span>{t("appTitle", settings.language)} · {new Date().getFullYear()}</span>
        <span>{t("footerText", settings.language)}</span>
      </footer>
    </div>
  );
}
