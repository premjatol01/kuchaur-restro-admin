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
        className={`w-full px-3 py-2 text-xs rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none ${
          error
            ? "border-red-400 focus:border-red-500"
            : "border-theme focus:border-primary"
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
    <div className="space-y-6">
      {/* Overview Banner */}
      <div className="bg-surface rounded-xl border border-theme p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center shrink-0 mt-0.5">
            <Globe size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-theme">
              Social Media & Table Connectivity Handler
            </h3>
            <p className="text-xs text-secondary mt-0.5">
              Connect your official social channels, Google Reviews link, WhatsApp support, and guest Wi-Fi credentials shown on the mobile portal.
            </p>
          </div>
        </div>
      </div>

      {/* Grid of Social Channels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Instagram Profile */}
        <div className="bg-surface rounded-xl border border-theme p-4 space-y-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 via-pink-600 to-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <InstagramIcon size={18} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-theme">Instagram</h4>
                <p className="text-[11px] text-secondary">
                  Display feed handle & follow prompts
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleSocialChannel("instagram")}
              className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-colors ${
                socialMedia.instagram.enabled
                  ? "bg-green-100 border-green-300 text-green-700"
                  : "bg-gray-100 border-gray-300 text-gray-600"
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
                  className={`w-full px-3 py-2 text-xs rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none ${
                    igUrlErr ? "border-red-400 focus:border-red-500" : "border-theme focus:border-primary"
                  }`}
                />
                <button
                  type="button"
                  disabled={Boolean(igUrlErr) || !socialMedia.instagram.url}
                  onClick={() => window.open(socialMedia.instagram.url, "_blank")}
                  className="p-2 rounded-lg border border-theme text-secondary hover:text-primary hover:bg-surface-soft shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ExternalLink size={16} />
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
        <div className="bg-surface rounded-xl border border-theme p-4 space-y-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Star size={18} className="fill-white" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-theme">Google Reviews & Maps</h4>
                <p className="text-[11px] text-secondary">
                  Prompt happy guests to rate your restaurant
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleSocialChannel("googleReview")}
              className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-colors ${
                socialMedia.googleReview.enabled
                  ? "bg-green-100 border-green-300 text-green-700"
                  : "bg-gray-100 border-gray-300 text-gray-600"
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
                  className={`w-full px-3 py-2 text-xs rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none ${
                    gUrlErr ? "border-red-400 focus:border-red-500" : "border-theme focus:border-primary"
                  }`}
                />
                <button
                  type="button"
                  disabled={Boolean(gUrlErr) || !socialMedia.googleReview.reviewUrl}
                  onClick={() => window.open(socialMedia.googleReview.reviewUrl, "_blank")}
                  className="p-2 rounded-lg border border-theme text-secondary hover:text-primary hover:bg-surface-soft shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ExternalLink size={16} />
                </button>
              </div>
              {gUrlErr && <p className="text-[11px] text-red-500 mt-1">{gUrlErr}</p>}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="google-star-rating" className="block text-xs font-semibold text-theme mb-1">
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
                  className={`w-full px-3 py-2 text-xs rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none ${
                    gRatingErr ? "border-red-400 focus:border-red-500" : "border-theme focus:border-primary"
                  }`}
                />
                {gRatingErr && <p className="text-[11px] text-red-500 mt-1">{gRatingErr}</p>}
              </div>
              <div>
                <label htmlFor="google-review-count" className="block text-xs font-semibold text-theme mb-1">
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
                  className={`w-full px-3 py-2 text-xs rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none ${
                    gCountErr ? "border-red-400 focus:border-red-500" : "border-theme focus:border-primary"
                  }`}
                />
                {gCountErr && <p className="text-[11px] text-red-500 mt-1">{gCountErr}</p>}
              </div>
            </div>
          </div>
        </div>

        {/* WhatsApp Helpline */}
        <div className="bg-surface rounded-xl border border-theme p-4 space-y-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <MessageCircle size={18} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-theme">WhatsApp Concierge</h4>
                <p className="text-[11px] text-secondary">
                  Instant table concierge & manager chat
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleSocialChannel("whatsapp")}
              className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-colors ${
                socialMedia.whatsapp.enabled
                  ? "bg-green-100 border-green-300 text-green-700"
                  : "bg-gray-100 border-gray-300 text-gray-600"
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
        <div className="bg-surface rounded-xl border border-theme p-4 space-y-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <FacebookIcon size={18} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-theme">Facebook Page</h4>
                <p className="text-[11px] text-secondary">
                  Official community page
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleSocialChannel("facebook")}
              className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-colors ${
                socialMedia.facebook.enabled
                  ? "bg-green-100 border-green-300 text-green-700"
                  : "bg-gray-100 border-gray-300 text-gray-600"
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

      {/* Guest Wi-Fi Sharing Card */}
      <div className="bg-surface rounded-xl border border-theme p-4 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
              <Wifi size={20} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-theme">
                Guest Wi-Fi Sharing Card
              </h4>
              <p className="text-xs text-secondary mt-0.5">
                Automatically displays Wi-Fi network credentials to seated customers inside the order portal.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              updateWifiSettings({ enabled: !socialMedia.wifiSharing.enabled })
            }
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
              socialMedia.wifiSharing.enabled
                ? "bg-green-100 border-green-300 text-green-700"
                : "bg-gray-100 border-gray-300 text-gray-600"
            }`}
          >
            {socialMedia.wifiSharing.enabled ? "Wi-Fi Card Visible" : "Card Hidden"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <SafeCounterInput
            id="wifi-ssid"
            label="Wi-Fi Network Name (SSID)"
            required={wifiEnabled}
            value={socialMedia.wifiSharing.ssid}
            onChange={(val) => updateWifiSettings({ ssid: val })}
            placeholder="Restaurant_Guest_WiFi"
            max={PORTAL_LIMITS.WIFI_SSID}
            error={wifiSsidErr}
            className="font-mono"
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
            className="font-mono font-bold"
          />

          <div>
            <label className="block text-xs font-semibold text-theme mb-1.5">
              Security Protocol
            </label>
            <select
              value={socialMedia.wifiSharing.security}
              onChange={(e) => updateWifiSettings({ security: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-lg border border-theme bg-surface text-theme focus:outline-none focus:border-primary"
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
      <div className="bg-surface rounded-xl border border-theme p-4 space-y-3.5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <Sparkles size={20} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-theme">
                "Follow & Win" Table Campaign Banner
              </h4>
              <p className="text-xs text-secondary mt-0.5">
                Incentivize diners to follow your social handle by offering a complimentary dessert, shot, or discount.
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
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
              socialMedia.followIncentive.enabled
                ? "bg-green-100 border-green-300 text-green-700"
                : "bg-gray-100 border-gray-300 text-gray-600"
            }`}
          >
            {socialMedia.followIncentive.enabled ? "Campaign Active" : "Campaign Paused"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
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
