import React, { useState, useEffect } from "react";
import {
  SlidersHorizontal,
  ShoppingBag,
  Gamepad2,
  Power,
  ShieldCheck,
  MapPin,
  Globe,
  Star,
} from "lucide-react";
import { usePortalHandlerStore } from "../../../store/portalHandlerStore";
import FieldCounterLabel from "../../orders/components/FieldCounterLabel";
import {
  PORTAL_LIMITS,
  validateGeofenceRadius,
  validatePortalUrl,
} from "../utils/portalValidation";

function ToggleRow({
  icon: Icon,
  title,
  description,
  enabled,
  onLabel = "Enabled",
  offLabel = "Disabled",
  onToggle,
}) {
  return (
    <div className="py-3.5 first:pt-0 last:pb-0 flex items-start sm:items-center justify-between gap-3">
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <div
          className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 ${
            enabled
              ? "bg-emerald-500/10 border-emerald-500/25 text-[#16a34a]"
              : "bg-surface-raised border-theme text-muted"
          }`}
        >
          <Icon size={15} strokeWidth={1.5} />
        </div>
        <div className="min-w-0">
          <h4 className="text-sm font-medium text-theme">{title}</h4>
          <p className="text-xs text-secondary mt-0.5 leading-relaxed">{description}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onToggle}
        className={`h-8 min-w-[84px] px-3 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer shrink-0 ${
          enabled
            ? "bg-[#16a34a] border-[#15803d] text-white hover:bg-[#15803d]"
            : "bg-surface border-theme text-secondary hover:bg-surface-raised hover:text-theme"
        }`}
      >
        {enabled ? onLabel : offLabel}
      </button>
    </div>
  );
}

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

  const isOrderingLive = operations.acceptOrders && operations.isActive;

  return (
    <div className="bg-surface rounded-2xl border border-theme p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-theme">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-surface-raised border border-theme text-primary flex items-center justify-center shrink-0">
            <SlidersHorizontal size={18} strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-theme">
              Ordering &amp; table operations
            </h3>
            <p className="text-xs text-secondary mt-0.5">
              Control live dine-in ordering, guest cart visibility, and portal service status.
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap shrink-0 self-start sm:self-auto ${
            isOrderingLive
              ? "bg-emerald-500/10 text-[#16a34a]"
              : "bg-amber-500/10 text-[#c27803]"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isOrderingLive ? "bg-[#16a34a]" : "bg-[#c27803]"
            }`}
          />
          {isOrderingLive ? "Ordering live" : "Ordering paused"}
        </span>
      </div>

      {/* Main Operational Switches (hairline-divided, no nested boxes) */}
      <div className="divide-y divide-theme-faded">
        <ToggleRow
          icon={ShoppingBag}
          title="Accept dine-in orders"
          description="Allow seated customers to add dishes and place orders. Disable for view-only digital menu mode."
          enabled={Boolean(operations.acceptOrders)}
          onToggle={() => handleToggle("acceptOrders")}
        />
        <ToggleRow
          icon={Power}
          title="Portal service status"
          description="Main customer portal availability. Switch offline during off-hours or holidays."
          enabled={Boolean(operations.isActive)}
          onLabel="Active"
          offLabel="Offline"
          onToggle={() => handleToggle("isActive")}
        />
        <ToggleRow
          icon={ShoppingBag}
          title="Floating cart bar"
          description="Show a sticky bottom bar with item count and quick checkout on customer screens."
          enabled={Boolean(operations.enableFloatingCart)}
          onToggle={() => handleToggle("enableFloatingCart")}
        />
        <ToggleRow
          icon={Gamepad2}
          title="Table games shortcut"
          description="Display the Play Games button on the portal home while guests wait for food."
          enabled={Boolean(operations.enableGames)}
          onToggle={() => handleToggle("enableGames")}
        />
      </div>

      {/* Dine-In Geofence & Location Restriction */}
      <section className="pt-5 border-t border-theme space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <MapPin size={16} strokeWidth={1.5} className="text-primary shrink-0" />
            <h4 className="text-sm font-semibold text-theme">
              Dine-in geofence restriction
            </h4>
          </div>
          <p className="text-xs text-secondary">
            Prevent off-site orders by verifying customer distance from the restaurant before checkout.
          </p>
        </div>

        <ToggleRow
          icon={ShieldCheck}
          title="Enable restaurant geofencing"
          description="Verify device GPS location against your restaurant coordinates in Website > Map."
          enabled={Boolean(geofencing.enabled)}
          onToggle={handleGeofenceToggle}
        />

        {geofencing.enabled && (
          <div className="pt-3 border-t border-theme-faded space-y-3">
            <label className="block text-xs font-medium text-theme">
              Allowed restaurant range (radius)
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[50, 100, 200, 500].map((radius) => {
                const isSelected = Number(geofencing.radiusMeters) === radius;
                return (
                  <button
                    key={radius}
                    type="button"
                    onClick={() => handleGeofenceRadius(radius)}
                    className={`py-2 px-3 rounded-xl text-xs border text-center transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-primary text-white border-primary font-medium"
                        : "bg-surface text-theme border-theme hover:bg-surface-raised"
                    }`}
                  >
                    <span className="block font-mono-tabular font-medium">{radius} m</span>
                    <span className={`block text-[11px] mt-0.5 ${isSelected ? "text-white/85" : "text-secondary"}`}>
                      {radius === 50 ? "Small cafe" : radius === 100 ? "Standard" : radius === 200 ? "Large dining" : "Campus"}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-secondary shrink-0">Custom radius:</span>
                <input
                  type="number"
                  min={PORTAL_LIMITS.GEOFENCE_MIN}
                  max={PORTAL_LIMITS.GEOFENCE_MAX}
                  value={radiusInput}
                  onChange={(e) => handleGeofenceRadius(e.target.value)}
                  className={`w-32 px-3 py-2 text-sm font-mono-tabular bg-surface border rounded-lg text-theme focus:outline-none focus:ring-2 ${
                    radiusError
                      ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                      : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                  }`}
                />
                <span className="text-xs text-secondary">meters (10 – 5,000)</span>
              </div>
              {radiusError && <p className="text-xs text-red-500">{radiusError}</p>}
            </div>
          </div>
        )}
      </section>

      {/* Customer Redirection on Session Clear */}
      <section className="pt-5 border-t border-theme space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Globe size={16} strokeWidth={1.5} className="text-primary shrink-0" />
            <h4 className="text-sm font-semibold text-theme">
              Post-session customer redirection
            </h4>
          </div>
          <p className="text-xs text-secondary">
            Choose where guests are redirected automatically when their table bill is settled.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div
            onClick={() => handleRedirectTarget("website")}
            className={`p-4 rounded-xl border cursor-pointer transition-colors ${
              sessionEndRedirect.target !== "google_review"
                ? "bg-primary-light/15 border-primary"
                : "bg-surface border-theme hover:border-theme-strong"
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-sm font-medium text-theme flex items-center gap-2 min-w-0">
                <Globe size={15} strokeWidth={1.5} className="text-primary shrink-0" />
                <span className="truncate">Restaurant website (Default)</span>
              </span>
              <input
                type="radio"
                name="sessionEndRedirect"
                checked={sessionEndRedirect.target !== "google_review"}
                onChange={() => handleRedirectTarget("website")}
                style={{ accentColor: "var(--color-primary)" }}
                className="shrink-0"
              />
            </div>
            <p className="text-xs text-secondary leading-relaxed">
              Returns guests to your public restaurant website and digital menu showcase.
            </p>
          </div>

          <div
            onClick={() => handleRedirectTarget("google_review")}
            className={`p-4 rounded-xl border cursor-pointer transition-colors ${
              sessionEndRedirect.target === "google_review"
                ? "bg-primary-light/15 border-primary"
                : "bg-surface border-theme hover:border-theme-strong"
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-sm font-medium text-theme flex items-center gap-2 min-w-0">
                <Star size={15} strokeWidth={1.5} className="text-amber-500 fill-amber-500 shrink-0" />
                <span className="truncate">Google Maps review page</span>
              </span>
              <input
                type="radio"
                name="sessionEndRedirect"
                checked={sessionEndRedirect.target === "google_review"}
                onChange={() => handleRedirectTarget("google_review")}
                style={{ accentColor: "var(--color-primary)" }}
                className="shrink-0"
              />
            </div>
            <p className="text-xs text-secondary leading-relaxed">
              Directs guests to your Google Maps review link to collect ratings right after dining.
            </p>
          </div>
        </div>

        {sessionEndRedirect.target === "google_review" && (
          <div className="space-y-1.5 pt-1">
            <FieldCounterLabel
              htmlFor="ops-google-review-url"
              label="Google Maps review link"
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
              placeholder="https://g.page/r/your-restaurant/review or https://maps.app.goo.gl/..."
              className={`w-full px-3 py-2 text-sm bg-surface border rounded-lg text-theme placeholder:text-secondary focus:outline-none focus:ring-2 ${
                googleReviewUrlError
                  ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                  : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
              }`}
            />
            {googleReviewUrlError ? (
              <p className="text-xs text-red-500">{googleReviewUrlError}</p>
            ) : (
              <p className="text-[11px] text-secondary">
                Copy the direct review link from your Google Business Profile (&ldquo;Ask for reviews&rdquo;).
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

