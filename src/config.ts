import type { Service, Settings } from "./types";

export const SERVICES: Service[] = [
  { id: "property-clearing", name: "Property clearing", rate: 120, unit: "hour", minimum: 60 },
  { id: "lawn-mowing", name: "Lawn mowing", rate: 60, unit: "100 sqm", minimum: 50 },
  { id: "rubbish-removal", name: "Rubbish removal", rate: 80, unit: "load", minimum: 80 },
  { id: "gutter-cleaning", name: "Gutter cleaning", rate: 90, unit: "hour", minimum: 90 },
];

export const DEFAULT_SETTINGS: Settings = {
  businessName: "Fiji Service Quote",
  currency: "FJD",
  defaultPhone: "",
  language: "en",
  calloutFee: 20,
  serviceRates: Object.fromEntries(SERVICES.map((service) => [service.id, service.rate])),
};

export function formatFjd(amount: number, language: "en" | "hi" = "en"): string {
  const locale = language === "hi" ? "hi-IN" : "en-US";
  return `FJD ${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Math.round(amount))}`;
}

export function getServices(settings: Settings): Service[] {
  return SERVICES.map((service) => ({
    ...service,
    rate: settings.serviceRates[service.id] ?? service.rate,
  }));
}
