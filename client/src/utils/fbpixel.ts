import type { RequestFormInputs } from "@/types/request";

export const FB_PIXEL_ID = "24501015369551397";

type PixelState = {
  id: string;
  userData: Record<string, unknown>;
  alternateUserData?: Record<string, unknown>;
  censoredUserDataFormat?: Record<string, unknown>;
};

type Pixel = {
  (method: "init", id: string, userData: Record<string, string>): void;
  (method: "track", event: string, data?: object, options?: { eventID: string }): void;
  queue?: unknown[];
  getState?: () => { pixels: PixelState[] };
};

declare global {
  interface Window {
    fbq?: Pixel;
  }
}

function normalizePhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return "994" + digits.slice(1);
  return digits.length === 9 ? "994" + digits : digits;
}

function matchingData(form: RequestFormInputs) {
  const data: Record<string, string> = { country: "az" };
  const email = form.email?.trim().toLowerCase();
  const phone = normalizePhone(form.number);
  const name = form.name.trim().toLocaleLowerCase("az");
  const surname = form.surname?.trim().toLocaleLowerCase("az");
  if (email) data.em = email;
  if (phone) data.ph = phone;
  if (name) data.fn = name;
  if (surname) data.ln = surname;
  return data;
}

function eventID() {
  return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map((value) => value.toString(16).padStart(2, "0")).join("");
}

export async function trackLead(form: RequestFormInputs, courseName?: string | null) {
  const fbq = window.fbq;
  if (!fbq) return;
  const content = courseName?.trim();
  // Never leave a family's contact data on the lazy loader's queue. Wait for
  // the initial anonymous PageView, but give up if the SDK is blocked.
  const deadline = Date.now() + 15000;
  while (fbq.queue && (!fbq.getState || fbq.queue.length)) {
    if (Date.now() >= deadline || fbq !== window.fbq) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const pixel = fbq.getState?.().pixels.find(({ id }) => id === FB_PIXEL_ID);
  // The initial PageView has no explicit match. Scope the SDK's match to this
  // submission so a later Contact or a different family cannot inherit it.
  const original = pixel && {
    userData: pixel.userData,
    alternateUserData: pixel.alternateUserData,
    censoredUserDataFormat: pixel.censoredUserDataFormat,
  };
  try {
    fbq("init", FB_PIXEL_ID, matchingData(form));
    fbq("track", "Lead", content ? { content_name: content } : {}, { eventID: eventID() });
  } finally {
    if (pixel && original) Object.assign(pixel, original);
  }
}

export function trackContactClick(event: MouseEvent) {
  if (!(event.target instanceof Element)) return;
  const link = event.target.closest("a");
  if (!link) return;
  const isWhatsApp = link.protocol === "https:" &&
    ["wa.me", "api.whatsapp.com", "web.whatsapp.com"].includes(link.hostname);
  if (link.protocol === "tel:" || isWhatsApp) {
    window.fbq?.("track", "Contact", {}, { eventID: eventID() });
  }
}

export const trackEvent = (eventName: string, parameters = {}) => {
  if (typeof window !== "undefined") window.fbq?.("track", eventName, parameters);
};

export const pageview = () => trackEvent("PageView");
export const trackPurchase = (value: number, currency = "USD") => trackEvent("Purchase", { value, currency });
export const trackAddToCart = (value: number, currency = "USD") => trackEvent("AddToCart", { value, currency });
