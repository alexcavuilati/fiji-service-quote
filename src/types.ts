export type Language = "en" | "hi";
export type RequestStatus = "new" | "quoted" | "booked" | "done" | "cancelled";

export interface Service {
  id: string;
  name: string;
  rate: number;
  unit: string;
  minimum: number;
}

export interface ServiceRequest {
  id: string;
  createdAt: string;
  status: RequestStatus;
  name: string;
  phone: string;
  email: string;
  town: string;
  serviceId: string;
  serviceName: string;
  quantity: number;
  quantityEntered: number;
  quantityUnit: string;
  preferredDate: string;
  address: string;
  notes: string;
  subtotal: number;
  calloutFee: number;
  total: number;
}

export interface Settings {
  businessName: string;
  currency: "FJD";
  defaultPhone: string;
  language: Language;
  calloutFee: number;
  serviceRates: Record<string, number>;
}
