import { useState, useCallback, useEffect } from "react";
import Select from "react-select";
import { ExternalLink, LoaderCircle, LocateFixed, MapPin, Navigation, X } from "lucide-react";
import { toast } from "sonner";
import Input from "../../../../components/ui/Input";
import Textarea from "../../../../components/ui/Textarea";
import Button from "../../../../components/ui/Button";
import EditorShell from "../shared/EditorShell";
import FormBlock from "../shared/FormBlock";
import FieldError from "../shared/FieldError";
import { checkboxClass } from "../shared/fieldStyles";
import { validateMap } from "../../utils/validation";
import {
  buildViewUrl,
  reverseGeocode,
  formatAddress,
  parseLocationInput,
  getDeviceLocation
} from "../../utils/maps";
import { websiteApi } from "../../../../api/website.api";
import { useProfileStore } from "../../../../store/profileStore";
import LocationMapPicker from "./LocationMapPicker";
import { INDIAN_STATES, COUNTRY_OPTIONS, selectCustomStyles } from "../../../../constants/addressConstants";

export default function MapEditor({ section, onSave, onCancel }) {
  const profile = useProfileStore((s) => s.profile);
  const profileAddr = profile?.address || profile?.detailedAddress || {};

  const [content, setContent] = useState(() => {
    const initialContent = section.content || {};
    const loc = initialContent.location || {};
    return {
      ...initialContent,
      location: {
        houseNumber: loc.houseNumber !== undefined ? loc.houseNumber : (loc.line1 !== undefined ? loc.line1 : (profileAddr.line1 || "")),
        street: loc.street !== undefined ? loc.street : (loc.line2 !== undefined ? loc.line2 : (profileAddr.line2 !== undefined ? profileAddr.line2 : "")),
        area: loc.area !== undefined ? loc.area : (profileAddr.area || ""),
        landmark: loc.landmark !== undefined ? loc.landmark : (profileAddr.landmark || ""),
        city: loc.city !== undefined ? loc.city : (profileAddr.city || ""),
        state: loc.state !== undefined ? loc.state : (profileAddr.state || "Rajasthan"),
        pincode: loc.pincode !== undefined ? loc.pincode : (profileAddr.pincode || ""),
        country: loc.country !== undefined ? loc.country : (profileAddr.country || "India"),
        latitude: loc.latitude || "",
        longitude: loc.longitude || ""
      }
    };
  });

  const [errors, setErrors] = useState({});
  const [pinnedPlaceName, setPinnedPlaceName] = useState("");
  const [googleMapsInput, setGoogleMapsInput] = useState("");
  const [importingMaps, setImportingMaps] = useState(false);
  const [detectingGPS, setDetectingGPS] = useState(false);

  // Sync from profile only if initial location is completely uninitialized
  useEffect(() => {
    if (profileAddr && Object.keys(profileAddr).length > 0) {
      setContent((prev) => {
        const cur = prev.location || {};
        if (!cur.city && !cur.pincode) {
          return {
            ...prev,
            location: {
              ...cur,
              houseNumber: profileAddr.line1 || cur.houseNumber || "",
              street: profileAddr.line2 !== undefined ? profileAddr.line2 : (cur.street || ""),
              area: profileAddr.area || cur.area || "",
              landmark: profileAddr.landmark || cur.landmark || "",
              city: profileAddr.city || cur.city || "",
              state: profileAddr.state || cur.state || "Rajasthan",
              pincode: profileAddr.pincode || cur.pincode || "",
              country: profileAddr.country || cur.country || "India",
            }
          };
        }
        return prev;
      });
    }
  }, [profileAddr]);

  const location = content.location || {};

  const setLocationField = (key) => (e) => {
    const val = typeof e === "string" ? e : e?.target?.value ?? "";
    setContent((c) => ({
      ...c,
      location: { ...c.location, [key]: val }
    }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: "" }));
    }
  };

  const handleCoordinatesChange = useCallback(async (lat, lng, knownName = "") => {
    setContent((c) => ({
      ...c,
      location: {
        ...c.location,
        latitude: lat,
        longitude: lng
      }
    }));

    if (knownName) {
      setPinnedPlaceName(knownName);
    } else {
      try {
        const place = await reverseGeocode(lat, lng);
        if (place) setPinnedPlaceName(place);
      } catch (err) {
        // Ignore reverse geocode failures
      }
    }
  }, []);

  const handleImportFromGoogleMaps = async () => {
    const raw = (googleMapsInput || "").trim();
    if (!raw) {
      toast.error("Please paste a Google Maps link or coordinates (e.g. 25.7532, 71.3965).");
      return;
    }

    setImportingMaps(true);
    try {
      const parsed = parseLocationInput(raw);

      if (parsed && !parsed.isShortUrl && parsed.latitude && parsed.longitude) {
        await handleCoordinatesChange(parsed.latitude, parsed.longitude);
        toast.success(`Exact location imported: ${parsed.latitude}, ${parsed.longitude}`);
        setGoogleMapsInput("");
        return;
      }

      // If it's a short URL (maps.app.goo.gl, goo.gl/maps) or HTTP URL needing redirect resolution
      if (parsed?.isShortUrl || /^https?:\/\//i.test(raw)) {
        try {
          const res = await websiteApi.resolveMapsUrl(parsed?.url || raw);
          if (res.data?.success && res.data.latitude && res.data.longitude) {
            await handleCoordinatesChange(res.data.latitude, res.data.longitude);
            toast.success(`Google Maps location imported: ${res.data.latitude}, ${res.data.longitude}`);
            setGoogleMapsInput("");
            return;
          }
        } catch (apiErr) {
          const errMsg = apiErr.response?.data?.message || apiErr.message;
          toast.error(errMsg || "Could not resolve Google Maps link.");
          return;
        }
      }

      toast.error(
        "Could not detect coordinates from this link. Tip: Right-click on Google Maps to copy coordinates directly (e.g. 25.753214, 71.396521)."
      );
    } catch (err) {
      toast.error("Failed to parse location. Please enter coordinates directly.");
    } finally {
      setImportingMaps(false);
    }
  };

  const handleDetectCurrentLocation = async () => {
    setDetectingGPS(true);
    try {
      const loc = await getDeviceLocation();
      await handleCoordinatesChange(loc.latitude, loc.longitude);
      toast.success(
        `📍 Current GPS location detected! (~${loc.accuracy}m accuracy)`
      );
    } catch (err) {
      toast.error(err.message || "Failed to detect current location.");
    } finally {
      setDetectingGPS(false);
    }
  };

  const handleManualCoordChange = (field) => (e) => {
    const rawVal = e.target.value;
    // Allow numbers, minus, decimal point
    if (rawVal !== "" && !/^-?\d*\.?\d*$/.test(rawVal)) return;

    setContent((c) => ({
      ...c,
      location: { ...c.location, [field]: rawVal }
    }));

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }

    const otherField = field === "latitude" ? "longitude" : "latitude";
    const otherVal = content.location?.[otherField];

    const numCur = parseFloat(rawVal);
    const numOther = parseFloat(otherVal);

    if (!isNaN(numCur) && !isNaN(numOther) && rawVal.includes(".")) {
      const lat = field === "latitude" ? numCur : numOther;
      const lng = field === "longitude" ? numCur : numOther;
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        reverseGeocode(lat, lng).then((name) => {
          if (name) setPinnedPlaceName(name);
        }).catch(() => { });
      }
    }
  };

  const handleSave = () => {
    const loc = content.location || {};
    const houseNumber = String(loc.houseNumber !== undefined ? loc.houseNumber : (loc.line1 || "")).trim();
    const street = String(loc.street !== undefined ? loc.street : (loc.line2 || "")).trim();
    const area = String(loc.area || "").trim();
    const landmark = String(loc.landmark || "").trim();
    const city = String(loc.city || "").trim();
    const state = String(loc.state || "").trim();
    const pincode = String(loc.pincode || "").trim();
    const country = String(loc.country || "India").trim();

    const fullAddressLine = [
      houseNumber,
      street,
      area,
      landmark ? `Near ${landmark}` : null,
      city,
      state,
      pincode,
      country
    ].filter(Boolean).join(", ");

    const updatedLocation = {
      ...loc,
      houseNumber,
      line1: houseNumber,
      street,
      line2: street,
      area,
      landmark,
      city,
      state,
      pincode,
      country,
      addressLine: fullAddressLine
    };

    const updatedContent = {
      ...content,
      location: updatedLocation
    };

    const validationErrors = validateMap(updatedContent);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length === 0) {
      onSave(updatedContent);
    }
  };

  const viewUrl = buildViewUrl(location);
  const isPinned = location.latitude && location.longitude;
  const currentStateOption = INDIAN_STATES.find((s) => s.value.toLowerCase() === (location.state || "").toLowerCase()) ||
    (location.state ? { value: location.state, label: location.state } : null);
  const currentCountryOption = COUNTRY_OPTIONS.find((c) => c.value.toLowerCase() === (location.country || "India").toLowerCase()) ||
    { value: location.country || "India", label: location.country || "India" };

  return (
    <EditorShell
      title="Map & Location Section"
      description="Show visitors your exact restaurant location with an interactive map and navigation"
      onBack={onCancel}
      onSave={handleSave}
    >
      <div>
        <Input
          label="Section Title"
          value={content.title || ""}
          onChange={(e) => setContent((c) => ({ ...c, title: e.target.value }))}
          placeholder="Find Us"
        />
        <FieldError message={errors.title} />
      </div>

      <Textarea
        label="Section Description"
        value={content.description || ""}
        onChange={(e) => setContent((c) => ({ ...c, description: e.target.value }))}
        placeholder="Visit us for lunch or dinner. We would love to see you."
        rows={2}
      />

      {/* Address Details Block: Strictly for static website address display */}
      <FormBlock
        title="Restaurant Address Details (Static Text on Website)"
        description="This text address is displayed statically on your website's location card and footer. It does not affect the map pin or navigation."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Input
              label="House / Building / Flat No."
              value={location.houseNumber || ""}
              onChange={setLocationField("houseNumber")}
              placeholder="e.g. Shop 4 / Flat 12 / Plot 45"
            />
            <FieldError message={errors.houseNumber} />
          </div>

          <div>
            <Input
              label="Street Address / Road"
              value={location.street || ""}
              onChange={setLocationField("street")}
              placeholder="e.g. Station Road, MG Marg"
            />
            <FieldError message={errors.street} />
          </div>

          <div>
            <Input
              label="Area / Locality"
              value={location.area || ""}
              onChange={setLocationField("area")}
              placeholder="e.g. Shastri Nagar, Tilak Nagar"
            />
            <FieldError message={errors.area} />
          </div>

          <div>
            <Input
              label="Landmark"
              value={location.landmark || ""}
              onChange={setLocationField("landmark")}
              placeholder="e.g. Opposite City Hospital"
            />
            <FieldError message={errors.landmark} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-theme mb-1.5">
              City <span className="text-red-500">*</span>
            </label>
            <Input
              value={location.city || ""}
              onChange={setLocationField("city")}
              placeholder="e.g. Barmer, Jaipur"
            />
            <FieldError message={errors.city} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-theme mb-1.5">
              State <span className="text-red-500">*</span>
            </label>
            <Select
              options={INDIAN_STATES}
              value={currentStateOption}
              onChange={(opt) => setLocationField("state")(opt?.value || "")}
              placeholder="Select State"
              styles={selectCustomStyles}
              isClearable
            />
            <FieldError message={errors.state} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-theme mb-1.5">
              PIN Code <span className="text-red-500">*</span>
            </label>
            <Input
              value={location.pincode || ""}
              onChange={(e) => setLocationField("pincode")(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="e.g. 344001 (6 digits)"
              maxLength={6}
            />
            <FieldError message={errors.pincode} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-theme mb-1.5">
              Country <span className="text-red-500">*</span>
            </label>
            <Select
              options={COUNTRY_OPTIONS}
              value={currentCountryOption}
              onChange={(opt) => setLocationField("country")(opt?.value || "India")}
              styles={selectCustomStyles}
            />
            <FieldError message={errors.country} />
          </div>
        </div>
      </FormBlock>

      {/* Interactive Map & Navigation: Current location, Google Maps link & coordinates */}
      <FormBlock
        title="Map Location & Navigation (Interactive Pin & Directions)"
        description="Used exclusively for the interactive map and the 'Get Directions' button on your website. Set via Google Maps link, current GPS, or exact coordinates."
      >
        {/* Google Maps Link / Coordinates Importer & GPS Detector */}
        <div className="bg-primary/5 dark:bg-primary/10 border border-primary/20 rounded-xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-theme flex items-center gap-1.5">
              <Navigation size={14} className="text-primary" />
              Import Exact Location from Google Maps
            </span>
            <span className="text-[11px] text-secondary">
              Paste Link or Coordinates
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={googleMapsInput}
                onChange={(e) => setGoogleMapsInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleImportFromGoogleMaps();
                  }
                }}
                placeholder="Paste Google Maps link (e.g. https://maps.app.goo.gl/...) or coordinates (e.g. 25.753214, 71.396521)"
                className="w-full h-9 px-3 pr-8 text-xs bg-surface border border-theme rounded-lg text-theme placeholder:text-secondary/60 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
              {googleMapsInput && (
                <button
                  type="button"
                  onClick={() => setGoogleMapsInput("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-secondary hover:text-theme p-0.5"
                >
                  <X size={13} />
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleImportFromGoogleMaps}
                disabled={importingMaps || !googleMapsInput.trim()}
                className="h-9 px-3.5 text-xs font-semibold"
              >
                {importingMaps ? (
                  <LoaderCircle size={14} className="animate-spin mr-1.5" />
                ) : (
                  <MapPin size={14} className="mr-1.5" />
                )}
                Import Pin
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDetectCurrentLocation}
                disabled={detectingGPS}
                className="h-9 px-3 text-xs font-semibold border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
              >
                {detectingGPS ? (
                  <LoaderCircle size={14} className="animate-spin mr-1.5 text-emerald-600" />
                ) : (
                  <LocateFixed size={14} className="mr-1.5 text-emerald-600" />
                )}
                {detectingGPS ? "Detecting GPS..." : "Detect GPS"}
              </Button>
            </div>
          </div>

          <p className="text-[11px] text-secondary leading-relaxed">
            💡 <strong>Tip:</strong> Open Google Maps → search your restaurant → tap <strong>Share &gt; Copy link</strong>, or right-click to copy coordinates (e.g. <code>25.7532, 71.3965</code>), and paste here.
          </p>
        </div>

        {/* Solution 3: Direct Editable Latitude & Longitude Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="block text-xs font-semibold text-theme mb-1">
              Latitude (Exact GPS)
            </label>
            <Input
              value={location.latitude || ""}
              onChange={handleManualCoordChange("latitude")}
              placeholder="e.g. 25.753214 (-90 to 90)"
            />
            <FieldError message={errors.latitude} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-theme mb-1">
              Longitude (Exact GPS)
            </label>
            <Input
              value={location.longitude || ""}
              onChange={handleManualCoordChange("longitude")}
              placeholder="e.g. 71.396521 (-180 to 180)"
            />
            <FieldError message={errors.longitude} />
          </div>
        </div>

        <LocationMapPicker
          latitude={location.latitude}
          longitude={location.longitude}
          onChange={handleCoordinatesChange}
          height="380px"
          interactive={true}
        />

        <div className="space-y-2 pt-2 text-xs">
          {isPinned ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-medium border border-emerald-200">
                  <MapPin size={13} className="text-emerald-600" />
                  Pinned: {location.latitude}, {location.longitude}
                </span>
                <span className="text-secondary">Drag pin to adjust</span>
              </div>

              {viewUrl && (
                <a
                  href={viewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline font-medium shrink-0"
                >
                  <ExternalLink size={13} />
                  Open in Google Maps
                </a>
              )}
            </div>
          ) : (
            <span className="text-secondary flex items-center gap-1.5">
              <MapPin size={14} className="text-primary" />
              Paste a Google Maps link or coordinates, click "Detect GPS", or click anywhere on the map to place your pin.
            </span>
          )}

          {pinnedPlaceName && (
            <p className="text-secondary text-[11px] truncate" title={pinnedPlaceName}>
              📍 <strong>Location:</strong> {pinnedPlaceName}
            </p>
          )}
        </div>
      </FormBlock>

      {/* Options */}
      <FormBlock title="Website Display Settings">
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={content.showDirections !== false}
            onChange={(e) => setContent((c) => ({ ...c, showDirections: e.target.checked }))}
            className={checkboxClass}
          />
          <span className="text-theme font-medium">Show "Get Directions" button on website</span>
        </label>
        <p className="text-xs text-secondary ml-6">
          When clicked by customers, opens turn-by-turn navigation in their native Google Maps / Apple Maps app.
        </p>
      </FormBlock>
    </EditorShell>
  );
}
