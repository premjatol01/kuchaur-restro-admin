import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Tag, ExternalLink, ArrowRight, CheckCircle2, XCircle, Info } from "lucide-react";
import { usePortalHandlerStore } from "../../../store/portalHandlerStore";
import { useOffersStore } from "../../../store/offersStore";
import Button from "../../../components/ui/Button";
import FieldCounterLabel from "../../orders/components/FieldCounterLabel";
import { PORTAL_LIMITS, validatePortalText } from "../utils/portalValidation";

export default function PortalOffersTab() {
  const navigate = useNavigate();
  const { portalData, toggleOffersSection, updateOffersContent } = usePortalHandlerStore();
  const { offers: storeOffers, fetchOffers, loading } = useOffersStore();

  useEffect(() => {
    fetchOffers();
  }, [fetchOffers]);

  const { offers: portalOffers } = portalData;

  // Fallback demo offers if store is empty
  const activeOffers =
    storeOffers && storeOffers.length > 0
      ? storeOffers
      : [
          {
            id: "off-1",
            code: "KUCHAUR20",
            name: "Flat 20% OFF on Dine-In",
            discountType: "percentage",
            discountValue: 20,
            minimumOrderAmount: 799,
            status: "active",
          },
          {
            id: "off-2",
            code: "SWEETTREAT",
            name: "Complimentary Hot Sizzler Brownie",
            discountType: "flat",
            discountValue: 195,
            minimumOrderAmount: 1199,
            status: "active",
          },
          {
            id: "off-3",
            code: "HAPPYHOURS",
            name: "Buy 1 Get 1 on All Mocktails",
            discountType: "percentage",
            discountValue: 50,
            minimumOrderAmount: 0,
            status: "active",
          },
        ];

  return (
    <div className="bg-surface rounded-2xl border border-theme p-4 sm:p-6 space-y-6">
      {/* Header & Section Enable/Disable Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-theme">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-surface-raised border border-theme text-primary flex items-center justify-center shrink-0">
            <Tag size={18} strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-theme">
              Offers &amp; promos on portal
            </h3>
            <p className="text-xs text-secondary mt-0.5">
              Control offers visibility and headline copy shown on the ordering portal.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => toggleOffersSection()}
          className={`h-8 px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border shrink-0 self-start sm:self-auto ${
            portalOffers.enabled
              ? "bg-[#16a34a] border-[#15803d] text-white hover:bg-[#15803d]"
              : "bg-surface border-theme text-secondary hover:bg-surface-raised hover:text-theme"
          }`}
        >
          {portalOffers.enabled ? "Section enabled" : "Section disabled"}
        </button>
      </div>

      {/* Portal Display Content Form */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-theme">
          Portal display content
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldCounterLabel
              htmlFor="portal-offers-title"
              label="Section Title"
              count={(portalOffers.title || "").length}
              max={PORTAL_LIMITS.OFFER_TITLE}
              hasError={Boolean(validatePortalText(portalOffers.title, { label: "Section Title", min: 3, max: PORTAL_LIMITS.OFFER_TITLE }))}
            />
            <input
              id="portal-offers-title"
              type="text"
              maxLength={PORTAL_LIMITS.OFFER_TITLE}
              value={portalOffers.title || ""}
              onChange={(e) => updateOffersContent({ title: e.target.value.slice(0, PORTAL_LIMITS.OFFER_TITLE) })}
              placeholder="e.g. Special Table Offers & Promos"
              className={`w-full px-3 py-2 text-sm rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none focus:ring-2 ${
                validatePortalText(portalOffers.title, { label: "Section Title", min: 3, max: PORTAL_LIMITS.OFFER_TITLE })
                  ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                  : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
              }`}
            />
            {validatePortalText(portalOffers.title, { label: "Section Title", min: 3, max: PORTAL_LIMITS.OFFER_TITLE }) && (
              <p className="text-xs text-red-500 mt-1">
                {validatePortalText(portalOffers.title, { label: "Section Title", min: 3, max: PORTAL_LIMITS.OFFER_TITLE })}
              </p>
            )}
          </div>

          <div>
            <FieldCounterLabel
              htmlFor="portal-offers-subtitle"
              label="Section Subtitle"
              count={(portalOffers.subtitle || "").length}
              max={PORTAL_LIMITS.OFFER_SUBTITLE}
              hasError={Boolean(validatePortalText(portalOffers.subtitle, { label: "Section Subtitle", min: 3, max: PORTAL_LIMITS.OFFER_SUBTITLE }))}
            />
            <input
              id="portal-offers-subtitle"
              type="text"
              maxLength={PORTAL_LIMITS.OFFER_SUBTITLE}
              value={portalOffers.subtitle || ""}
              onChange={(e) => updateOffersContent({ subtitle: e.target.value.slice(0, PORTAL_LIMITS.OFFER_SUBTITLE) })}
              placeholder="e.g. Applicable directly to your dine-in table order at checkout"
              className={`w-full px-3 py-2 text-sm rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none focus:ring-2 ${
                validatePortalText(portalOffers.subtitle, { label: "Section Subtitle", min: 3, max: PORTAL_LIMITS.OFFER_SUBTITLE })
                  ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                  : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
              }`}
            />
            {validatePortalText(portalOffers.subtitle, { label: "Section Subtitle", min: 3, max: PORTAL_LIMITS.OFFER_SUBTITLE }) && (
              <p className="text-xs text-red-500 mt-1">
                {validatePortalText(portalOffers.subtitle, { label: "Section Subtitle", min: 3, max: PORTAL_LIMITS.OFFER_SUBTITLE })}
              </p>
            )}
          </div>
        </div>

        <div>
          <FieldCounterLabel
            htmlFor="portal-offers-announcement"
            label="Announcement Note"
            count={(portalOffers.bannerAnnouncement || "").length}
            max={PORTAL_LIMITS.OFFER_ANNOUNCEMENT}
            hasError={Boolean(validatePortalText(portalOffers.bannerAnnouncement, { label: "Announcement Note", min: 3, max: PORTAL_LIMITS.OFFER_ANNOUNCEMENT }))}
          />
          <input
            id="portal-offers-announcement"
            type="text"
            maxLength={PORTAL_LIMITS.OFFER_ANNOUNCEMENT}
            value={portalOffers.bannerAnnouncement || ""}
            onChange={(e) =>
              updateOffersContent({ bannerAnnouncement: e.target.value.slice(0, PORTAL_LIMITS.OFFER_ANNOUNCEMENT) })
            }
            placeholder="e.g. Show active coupon code to your server or apply directly in table session"
            className={`w-full px-3 py-2 text-sm rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none focus:ring-2 ${
              validatePortalText(portalOffers.bannerAnnouncement, { label: "Announcement Note", min: 3, max: PORTAL_LIMITS.OFFER_ANNOUNCEMENT })
                ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
            }`}
          />
          {validatePortalText(portalOffers.bannerAnnouncement, { label: "Announcement Note", min: 3, max: PORTAL_LIMITS.OFFER_ANNOUNCEMENT }) && (
            <p className="text-xs text-red-500 mt-1">
              {validatePortalText(portalOffers.bannerAnnouncement, { label: "Announcement Note", min: 3, max: PORTAL_LIMITS.OFFER_ANNOUNCEMENT })}
            </p>
          )}
        </div>
      </div>

      {/* Synced Offers List */}
      <div className="space-y-3 pt-5 border-t border-theme">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-theme">
              Live synced offers ({activeOffers.length})
            </h4>
            <p className="text-[11px] text-secondary mt-0.5">
              Discounts and promo codes are managed in the Offers &amp; Promos module.
            </p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            className="w-full sm:w-auto"
            onClick={() => navigate("/offers-promos")}
          >
            <span>Manage offers</span>
            <ArrowRight size={14} strokeWidth={1.5} />
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {activeOffers.map((offer) => {
            const isOfferActive = offer.status === "active";
            const discountLabel =
              offer.discountType === "percentage"
                ? `${offer.discountValue}% OFF`
                : `₹${offer.discountValue} OFF`;

            return (
              <div
                key={offer.id || offer._id || offer.code}
                className="p-3.5 rounded-xl border border-theme bg-surface space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular font-medium text-xs bg-surface-raised border border-theme px-2 py-0.5 rounded text-primary truncate">
                    {offer.code}
                  </span>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full whitespace-nowrap shrink-0 ${
                      isOfferActive
                        ? "bg-emerald-500/10 text-[#16a34a]"
                        : "bg-surface-raised text-secondary"
                    }`}
                  >
                    {isOfferActive ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="min-w-0">
                  <h5 className="text-xs font-medium text-theme truncate">
                    {offer.name || offer.title}
                  </h5>
                  <p className="text-[11px] font-mono-tabular text-secondary mt-0.5">
                    {discountLabel} · Min order: ₹{offer.minimumOrderAmount || 0}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
