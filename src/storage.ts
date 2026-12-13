import { DEFAULT_SETTINGS } from "./config";
import type { ServiceRequest, Settings } from "./types";

const REQUESTS_KEY = "fsq_requests";
const SETTINGS_KEY = "fsq_settings";

let memoryRequests: ServiceRequest[] = [];
let memorySettings: Settings = { ...DEFAULT_SETTINGS, serviceRates: { ...DEFAULT_SETTINGS.serviceRates } };

export function loadRequests(): ServiceRequest[] {
  try {
    const raw = window.localStorage.getItem(REQUESTS_KEY);
    if (raw === null) return memoryRequests;
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      memoryRequests = parsed as ServiceRequest[];
      return memoryRequests;
    }
  } catch {
    return memoryRequests;
  }
  return memoryRequests;
}

export function saveRequests(requests: ServiceRequest[]): boolean {
  memoryRequests = requests;
  try {
    window.localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
    return true;
  } catch {
    return false;
  }
}

export function loadSettings(): Settings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === null) return memorySettings;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      const value = parsed as Partial<Settings>;
      memorySettings = {
        ...DEFAULT_SETTINGS,
        ...value,
        language: value.language === "hi" ? "hi" : "en",
        serviceRates: {
          ...DEFAULT_SETTINGS.serviceRates,
          ...(typeof value.serviceRates === "object" && value.serviceRates !== null ? value.serviceRates : {}),
        },
      };
      return memorySettings;
    }
  } catch {
    return memorySettings;
  }
  return memorySettings;
}

export function saveSettings(settings: Settings): boolean {
  memorySettings = settings;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
