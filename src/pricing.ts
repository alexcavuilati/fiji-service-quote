import { SERVICES } from "./config";
import type { Service } from "./types";

export interface PriceEstimate {
  subtotal: number;
  calloutFee: number;
  total: number;
  breakdown: string;
}

export function calculatePrice(
  serviceId: string,
  quantity: number,
  calloutFee: number,
  services: Service[] = SERVICES,
): PriceEstimate {
  const service = services.find((item) => item.id === serviceId);
  if (!service) throw new Error(`Unknown service: ${serviceId}`);
  const subtotal = Math.max(service.rate * quantity, service.minimum);
  const fee = calloutFee;
  const total = Math.round(subtotal + fee);
  const formattedQuantity = Number.isInteger(quantity) ? String(quantity) : String(Number(quantity.toFixed(2)));
  const unit = service.unit === "100 sqm"
    ? "100 sqm units"
    : `${service.unit}${quantity === 1 ? "" : "s"}`;
  return {
    subtotal,
    calloutFee: fee,
    total,
    breakdown: `${service.name}: ${formattedQuantity} ${unit} at FJD ${service.rate} = FJD ${subtotal}`,
  };
}
