import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Armchair, Clock, CreditCard, Image, LayoutGrid, MapPin, Phone, RotateCcw, Store,
} from "lucide-react";
import { toast } from "sonner";
import { useProfileStore } from "../../store/profileStore";
import BasicInformationForm from "./components/BasicInformationForm";
import BrandingForm from "./components/BrandingForm";
import ContactInformationForm from "./components/ContactInformationForm";
import AddressForm from "./components/AddressForm";
import MenuMasterSection from "./components/MenuMasterSection";
import TableConfigSection from "./components/TableConfigSection";
import SubscriptionSection from "./components/SubscriptionSection";

import UnsavedChangesModal from "./modals/UnsavedChangesModal";
import Button from "../../components/ui/Button";

const TABS = [
  { id: "basic", label: "Basic Information", icon: Store },
  { id: "branding", label: "Branding", icon: Image },
  { id: "contact", label: "Contact", icon: Phone },
  { id: "address", label: "Address", icon: MapPin },
  { id: "menu", label: "Menu Master", icon: LayoutGrid },
  { id: "tables", label: "Table Configuration", icon: Armchair },
  { id: "subscription", label: "Subscription", icon: CreditCard },
];

function SkeletonLoader() {
  return (
    <div className="space-y-4 opacity-70">
      <div className="h-8 bg-surface-raised border border-theme rounded-xl w-1/3" />
      <div className="h-4 bg-surface-raised border border-theme rounded-xl w-1/2" />
      <div className="bg-surface rounded-2xl border border-theme p-6 space-y-3">
        {[1, 2, 3].map((i) => <div key={i} className="h-10 bg-surface-raised rounded-xl" />)}
      </div>
    </div>
  );
}

export default function RestaurantProfilePage() {
  const { profile, loading, error, isDirty, fetchProfile, discardChanges } = useProfileStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [pendingTab, setPendingTab] = useState(null);
  const [showUnsaved, setShowUnsaved] = useState(false);

  const validTabIds = TABS.map((t) => t.id);
  const rawSection = searchParams.get("section") || searchParams.get("tab");
  const activeTab = validTabIds.includes(rawSection) ? rawSection : "basic";

  useEffect(() => {
    fetchProfile();
  }, [activeTab, fetchProfile]);

  useEffect(() => {
    if (!searchParams.get("section") && !searchParams.get("tab")) {
      setSearchParams({ section: "basic" }, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleTabChange = (tabId) => {
    if (isDirty) {
      setPendingTab(tabId);
      setShowUnsaved(true);
    } else {
      setSearchParams({ section: tabId });
    }
  };

  const handleStay = () => {
    setShowUnsaved(false);
    setPendingTab(null);
  };

  const handleLeave = () => {
    discardChanges();
    if (pendingTab) {
      setSearchParams({ section: pendingTab });
    }
    setPendingTab(null);
    setShowUnsaved(false);
    toast.info("Changes discarded.");
  };

  const handleDiscard = () => {
    discardChanges();
    toast.info("Changes discarded.");
  };

  if (loading) return <SkeletonLoader />;

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
        <p className="text-red-500 font-medium text-sm">{error}</p>
        <button
          onClick={() => fetchProfile(true)}
          className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-5">
        {/* Horizontal Pill Strip on Mobile, Vertical Sidebar on Desktop */}
        <aside className="lg:w-60 flex-shrink-0">
          <nav className="bg-surface rounded-2xl border border-theme p-1.5 flex lg:flex-col overflow-x-auto scrollbar-none gap-1 lg:gap-0.5">
            {TABS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => handleTabChange(id)}
                  className={`shrink-0 lg:w-full flex items-center gap-2 text-left px-3 py-2 lg:py-2.5 rounded-xl text-xs lg:text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? "bg-surface-raised text-theme font-medium"
                      : "text-secondary hover:text-theme hover:bg-surface-raised/60"
                  }`}
                >
                  <Icon size={16} strokeWidth={1.5} className={`flex-shrink-0 ${isActive ? "text-primary" : ""}`} />
                  {label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {activeTab === "basic" && <BasicInformationForm />}
          {activeTab === "branding" && <BrandingForm />}
          {activeTab === "contact" && <ContactInformationForm />}
          {activeTab === "address" && <AddressForm />}
          {activeTab === "menu" && <MenuMasterSection />}
          {activeTab === "tables" && <TableConfigSection />}
          {activeTab === "subscription" && <SubscriptionSection />}
        </div>
      </div>

      {showUnsaved && <UnsavedChangesModal onStay={handleStay} onLeave={handleLeave} />}
    </div>
  );
}
