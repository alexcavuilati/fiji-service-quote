import { useEffect, useState, type FormEvent } from "react";
import { SERVICES } from "../config";
import { t } from "../i18n";
import type { Language, Settings } from "../types";
import { validateFijiPhone } from "../validation";

interface SettingsPageProps {
  settings: Settings;
  onSave: (settings: Settings) => boolean;
  onReset: () => boolean;
}

export function SettingsPage({ settings, onSave, onReset }: SettingsPageProps) {
  const lang = settings.language;
  const [draft, setDraft] = useState<Settings>(settings);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => setDraft(settings), [settings]);
  useEffect(() => {
    if (!saved) return;
    const timer = window.setTimeout(() => setSaved(false), 2000);
    return () => window.clearTimeout(timer);
  }, [saved]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    const phoneValidation = draft.defaultPhone.trim() ? validateFijiPhone(draft.defaultPhone) : null;
    if (!draft.businessName.trim()) {
      setError(t("settingsBusinessRequired", lang));
      return;
    }
    if (phoneValidation && !phoneValidation.valid) {
      setError(t("settingsPhoneError", lang));
      return;
    }
    if (!Number.isFinite(draft.calloutFee) || draft.calloutFee < 0 ||
      SERVICES.some((service) => !Number.isFinite(draft.serviceRates[service.id]) || draft.serviceRates[service.id] < 0)) {
      setError(t("settingsNumberError", lang));
      return;
    }
    const next = { ...draft, defaultPhone: phoneValidation?.normalised ?? "" };
    if (!onSave(next)) {
      setError(t("settingsSavedError", lang));
      return;
    }
    setDraft(next);
    setError("");
    setSaved(true);
  }

  function reset() {
    if (!window.confirm(t("confirmReset", lang))) return;
    if (onReset()) {
      setError("");
      setSaved(true);
    } else {
      setError(t("settingsSavedError", lang));
    }
  }

  function translatedServiceName(index: number) {
    return t((["serviceProperty", "serviceLawn", "serviceRubbish", "serviceGutter"] as const)[index], lang);
  }

  function translatedUnit(unit: string) {
    if (unit === "hour") return t("perHour", lang);
    if (unit === "load") return t("perLoad", lang);
    return t("perUnit", lang);
  }

  return (
    <section className="settings-page" aria-labelledby="settings-heading">
      <div className="page-heading"><div><p className="eyebrow">{t("appTitle", lang)}</p><h1 id="settings-heading">{t("settingsTitle", lang)}</h1></div></div>
      <form className="panel settings-form" onSubmit={submit}>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="businessName">{t("businessName", lang)}</label>
            <input id="businessName" value={draft.businessName} onChange={(event) => setDraft({ ...draft, businessName: event.target.value })} required />
          </div>
          <div className="field">
            <label htmlFor="ownerPhone">{t("ownerPhone", lang)}</label>
            <input id="ownerPhone" type="tel" inputMode="tel" value={draft.defaultPhone} onChange={(event) => setDraft({ ...draft, defaultPhone: event.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="calloutFee">{t("calloutLabel", lang)}</label>
            <input id="calloutFee" type="number" min="0" step="1" value={draft.calloutFee} onChange={(event) => setDraft({ ...draft, calloutFee: Number(event.target.value) })} required />
          </div>
          <div className="field">
            <label htmlFor="language">{t("language", lang)}</label>
            <select id="language" value={draft.language} onChange={(event) => setDraft({ ...draft, language: event.target.value as Language })}>
              <option value="en">{t("english", lang)}</option>
              <option value="hi">{t("hindi", lang)}</option>
            </select>
          </div>
        </div>
        <div className="service-prices">
          <h2>{t("servicePrices", lang)}</h2>
          <div className="price-settings-grid">
            {SERVICES.map((service, index) => (
              <fieldset className="price-setting" key={service.id}>
                <legend>{translatedServiceName(index)}</legend>
                <div className="field">
                  <label htmlFor={`${service.id}-rate`}>{t("rateLabel", lang)} {translatedUnit(service.unit)}</label>
                  <input id={`${service.id}-rate`} type="number" min="0" step="1" value={draft.serviceRates[service.id] ?? service.rate} onChange={(event) => setDraft({ ...draft, serviceRates: { ...draft.serviceRates, [service.id]: Number(event.target.value) } })} required />
                </div>
                <div className="field">
                  <label htmlFor={`${service.id}-minimum`}>{t("minimumLabel", lang)}</label>
                  <input id={`${service.id}-minimum`} type="number" min="0" step="1" value={service.minimum} readOnly aria-readonly="true" />
                </div>
              </fieldset>
            ))}
          </div>
        </div>
        {error && <p className="form-alert" role="alert">{error}</p>}
        <div className="settings-actions">
          <button className="button button-primary" type="submit">{t("saveSettings", lang)}</button>
          <button className="button button-secondary" type="button" onClick={reset}>{t("resetDefaults", lang)}</button>
          {saved && <span className="saved-message" role="status">✓ {t("saved", lang)}</span>}
        </div>
      </form>
    </section>
  );
}
