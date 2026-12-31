import { useEffect } from "react";
import { useSubscriptionStore } from "../store/subscriptionStore";
import { useProfileStore } from "../store/profileStore";

export const SUBSCRIPTION_CACHE_KEY = "kuchaur_restaurant_subscription_cache_v2";

export const getCachedSubscription = () => {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SUBSCRIPTION_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setCachedSubscription = (sub) => {
  if (typeof window === "undefined" || !sub || typeof sub !== "object") return;
  try {
    // Only cache if it contains meaningful subscription data
    if (sub.packageName || sub.features) {
      localStorage.setItem(SUBSCRIPTION_CACHE_KEY, JSON.stringify(sub));
    }
  } catch (e) {
    console.error("Failed to cache subscription:", e);
  }
};

export const clearCachedSubscription = () => {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(SUBSCRIPTION_CACHE_KEY);
  } catch {}
};

const EMPTY = [];

/** The cheapest paid plan on sale that includes a module. Empty when no plan has it. */
const cheapestPlanWith = (packages, key) =>
  packages
    .filter((p) => !p.isTrial && Number(p.price) > 0 && p.features?.includes(key))
    .sort((a, b) => Number(a.price) - Number(b.price))[0]?.name || "";

/**
 * What this restaurant can use. The server decides (plan, exceptions, maintenance, expiry);
 * this hook only reads the answer.
 */
export function useSubscriptionPlan() {
  const subscription = useSubscriptionStore((s) => s.subscription);
  const packages = useSubscriptionStore((s) => s.packages);
  const hasPendingPayment = useSubscriptionStore((s) => s.hasPendingPayment);
  const profile = useProfileStore((s) => s.profile);
  const profileLoading = useProfileStore((s) => s.loading);

  // The saved copy lets the menu render straight away while the live copy loads
  const cachedSub = getCachedSubscription();
  const sub = subscription || profile?.subscription || cachedSub || {};

  useEffect(() => {
    const live = subscription || profile?.subscription;
    if (live) setCachedSubscription(live);
  }, [subscription, profile?.subscription]);

  const hasLoadedData = Boolean(subscription || profile?.subscription || cachedSub);
  const isInitialLoading = !hasLoadedData && profileLoading;

  const modules = Array.isArray(sub.modules) ? sub.modules : EMPTY;
  const features = Array.isArray(sub.features) ? sub.features : EMPTY;
  const planName = sub.packageName || (isInitialLoading ? "" : "No plan");
  const isLocked = Boolean(sub.isLocked);

  const getModule = (key) => modules.find((m) => m.key === key) || null;

  const hasFeature = (key) => {
    if (!key) return true;
    // Never lock a page before the plan is known
    if (!hasLoadedData) return true;
    if (isLocked) return false;
    return features.includes(key);
  };

  return {
    subscription: sub,
    status: sub.status || "",
    planName,
    maxTables: Number(sub.maxTables) || 0,
    isTrial: Boolean(sub.isTrial),
    isExpired: Boolean(sub.isExpired),
    isInGraceWindow: Boolean(sub.isInGraceWindow),
    waitingForProof: Boolean(sub.waitingForProof),
    graceUntil: sub.graceUntil || null,
    isLocked,
    hasPendingPayment,
    daysRemaining: sub.daysRemaining ?? null,
    modules,
    features,
    hasFeature,
    getModule,
    getRequiredPlan: (key) => cheapestPlanWith(packages, key),
    isInitialLoading,
    isReady: hasLoadedData,
  };
}
