"use client";

/**
 * First-party, privacy-friendly product analytics.
 *
 * Events are anonymous: a random per-tab session id, the page path, the
 * referring host, and an optional ambassador code. No email, name, IP, or
 * workspace content is sent. The endpoint stores rows in Supabase through the
 * service role; when Supabase is not configured the call is a no-op.
 *
 * Nothing here is allowed to break the UI. Every failure is swallowed.
 */

const SESSION_KEY = "campusos:analytics-session";
const REFERRAL_KEY = "campusos:referral";
const LANDING_KEY = "campusos:landing-view";

type DeviceKind = "phone" | "tablet" | "desktop";

function sessionId(): string {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const created =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(SESSION_KEY, created);
    return created;
  } catch {
    return "anonymous";
  }
}

function deviceKind(): DeviceKind {
  if (typeof window === "undefined") return "desktop";
  const width = window.innerWidth;
  const ua = navigator.userAgent;
  const iPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  if (/iphone|ipod/i.test(ua) || (iPadOS && width < 900)) return "phone";
  if (/ipad|tablet/i.test(ua) || iPadOS) return "tablet";
  if (/android/i.test(ua) && !/mobile/i.test(ua)) return "tablet";
  if (/android|mobile/i.test(ua) || width < 640) return "phone";
  return "desktop";
}

export function getReferralCode(): string | null {
  try {
    return window.localStorage.getItem(REFERRAL_KEY);
  } catch {
    return null;
  }
}

/**
 * Store the first `?ref=` value seen in this browser. First touch wins so a
 * student who clicks an ambassador link and later visits directly is still
 * credited to that ambassador.
 */
export function captureReferral(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("ref") ?? params.get("utm_source");
    if (!raw) return getReferralCode();
    const code = raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "")
      .slice(0, 40);
    if (!code) return getReferralCode();
    if (!window.localStorage.getItem(REFERRAL_KEY)) {
      window.localStorage.setItem(REFERRAL_KEY, code);
    }
    return code;
  } catch {
    return null;
  }
}

export function trackEvent(
  name: string,
  metadata: Record<string, string | number | boolean | null> = {},
): void {
  if (typeof window === "undefined") return;
  try {
    let referrer: string | null = null;
    if (document.referrer) {
      try {
        referrer = new URL(document.referrer).hostname;
      } catch {
        referrer = null;
      }
    }
    const payload = {
      name,
      path: window.location.pathname,
      sessionId: sessionId(),
      device: deviceKind(),
      referrer,
      ref: getReferralCode(),
      metadata,
    };

    void fetch("/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Analytics must never block an interaction.
  }
}

/** Fire a landing view once per browser tab. */
export function trackLandingView(): void {
  try {
    if (window.sessionStorage.getItem(LANDING_KEY)) return;
    window.sessionStorage.setItem(LANDING_KEY, "1");
  } catch {
    // Fall through and send once per mount.
  }
  trackEvent("landing_view");
}
