import React, { useState, useEffect } from "react";
import {
  SlidersHorizontal,
  CheckCircle2,
  ShoppingBag,
  Gamepad2,
  Power,
  AlertTriangle,
  ShieldCheck,
  MapPin,
  Globe,
  Star,
  ExternalLink
} from "lucide-react";
import { usePortalHandlerStore } from "../../../store/portalHandlerStore";
import FieldCounterLabel from "../../orders/components/FieldCounterLabel";
import {
  PORTAL_LIMITS,
  validateGeofenceRadius,
  validatePortalUrl,
} from "../utils/portalValidation";

export default function OrderingOperationsTab() {
  const { portalData, updateOperations } = usePortalHandlerStore();
  const operations = portalData?.operations || {
    acceptOrders: true,
    isActive: true,
    enableCart: true,
    enableFloatingCart: true,
    enableGames: true,
    geofencing: {
      enabled: false,
      radiusMeters: 100,
    },
    sessionEndRedirect: {
      target: "website",
      googleReviewUrl: "",
    },
  };

  const geofencing = operations.geofencing || {
    enabled: false,
    radiusMeters: 100,
  };

  const sessionEndRedirect = operations.sessionEndRedirect || {
    target: "website",
    googleReviewUrl: portalData?.socialMedia?.googleReview?.reviewUrl || "",
  };

  const [radiusInput, setRadiusInput] = useState(String(geofencing.radiusMeters ?? 100));
  useEffect(() => {
    setRadiusInput(String(geofencing.radiusMeters ?? 100));
  }, [geofencing.radiusMeters]);

  const radiusError = geofencing.enabled ? validateGeofenceRadius(radiusInput) : "";
  const googleReviewUrlError =
    sessionEndRedirect.target === "google_review"
      ? validatePortalUrl(sessionEndRedirect.googleReviewUrl, {
          label: "Google Maps Review Link",
          required: true,
        })
      : "";

  const handleToggle = (key) => {
    updateOperations({ [key]: !operations[key] });
  };

  const handleGeofenceToggle = () => {
    updateOperations({
      geofencing: {
        ...geofencing,
        enabled: !geofencing.enabled,
      },
    });
  };

  const handleGeofenceRadius = (rawVal) => {
    const str = String(rawVal);
    setRadiusInput(str);
    const num = Number(str);
    updateOperations({
      geofencing: {
        ...geofencing,
        radiusMeters: str === "" || Number.isNaN(num) ? "" : num,
      },
    });
  };

  const handleRedirectTarget = (target) => {
    updateOperations({
      sessionEndRedirect: {
        ...sessionEndRedirect,
        target,
        googleReviewUrl:
          sessionEndRedirect.googleReviewUrl ||
          portalData?.socialMedia?.googleReview?.reviewUrl ||
          "",
      },
    });
  };

  const handleGoogleReviewUrl = (url) => {
    updateOperations({
      sessionEndRedirect: {
        ...sessionEndRedirect,
        googleReviewUrl: url,
      },
    });
  };

  return (
    <div className="bg-surface rounded-xl border border-theme p-5 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-theme">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
            <SlidersHorizontal size={18} />
          </div>
          <div>
            <h3 className="text-base font-bold text-theme">
              Ordering & Table Operations
            </h3>
            <p className="text-xs text-secondary mt-0.5">
              Control live dine-in ordering, guest checkout capabilities, and portal operational status.
            </p>
          </div>
        </div>

        <span
          className={`px-3 py-1 rounded-full text-xs font-bold border ${
            operations.acceptOrders && operations.isActive
              ? "bg-green-100 border-green-300 text-green-700"
              : "bg-amber-100 border-amber-300 text-amber-800"
          }`}
        >
          {operations.acceptOrders && operations.isActive
            ? "Ordering Live"
            : "Ordering Paused"}
        </span>
      </div>

      {/* Main Operational Controls */}
      <div className="space-y-3">
        {/* 1. Accept Dine-In Orders */}
        <div className="p-4 rounded-xl border border-theme bg-surface-soft flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              operations.acceptOrders ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-500"
            }`}>
              <ShoppingBag size={16} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-theme">
                Accept Dine-In Orders
              </h4>
              <p className="text-xs text-secondary mt-0.5">
                When enabled, seated customers can place orders and add items to cart. When disabled, customers can only browse the menu.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleToggle("acceptOrders")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
              operations.acceptOrders
                ? "bg-green-600 border-green-700 text-white hover:bg-green-700"
                : "bg-surface border-theme text-secondary hover:bg-gray-200"
            }`}
          >
            {operations.acceptOrders ? "Enabled" : "Disabled"}
          </button>
        </div>

        {/* 2. Portal Active Status */}
        <div className="p-4 rounded-xl border border-theme bg-surface-soft flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              operations.isActive ? "bg-emerald-100 text-emerald-700" : "bg-gray-200 text-gray-500"
            }`}>
              <Power size={16} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-theme">
                Portal Service Status
              </h4>
              <p className="text-xs text-secondary mt-0.5">
                Main restaurant portal availability. Set to inactive during off-hours or restaurant holidays.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleToggle("isActive")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
              operations.isActive
                ? "bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700"
                : "bg-surface border-theme text-secondary hover:bg-gray-200"
            }`}
          >
            {operations.isActive ? "Active" : "Offline"}
          </button>
        </div>

        {/* 3. Floating Bottom Cart Bar */}
        <div className="p-4 rounded-xl border border-theme bg-surface-soft flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              operations.enableFloatingCart ? "bg-orange-100 text-[#d9480f]" : "bg-gray-200 text-gray-500"
            }`}>
              <ShoppingBag size={16} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-theme">
                Floating Cart Bar
              </h4>
              <p className="text-xs text-secondary mt-0.5">
                Display sticky bottom bar showing cart item count and quick checkout button.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleToggle("enableFloatingCart")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
              operations.enableFloatingCart
                ? "bg-green-600 border-green-700 text-white hover:bg-green-700"
                : "bg-surface border-theme text-secondary hover:bg-gray-200"
            }`}
          >
            {operations.enableFloatingCart ? "Enabled" : "Disabled"}
          </button>
        </div>

        {/* 4. Table Gaming Shortcut */}
        <div className="p-4 rounded-xl border border-theme bg-surface-soft flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              operations.enableGames ? "bg-purple-100 text-purple-700" : "bg-gray-200 text-gray-500"
            }`}>
              <Gamepad2 size={16} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-theme">
                Table Gaming & Fun ("Play Games" Button)
              </h4>
              <p className="text-xs text-secondary mt-0.5">
                Display games shortcut on portal home for guest entertainment while waiting for food.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleToggle("enableGames")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
              operations.enableGames
                ? "bg-green-600 border-green-700 text-white hover:bg-green-700"
                : "bg-surface border-theme text-secondary hover:bg-gray-200"
            }`}
          >
            {operations.enableGames ? "Enabled" : "Disabled"}
          </button>
        </div>
      </div>

      {/* 5. Geofencing: Restrict Dine-In Orders by Location */}
      <div className="pt-4 border-t border-theme space-y-3">
        <div className="flex items-center gap-2">
          <MapPin size={17} className="text-primary" />
          <h4 className="text-sm font-bold text-theme">
            Dine-In Geofence & Location Restriction
          </h4>
        </div>
        <p className="text-xs text-secondary -mt-1">
          Prevent customers from placing orders when they are not at the restaurant (e.g. from browser history at home).
        </p>

        <div className="p-4 rounded-xl border border-theme bg-surface-soft space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                geofencing.enabled ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40" : "bg-gray-200 text-gray-500"
              }`}>
                <ShieldCheck size={16} />
              </div>
              <div>
                <h5 className="text-sm font-bold text-theme">
                  Enable Restaurant Geofencing
                </h5>
                <p className="text-xs text-secondary mt-0.5">
                  Verify customer device GPS location before allowing dine-in table orders. If outside range, customer is redirected to your website.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGeofenceToggle}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
                geofencing.enabled
                  ? "bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700"
                  : "bg-surface border-theme text-secondary hover:bg-gray-200"
              }`}
            >
              {geofencing.enabled ? "Enabled" : "Disabled"}
            </button>
          </div>

          {geofencing.enabled && (
            <div className="pt-3 border-t border-theme/60 space-y-3">
              <label className="block text-xs font-semibold text-theme">
                Allowed Restaurant Range (Radius)
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[50, 100, 200, 500].map((radius) => (
                  <button
                    key={radius}
                    type="button"
                    onClick={() => handleGeofenceRadius(radius)}
                    className={`py-2 px-3 rounded-lg text-xs font-medium border text-center transition-all cursor-pointer ${
                      Number(geofencing.radiusMeters) === radius
                        ? "bg-primary text-white border-primary shadow-xs font-semibold"
                        : "bg-surface text-theme border-theme hover:bg-primary-light/30"
                    }`}
                  >
                    {radius} Meters
                    <span className="block text-[10px] opacity-80">
                      {radius === 50 ? "Small Cafe" : radius === 100 ? "Standard" : radius === 200 ? "Large/Garden" : "Resort/Campus"}
                    </span>
                  </button>
                ))}
              </div>

              <div className="space-y-1 pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-secondary shrink-0">Custom radius:</span>
                  <input
                    type="number"
                    min={PORTAL_LIMITS.GEOFENCE_MIN}
                    max={PORTAL_LIMITS.GEOFENCE_MAX}
                    value={radiusInput}
                    onChange={(e) => handleGeofenceRadius(e.target.value)}
                    className={`w-28 h-8 px-2.5 text-xs bg-surface border rounded-lg text-theme focus:outline-none ${
                      radiusError ? "border-red-400 focus:border-red-500" : "border-theme focus:border-primary"
                    }`}
                  />
                  <span className="text-xs text-secondary">meters (10 – 5,000)</span>
                </div>
                {radiusError && <p className="text-[11px] text-red-500">{radiusError}</p>}
              </div>

              <p className="text-[11px] text-secondary bg-primary-light/20 p-2.5 rounded-lg border border-primary/20 leading-relaxed">
                📍 <strong>Uses GPS Coordinates:</strong> Customer distance is measured against the restaurant coordinates configured in <strong>Website &gt; Map Section</strong>.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 6. Customer Redirection on Session Clear */}
      <div className="pt-4 border-t border-theme space-y-3">
        <div className="flex items-center gap-2">
          <Globe size={17} className="text-primary" />
          <h4 className="text-sm font-bold text-theme">
            Customer Redirection on Session Clear / Bill Settlement
          </h4>
        </div>
        <p className="text-xs text-secondary -mt-1">
          When staff settles the bill or clears the table session in the admin panel, choose where the customer is automatically redirected.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Option A: Restaurant Website */}
          <div
            onClick={() => handleRedirectTarget("website")}
            className={`p-4 rounded-xl border cursor-pointer transition-all ${
              sessionEndRedirect.target !== "google_review"
                ? "bg-primary/5 border-primary ring-1 ring-primary/30"
                : "bg-surface border-theme hover:border-primary/40"
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-theme flex items-center gap-1.5">
                <Globe size={15} className="text-primary" />
                Restaurant Website (Default)
              </span>
              <input
                type="radio"
                name="sessionEndRedirect"
                checked={sessionEndRedirect.target !== "google_review"}
                onChange={() => handleRedirectTarget("website")}
                className="accent-primary"
              />
            </div>
            <p className="text-xs text-secondary leading-relaxed">
              Redirects the customer to your public restaurant website landing page and menu showcase.
            </p>
          </div>

          {/* Option B: Google Maps Review Page */}
          <div
            onClick={() => handleRedirectTarget("google_review")}
            className={`p-4 rounded-xl border cursor-pointer transition-all ${
              sessionEndRedirect.target === "google_review"
                ? "bg-amber-500/5 border-amber-500 ring-1 ring-amber-500/30"
                : "bg-surface border-theme hover:border-amber-500/40"
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-theme flex items-center gap-1.5">
                <Star size={15} className="text-amber-500 fill-amber-500" />
                Google Maps Review Page
              </span>
              <input
                type="radio"
                name="sessionEndRedirect"
                checked={sessionEndRedirect.target === "google_review"}
                onChange={() => handleRedirectTarget("google_review")}
                className="accent-amber-500"
              />
            </div>
            <p className="text-xs text-secondary leading-relaxed">
              Immediately forwards customer to your Google Maps review page to collect 5-star ratings right after their meal.
            </p>
          </div>
        </div>

        {sessionEndRedirect.target === "google_review" && (
          <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20 space-y-2">
            <FieldCounterLabel
              htmlFor="ops-google-review-url"
              label="Google Maps Review Link"
              required
              count={(sessionEndRedirect.googleReviewUrl || "").length}
              max={PORTAL_LIMITS.SOCIAL_URL}
              hasError={Boolean(googleReviewUrlError)}
            />
            <input
              id="ops-google-review-url"
              type="text"
              maxLength={PORTAL_LIMITS.SOCIAL_URL}
              value={sessionEndRedirect.googleReviewUrl || ""}
              onChange={(e) => handleGoogleReviewUrl(e.target.value.slice(0, PORTAL_LIMITS.SOCIAL_URL))}
              placeholder="e.g. https://g.page/r/your-restaurant/review or https://maps.app.goo.gl/..."
              className={`w-full h-9 px-3 text-xs bg-surface border rounded-lg text-theme placeholder:text-secondary/60 focus:outline-none ${
                googleReviewUrlError
                  ? "border-red-400 focus:border-red-500"
                  : "border-theme focus:border-amber-500"
              }`}
            />
            {googleReviewUrlError && (
              <p className="text-[11px] text-red-500">{googleReviewUrlError}</p>
            )}
            <p className="text-[11px] text-secondary">
              💡 <strong>Tip:</strong> You can copy your review link from your Google Business Profile (Click "Ask for reviews" → Copy link).
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

