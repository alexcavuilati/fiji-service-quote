export interface PhoneValidation {
  valid: boolean;
  normalised: string;
  message: string;
}

export function validateFijiPhone(input: string): PhoneValidation {
  const compact = input.trim().replace(/[\s()-]/g, "");
  const local = compact.startsWith("+679") ? compact.slice(4) : compact.startsWith("679") ? compact.slice(3) : compact;
  const valid = /^[236789]\d{6}$/.test(local);
  return {
    valid,
    normalised: valid ? `+679${local}` : "",
    message: valid ? "" : "Enter a 7-digit Fiji phone number, for example 7012345",
  };
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const validation = validateFijiPhone(phone);
  const digits = validation.valid ? validation.normalised.replace(/\D/g, "") : phone.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
