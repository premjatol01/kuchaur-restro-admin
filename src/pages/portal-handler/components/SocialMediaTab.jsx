import React from "react";
import {
  Globe,
  MessageCircle,
  Star,
  Wifi,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { usePortalHandlerStore } from "../../../store/portalHandlerStore";
import {
  InstagramIcon,
  FacebookIcon,
} from "./SocialBrandIcons";
import FieldCounterLabel from "../../orders/components/FieldCounterLabel";
import {
  PORTAL_LIMITS,
  validateInstagramHandle,
  validatePortalText,
  validatePortalUrl,
  validateReviewCount,
  validateStarRating,
  validateWhatsappNumber,
  validateWifiPassword,
  validateWifiSsid,
} from "../utils/portalValidation";

function SafeCounterInput({
  id,
  label,
  required = false,
  value = "",
  onChange,
  placeholder,
  max,
  error = "",
  type = "text",
  className = "",
}) {
  const str = String(value ?? "");
  return (
    <div>
      <FieldCounterLabel
        htmlFor={id}
        label={label}
        required={required}
        count={str.length}
        max={max}
        hasError={Boolean(error)}
      />
      <input
        id={id}
        type={type}
        maxLength={max}
        value={str}
        onChange={(e) => onChange(max ? e.target.value.slice(0, max) : e.target.value)}
        placeholder={placeholder}
        className={`w-full px-3 py-2 text-sm rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none focus:ring-2 ${
          error
            ? "border-red-400 focus:border-red-500 focus:ring-red-100"
            : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
        } ${className}`}
      />
      {error && <p className="text-[11px] text-red-500 mt-1">{error}</p>}
    </div>
  );
}

export default function SocialMediaTab() {
  const {
    portalData,
    updateSocialField,
    toggleSocialChannel,
    updateWifiSettings,
    updateFollowIncentive,
  } = usePortalHandlerStore();

  const { socialMedia } = portalData;

  const igHandleErr = validateInstagramHandle(socialMedia.instagram.handle);
  const igUrlErr = validatePortalUrl(socialMedia.instagram.url, { label: "Instagram URL" });
  const igFollowersErr = validatePortalText(socialMedia.instagram.followersDisplay, {
    label: "Followers label",
    max: PORTAL_LIMITS.FOLLOWERS_LABEL,
  });

  const gPlaceErr = validatePortalText(socialMedia.googleReview.placeName, {
    label: "Listing name",
    max: PORTAL_LIMITS.PLACE_NAME,
  });
  const gUrlErr = validatePortalUrl(socialMedia.googleReview.reviewUrl, { label: "Google Review link" });
  const gRatingErr = validateStarRating(socialMedia.googleReview.starRating);
  const gCountErr = validateReviewCount(socialMedia.googleReview.reviewCount);

  const waNumErr = validateWhatsappNumber(socialMedia.whatsapp.displayNumber);
  const waLabelErr = validatePortalText(socialMedia.whatsapp.supportLabel, {
    label: "Helpline label",
    max: PORTAL_LIMITS.WHATSAPP_LABEL,
  });

  const fbUrlErr = validatePortalUrl(socialMedia.facebook.url, { label: "Facebook Page URL" });
  const fbNameErr = validatePortalText(socialMedia.facebook.pageName, {
    label: "Display name",
    max: PORTAL_LIMITS.FB_PAGE_NAME,
  });

  const wifiEnabled = Boolean(socialMedia.wifiSharing.enabled);
  const wifiSsidErr = validateWifiSsid(socialMedia.wifiSharing.ssid, wifiEnabled);
  const wifiPassErr = validateWifiPassword(
    socialMedia.wifiSharing.password,
    socialMedia.wifiSharing.security,
    wifiEnabled
  );

  const campTitleErr = validatePortalText(socialMedia.followIncentive.title, {
    label: "Headline",
    min: 3,
    max: PORTAL_LIMITS.CAMPAIGN_TITLE,
  });
  const campDescErr = validatePortalText(socialMedia.followIncentive.description, {
    label: "Instructions",
    min: 3,
    max: PORTAL_LIMITS.CAMPAIGN_DESC,
  });

  return (
    <div className="bg-surface rounded-2xl border border-theme p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3 pb-4 border-b border-theme">
        <div className="w-9 h-9 rounded-xl bg-surface-raised border border-theme text-primary flex items-center justify-center shrink-0">
          <Globe size={18} strokeWidth={1.5} />
        </div>
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-theme">
            Social media &amp; guest connectivity
          </h3>
          <p className="text-xs text-secondary mt-0.5">
            Connect social channels, Google Reviews, WhatsApp concierge, and guest Wi-Fi shown on your ordering portal.
          </p>
        </div>
      </div>

      {/* Channels Grid (flat hairline dividers on mobile, subtle cards on lg+) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 divide-y divide-theme-faded lg:divide-y-0 lg:gap-5">
        {/* Instagram Profile */}
        <div className="pb-5 lg:p-4 lg:rounded-xl lg:border lg:border-theme bg-surface space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-surface-raised border border-theme text-primary flex items-center justify-center shrink-0">
                <InstagramIcon size={16} />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-theme">Instagram</h4>
                <p className="text-[11px] text-secondary truncate">Feed handle &amp; follow prompt</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleSocialChannel("instagram")}
              className={`h-7 px-2.5 text-xs font-medium whitespace-nowrap rounded-lg border transition-colors cursor-pointer shrink-0 ${
                socialMedia.instagram.enabled
                  ? "bg-[#16a34a] border-[#15803d] text-white"
                  : "bg-surface border-theme text-secondary hover:text-theme"
              }`}
            >
              {socialMedia.instagram.enabled ? "Active" : "Disabled"}
            </button>
          </div>

          <div className="space-y-2.5 pt-1">
            <SafeCounterInput
              id="ig-handle"
              label="Instagram Handle"
              value={socialMedia.instagram.handle}
              onChange={(val) => updateSocialField("instagram", "handle", val)}
              placeholder="@restaurant.name"
              max={PORTAL_LIMITS.IG_HANDLE}
              error={igHandleErr}
            />

            <div>
              <FieldCounterLabel
                htmlFor="ig-url"
                label="Profile Direct URL"
                count={(socialMedia.instagram.url || "").length}
                max={PORTAL_LIMITS.SOCIAL_URL}
                hasError={Boolean(igUrlErr)}
              />
              <div className="flex gap-2">
                <input
                  id="ig-url"
                  type="text"
                  maxLength={PORTAL_LIMITS.SOCIAL_URL}
                  value={socialMedia.instagram.url || ""}
                  onChange={(e) =>
                    updateSocialField("instagram", "url", e.target.value.slice(0, PORTAL_LIMITS.SOCIAL_URL))
                  }
                  placeholder="https://instagram.com/yourbrand"
                  className={`flex-1 min-w-0 px-3 py-2 text-sm rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none focus:ring-2 ${
                    igUrlErr
                      ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                      : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                  }`}
                />
                <button
                  type="button"
                  disabled={Boolean(igUrlErr) || !socialMedia.instagram.url}
                  onClick={() => window.open(socialMedia.instagram.url, "_blank")}
                  className="px-3 py-2 rounded-lg border border-theme text-secondary hover:text-primary hover:bg-surface-raised shrink-0 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ExternalLink size={15} strokeWidth={1.5} />
                </button>
              </div>
              {igUrlErr && <p className="text-[11px] text-red-500 mt-1">{igUrlErr}</p>}
            </div>

            <SafeCounterInput
              id="ig-followers"
              label="Followers Badge Label"
              value={socialMedia.instagram.followersDisplay}
              onChange={(val) => updateSocialField("instagram", "followersDisplay", val)}
              placeholder="e.g. 14.2K Foodies"
              max={PORTAL_LIMITS.FOLLOWERS_LABEL}
              error={igFollowersErr}
            />
          </div>
        </div>

        {/* Google Reviews */}
        <div className="py-5 lg:p-4 lg:rounded-xl lg:border lg:border-theme bg-surface space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-surface-raised border border-theme text-amber-500 flex items-center justify-center shrink-0">
                <Star size={16} className="fill-amber-500" />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-theme">Google Reviews</h4>
                <p className="text-[11px] text-secondary truncate">Prompt diners to rate you</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleSocialChannel("googleReview")}
              className={`h-7 px-2.5 text-xs font-medium whitespace-nowrap rounded-lg border transition-colors cursor-pointer shrink-0 ${
                socialMedia.googleReview.enabled
                  ? "bg-[#16a34a] border-[#15803d] text-white"
                  : "bg-surface border-theme text-secondary hover:text-theme"
              }`}
            >
              {socialMedia.googleReview.enabled ? "Active" : "Disabled"}
            </button>
          </div>

          <div className="space-y-2.5 pt-1">
            <SafeCounterInput
              id="google-place-name"
              label="Google Business Listing Name"
              value={socialMedia.googleReview.placeName}
              onChange={(val) => updateSocialField("googleReview", "placeName", val)}
              placeholder="The Spice Garden Restaurant"
              max={PORTAL_LIMITS.PLACE_NAME}
              error={gPlaceErr}
            />

            <div>
              <FieldCounterLabel
                htmlFor="google-review-url"
                label="Direct Google Review Link"
                count={(socialMedia.googleReview.reviewUrl || "").length}
                max={PORTAL_LIMITS.SOCIAL_URL}
                hasError={Boolean(gUrlErr)}
              />
              <div className="flex gap-2">
                <input
                  id="google-review-url"
                  type="text"
                  maxLength={PORTAL_LIMITS.SOCIAL_URL}
                  value={socialMedia.googleReview.reviewUrl || ""}
                  onChange={(e) =>
                    updateSocialField("googleReview", "reviewUrl", e.target.value.slice(0, PORTAL_LIMITS.SOCIAL_URL))
                  }
                  placeholder="https://g.page/r/your-restaurant/review"
                  className={`flex-1 min-w-0 px-3 py-2 text-sm rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none focus:ring-2 ${
                    gUrlErr
                      ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                      : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                  }`}
                />
                <button
                  type="button"
                  disabled={Boolean(gUrlErr) || !socialMedia.googleReview.reviewUrl}
                  onClick={() => window.open(socialMedia.googleReview.reviewUrl, "_blank")}
                  className="px-3 py-2 rounded-lg border border-theme text-secondary hover:text-primary hover:bg-surface-raised shrink-0 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ExternalLink size={15} strokeWidth={1.5} />
                </button>
              </div>
              {gUrlErr && <p className="text-[11px] text-red-500 mt-1">{gUrlErr}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="google-star-rating" className="block text-xs font-medium text-theme mb-1">
                  Average Rating
                </label>
                <input
                  id="google-star-rating"
                  type="text"
                  maxLength={4}
                  value={socialMedia.googleReview.starRating ?? ""}
                  onChange={(e) =>
                    updateSocialField("googleReview", "starRating", e.target.value.slice(0, 4))
                  }
                  placeholder="4.9"
                  className={`w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none focus:ring-2 ${
                    gRatingErr
                      ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                      : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                  }`}
                />
                {gRatingErr && <p className="text-[11px] text-red-500 mt-1">{gRatingErr}</p>}
              </div>
              <div>
                <label htmlFor="google-review-count" className="block text-xs font-medium text-theme mb-1">
                  Total Reviews Count
                </label>
                <input
                  id="google-review-count"
                  type="number"
                  min={0}
                  max={10000000}
                  value={socialMedia.googleReview.reviewCount ?? ""}
                  onChange={(e) =>
                    updateSocialField(
                      "googleReview",
                      "reviewCount",
                      e.target.value === "" ? "" : Number(e.target.value)
                    )
                  }
                  className={`w-full px-3 py-2 text-sm font-mono-tabular rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none focus:ring-2 ${
                    gCountErr
                      ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                      : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                  }`}
                />
                {gCountErr && <p className="text-[11px] text-red-500 mt-1">{gCountErr}</p>}
              </div>
            </div>
          </div>
        </div>

        {/* WhatsApp Helpline */}
        <div className="py-5 lg:p-4 lg:rounded-xl lg:border lg:border-theme bg-surface space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-surface-raised border border-theme text-[#16a34a] flex items-center justify-center shrink-0">
                <MessageCircle size={16} strokeWidth={1.5} />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-theme">WhatsApp concierge</h4>
                <p className="text-[11px] text-secondary truncate">Instant table concierge chat</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleSocialChannel("whatsapp")}
              className={`h-7 px-2.5 text-xs font-medium whitespace-nowrap rounded-lg border transition-colors cursor-pointer shrink-0 ${
                socialMedia.whatsapp.enabled
                  ? "bg-[#16a34a] border-[#15803d] text-white"
                  : "bg-surface border-theme text-secondary hover:text-theme"
              }`}
            >
              {socialMedia.whatsapp.enabled ? "Active" : "Disabled"}
            </button>
          </div>

          <div className="space-y-2.5 pt-1">
            <SafeCounterInput
              id="wa-number"
              label="WhatsApp Helpline Number"
              value={socialMedia.whatsapp.displayNumber}
              onChange={(val) => updateSocialField("whatsapp", "displayNumber", val)}
              placeholder="+91 98765 43210"
              max={PORTAL_LIMITS.WHATSAPP_NUMBER}
              error={waNumErr}
            />

            <SafeCounterInput
              id="wa-label"
              label="Helpline Title Label"
              value={socialMedia.whatsapp.supportLabel}
              onChange={(val) => updateSocialField("whatsapp", "supportLabel", val)}
              placeholder="Manager & Concierge Helpline"
              max={PORTAL_LIMITS.WHATSAPP_LABEL}
              error={waLabelErr}
            />
          </div>
        </div>

        {/* Facebook Page */}
        <div className="pt-5 lg:p-4 lg:rounded-xl lg:border lg:border-theme bg-surface space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-surface-raised border border-theme text-[#2563eb] flex items-center justify-center shrink-0">
                <FacebookIcon size={16} />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-theme">Facebook page</h4>
                <p className="text-[11px] text-secondary truncate">Official community page</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleSocialChannel("facebook")}
              className={`h-7 px-2.5 text-xs font-medium whitespace-nowrap rounded-lg border transition-colors cursor-pointer shrink-0 ${
                socialMedia.facebook.enabled
                  ? "bg-[#16a34a] border-[#15803d] text-white"
                  : "bg-surface border-theme text-secondary hover:text-theme"
              }`}
            >
              {socialMedia.facebook.enabled ? "Active" : "Disabled"}
            </button>
          </div>

          <div className="space-y-2.5 pt-1">
            <SafeCounterInput
              id="fb-url"
              label="Page URL"
              value={socialMedia.facebook.url}
              onChange={(val) => updateSocialField("facebook", "url", val)}
              placeholder="https://facebook.com/yourpage"
              max={PORTAL_LIMITS.SOCIAL_URL}
              error={fbUrlErr}
            />

            <SafeCounterInput
              id="fb-name"
              label="Display Name"
              value={socialMedia.facebook.pageName}
              onChange={(val) => updateSocialField("facebook", "pageName", val)}
              placeholder="The Spice Garden"
              max={PORTAL_LIMITS.FB_PAGE_NAME}
              error={fbNameErr}
            />
          </div>
        </div>
      </div>

      {/* Guest Wi-Fi Sharing Section */}
      <div className="pt-5 border-t border-theme space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-surface-raised border border-theme text-primary flex items-center justify-center shrink-0">
              <Wifi size={16} strokeWidth={1.5} />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-semibold text-theme">
                Guest Wi-Fi credentials
              </h4>
              <p className="text-xs text-secondary mt-0.5">
                Displays Wi-Fi credentials to seated guests inside the portal.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              updateWifiSettings({ enabled: !socialMedia.wifiSharing.enabled })
            }
            className={`h-8 px-3 text-xs font-medium whitespace-nowrap rounded-lg border transition-colors cursor-pointer shrink-0 self-start sm:self-auto ${
              socialMedia.wifiSharing.enabled
                ? "bg-[#16a34a] border-[#15803d] text-white"
                : "bg-surface border-theme text-secondary hover:text-theme"
            }`}
          >
            {socialMedia.wifiSharing.enabled ? "Card visible" : "Card hidden"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <SafeCounterInput
            id="wifi-ssid"
            label="Wi-Fi Network Name (SSID)"
            required={wifiEnabled}
            value={socialMedia.wifiSharing.ssid}
            onChange={(val) => updateWifiSettings({ ssid: val })}
            placeholder="Restaurant_Guest_WiFi"
            max={PORTAL_LIMITS.WIFI_SSID}
            error={wifiSsidErr}
            className="font-mono-tabular"
          />

          <SafeCounterInput
            id="wifi-pass"
            label="Wi-Fi Password"
            required={wifiEnabled && socialMedia.wifiSharing.security !== "Open"}
            value={socialMedia.wifiSharing.password}
            onChange={(val) => updateWifiSettings({ password: val })}
            placeholder={socialMedia.wifiSharing.security === "Open" ? "No password needed" : "Min 8 characters"}
            max={PORTAL_LIMITS.WIFI_PASSWORD}
            error={wifiPassErr}
            className="font-mono-tabular"
          />

          <div>
            <label className="block text-xs font-medium text-theme mb-1.5">
              Security Protocol
            </label>
            <select
              value={socialMedia.wifiSharing.security}
              onChange={(e) => updateWifiSettings({ security: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-theme bg-surface text-theme focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-light)] focus:border-[var(--color-primary)]"
            >
              <option value="WPA2">WPA2 Personal</option>
              <option value="WPA3">WPA3</option>
              <option value="WEP">WEP</option>
              <option value="Open">Open (No Password)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Follow & Win Social Incentive Campaign */}
      <div className="pt-5 border-t border-theme space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-surface-raised border border-theme text-primary flex items-center justify-center shrink-0">
              <Sparkles size={16} strokeWidth={1.5} />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-semibold text-theme">
                Follow &amp; Win campaign banner
              </h4>
              <p className="text-xs text-secondary mt-0.5">
                Encourage guests to follow your handle for a dessert or discount perk.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              updateFollowIncentive({
                enabled: !socialMedia.followIncentive.enabled,
              })
            }
            className={`h-8 px-3 text-xs font-medium whitespace-nowrap rounded-lg border transition-colors cursor-pointer shrink-0 self-start sm:self-auto ${
              socialMedia.followIncentive.enabled
                ? "bg-[#16a34a] border-[#15803d] text-white"
                : "bg-surface border-theme text-secondary hover:text-theme"
            }`}
          >
            {socialMedia.followIncentive.enabled ? "Campaign active" : "Campaign paused"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SafeCounterInput
            id="campaign-title"
            label="Campaign Title Headline"
            value={socialMedia.followIncentive.title}
            onChange={(val) => updateFollowIncentive({ title: val })}
            placeholder="e.g. Follow Us & Get 10% Off Dessert"
            max={PORTAL_LIMITS.CAMPAIGN_TITLE}
            error={campTitleErr}
          />

          <SafeCounterInput
            id="campaign-desc"
            label="Campaign Instructions"
            value={socialMedia.followIncentive.description}
            onChange={(val) => updateFollowIncentive({ description: val })}
            placeholder="e.g. Show your follow screen to the service captain"
            max={PORTAL_LIMITS.CAMPAIGN_DESC}
            error={campDescErr}
          />
        </div>
      </div>
    </div>
  );
}
