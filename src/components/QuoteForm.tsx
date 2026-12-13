import { useMemo, useState, type FormEvent } from "react";
import { formatFjd, getServices } from "../config";
import { serviceLabel, t, type TranslationKey } from "../i18n";
import { calculatePrice } from "../pricing";
import type { ServiceRequest, Settings } from "../types";
import { buildWhatsAppLink, validateFijiPhone } from "../validation";

interface QuoteFormProps {
  settings: Settings;
  onSave: (request: ServiceRequest) => boolean;
}

interface FormValues {
  name: string;
  phone: string;
  email: string;
  town: string;
  serviceId: string;
  quantity: string;
  preferredDate: string;
  address: string;
  notes: string;
}

const initialForm: FormValues = {
  name: "",
  phone: "",
  email: "",
  town: "",
  serviceId: "property-clearing",
  quantity: "1",
  preferredDate: "",
  address: "",
  notes: "",
};

const today = new Date();
const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

export function QuoteForm({ settings, onSave }: QuoteFormProps) {
  const lang = settings.language;
  const services = useMemo(() => getServices(settings), [settings]);
  const [values, setValues] = useState<FormValues>(initialForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [confirmation, setConfirmation] = useState<ServiceRequest | null>(null);
  const [saveError, setSaveError] = useState("");
  const service = services.find((item) => item.id === values.serviceId) ?? services[0];
  const enteredQuantity = Number(values.quantity);
  const normalizedQuantity = service.id === "lawn-mowing" ? enteredQuantity / 100 : enteredQuantity;
  const estimate = calculatePrice(service.id, normalizedQuantity, settings.calloutFee, services);
  const quantityUnit = service.id === "lawn-mowing"
    ? t("unit100sqm", lang)
    : service.unit === "hour"
      ? t(normalizedQuantity === 1 ? "unitHour" : "unitHours", lang)
      : t(normalizedQuantity === 1 ? "unitLoad" : "unitLoads", lang);
  const inputUnitLabel = service.id === "lawn-mowing"
    ? t("unitSqm", lang)
    : service.unit === "hour" ? t("unitHour", lang) : t("unitLoad", lang);
  const formattedQuantity = new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-US", { maximumFractionDigits: 2 }).format(normalizedQuantity);
  const breakdown = `${serviceLabel(service.id, lang)}: ${formattedQuantity} ${quantityUnit} ${t("ratePhrase", lang)} ${formatFjd(service.rate, lang)} = ${formatFjd(estimate.subtotal, lang)}`;

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setConfirmation(null);
    setSaveError("");
  }

  function fieldError(key: keyof FormValues, message: TranslationKey) {
    return errors[key] ? <span className="field-error" id={`${key}-error`}>{t(message, lang)}</span> : null;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const phoneCheck = validateFijiPhone(values.phone);
    const nextErrors: Partial<Record<keyof FormValues, string>> = {};
    if (!values.name.trim()) nextErrors.name = "fieldName";
    if (!values.phone.trim()) nextErrors.phone = "fieldPhone";
    else if (!phoneCheck.valid) nextErrors.phone = "fieldPhone";
    if (values.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) nextErrors.email = "fieldEmail";
    if (!values.town) nextErrors.town = "fieldTown";
    if (!values.serviceId) nextErrors.serviceId = "fieldService";
    if (!Number.isFinite(enteredQuantity) || enteredQuantity < 1 || Math.abs(enteredQuantity * 2 - Math.round(enteredQuantity * 2)) > 1e-8) nextErrors.quantity = "fieldQuantity";
    if (!values.preferredDate || values.preferredDate < todayString) nextErrors.preferredDate = "fieldDate";
    if (!values.address.trim()) nextErrors.address = "fieldAddress";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const selectedService = services.find((item) => item.id === values.serviceId) ?? services[0];
    const quantity = selectedService.id === "lawn-mowing" ? enteredQuantity / 100 : enteredQuantity;
    const price = calculatePrice(selectedService.id, quantity, settings.calloutFee, services);
    const request: ServiceRequest = {
      id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
      createdAt: new Date().toISOString(),
      status: "new",
      name: values.name.trim(),
      phone: phoneCheck.normalised,
      email: values.email.trim(),
      town: values.town,
      serviceId: selectedService.id,
      serviceName: selectedService.name,
      quantity,
      quantityEntered: enteredQuantity,
      quantityUnit: selectedService.id === "lawn-mowing" ? "sqm" : selectedService.unit,
      preferredDate: values.preferredDate,
      address: values.address.trim(),
      notes: values.notes.trim(),
      subtotal: price.subtotal,
      calloutFee: price.calloutFee,
      total: price.total,
    };
    if (!onSave(request)) {
      setSaveError(t("requestSavedError", lang));
      return;
    }
    setConfirmation(request);
    setSaveError("");
  }

  const waMessage = confirmation
    ? `${t("quoteToOwner", lang)}\n${confirmation.name}\n${confirmation.serviceName}\n${t("total", lang)}: ${formatFjd(confirmation.total, lang)}`
    : "";
  const quantityError = errors.quantity ? t("fieldQuantity", lang) : "";

  return (
    <section className="quote-layout" aria-labelledby="quote-heading">
      <div className="quote-intro">
        <p className="eyebrow">{t("appTitle", lang)}</p>
        <h1 id="quote-heading">{t("greeting", lang)}</h1>
        <p className="intro-detail">{t("estimateNote", lang)}</p>
        <div className="trust-note"><span aria-hidden="true">✓</span> {lang === "en" ? "Clear local pricing, no obligation" : "स्पष्ट स्थानीय कीमत, कोई बाध्यता नहीं"}</div>
      </div>

      <form className="panel quote-form" onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="name">{t("fullName", lang)} <span aria-hidden="true">*</span></label>
            <input id="name" name="name" autoComplete="name" value={values.name} onChange={(event) => update("name", event.target.value)} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "name-error" : undefined} />
            {fieldError("name", "fieldName")}
          </div>
          <div className="field">
            <label htmlFor="phone">{t("phone", lang)} <span aria-hidden="true">*</span></label>
            <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" value={values.phone} onChange={(event) => update("phone", event.target.value)} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "phone-error" : undefined} />
            {fieldError("phone", "fieldPhone")}
          </div>
          <div className="field">
            <label htmlFor="email">{t("email", lang)}</label>
            <input id="email" name="email" type="email" autoComplete="email" value={values.email} onChange={(event) => update("email", event.target.value)} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : undefined} />
            {fieldError("email", "fieldEmail")}
          </div>
          <div className="field">
            <label htmlFor="town">{t("town", lang)} <span aria-hidden="true">*</span></label>
            <select id="town" name="town" value={values.town} onChange={(event) => update("town", event.target.value)} aria-invalid={Boolean(errors.town)} aria-describedby={errors.town ? "town-error" : undefined}>
              <option value="">{t("chooseTown", lang)}</option>
              {(["islandSuva", "islandNadi", "islandLautoka", "islandNausori", "islandLabasa", "islandOther"] as const).map((key) => <option key={key} value={t(key, "en")}>{t(key, lang)}</option>)}
            </select>
            {fieldError("town", "fieldTown")}
          </div>
          <div className="field">
            <label htmlFor="service">{t("service", lang)} <span aria-hidden="true">*</span></label>
            <select id="service" name="service" value={values.serviceId} onChange={(event) => update("serviceId", event.target.value)} aria-invalid={Boolean(errors.serviceId)} aria-describedby={errors.serviceId ? "serviceId-error" : undefined}>
              {services.map((item, index) => {
                const key = (["serviceProperty", "serviceLawn", "serviceRubbish", "serviceGutter"] as const)[index];
                return <option key={item.id} value={item.id}>{t(key, lang)}</option>;
              })}
            </select>
            {fieldError("serviceId", "fieldService")}
          </div>
          <div className="field">
            <label htmlFor="quantity">{service.id === "lawn-mowing" ? t("sqmArea", lang) : `${t("quantity", lang)} (${inputUnitLabel})`} <span aria-hidden="true">*</span></label>
            <input id="quantity" name="quantity" type="number" min="1" step="0.5" inputMode="decimal" value={values.quantity} onChange={(event) => update("quantity", event.target.value)} aria-invalid={Boolean(errors.quantity)} aria-describedby={errors.quantity ? "quantity-error" : service.id === "lawn-mowing" ? "quantity-hint" : undefined} />
            {service.id === "lawn-mowing" && <span className="field-hint" id="quantity-hint">{t("sqmHint", lang)}</span>}
            {quantityError && <span className="field-error" id="quantity-error">{quantityError}</span>}
          </div>
          <div className="field">
            <label htmlFor="preferredDate">{t("preferredDate", lang)} <span aria-hidden="true">*</span></label>
            <input id="preferredDate" name="preferredDate" type="date" min={todayString} value={values.preferredDate} onChange={(event) => update("preferredDate", event.target.value)} aria-invalid={Boolean(errors.preferredDate)} aria-describedby={errors.preferredDate ? "preferredDate-error" : undefined} />
            {fieldError("preferredDate", "fieldDate")}
          </div>
          <div className="field field-wide">
            <label htmlFor="address">{t("address", lang)} <span aria-hidden="true">*</span></label>
            <input id="address" name="address" autoComplete="street-address" value={values.address} onChange={(event) => update("address", event.target.value)} aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? "address-error" : undefined} />
            {fieldError("address", "fieldAddress")}
          </div>
          <div className="field field-wide">
            <label htmlFor="notes">{t("notes", lang)}</label>
            <textarea id="notes" name="notes" rows={3} maxLength={500} value={values.notes} onChange={(event) => update("notes", event.target.value)} />
            <span className="field-hint">{new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-US").format(values.notes.length)}/500</span>
          </div>
        </div>

        <div className="estimate-card" aria-live="polite">
          <h2>{t("priceBreakdown", lang)}</h2>
          <p className="breakdown-line">{breakdown}</p>
          <div className="price-row"><span>{t("subtotal", lang)}</span><strong>{formatFjd(estimate.subtotal, lang)}</strong></div>
          <div className="price-row"><span>{t("calloutFee", lang)}</span><strong>{formatFjd(estimate.calloutFee, lang)}</strong></div>
          <div className="price-row price-total"><span>{t("estimate", lang)}</span><strong>{formatFjd(estimate.total, lang)}</strong></div>
        </div>
        {saveError && <p className="form-alert" role="alert">{saveError}</p>}
        <button className="button button-primary submit-button" type="submit">{t("submit", lang)} <span aria-hidden="true">→</span></button>

        {confirmation && (
          <div className="confirmation" role="status">
            <div className="confirmation-icon" aria-hidden="true">✓</div>
            <h2>{t("confirmationTitle", lang)}</h2>
            <p>{t("confirmationText", lang)} <strong>{formatFjd(confirmation.total, lang)}</strong></p>
            {settings.defaultPhone
              ? <a className="button button-whatsapp" href={buildWhatsAppLink(settings.defaultPhone, waMessage)} target="_blank" rel="noreferrer">{t("send", lang)}</a>
              : <p className="call-message">{t("callBusiness", lang)}</p>}
          </div>
        )}
      </form>
    </section>
  );
}
