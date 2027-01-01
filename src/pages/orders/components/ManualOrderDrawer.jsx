import { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import { useOrdersStore } from "../../../store/ordersStore";
import { useMenuStore } from "../../../store/menuStore";
import { useTablesQRStore } from "../../../store/tablesQRStore";
import { formatTableName } from "../../../utils/formatTableName";
import Drawer from "../../../components/ui/Drawer";
import Select from "../../../components/ui/Select";
import Button from "../../../components/ui/Button";
import SearchInput from "../../../components/ui/SearchInput";
import { formatCurrency, itemLabel } from "../utils/orderUtils";
import FieldCounterLabel from "./FieldCounterLabel";
import {
  ORDER_FIELD_LIMITS,
  validateCustomerMobile,
  validateCustomerName,
  validateItemQuantity,
  validateTableSelection,
} from "../utils/orderValidation";

export default function ManualOrderDrawer({ isOpen, onClose, initialTableId = "" }) {
  const { addOrder, sessions } = useOrdersStore();
  const { menuItems, combos } = useMenuStore();

  // One row for each thing that can be ordered: a dish, each portion of a dish, or a combo.
  const orderable = useMemo(() => {
    const rows = [];
    menuItems.forEach((item) => {
      if (item.status !== "available") return;
      if (item.hasVariants && item.variants?.length) {
        item.variants
          .filter((v) => v.status !== "unavailable")
          .forEach((v) => rows.push({ key: `${item.id}|${v.name}`, menuItemId: item.id, name: item.name, variantName: v.name, price: v.price }));
      } else {
        rows.push({ key: item.id, menuItemId: item.id, name: item.name, variantName: null, price: item.price });
      }
    });
    combos.forEach((combo) => {
      if (combo.status === "available") {
        rows.push({ key: combo.id, menuItemId: combo.id, name: combo.name, variantName: null, price: combo.price, isCombo: true });
      }
    });
    return rows;
  }, [menuItems, combos]);
  const tablesList = useTablesQRStore((state) => state.tables);

  const tables = useMemo(() => {
    return tablesList.map((t) => ({
      value: t.id,
      label: formatTableName(t.tableNo || t.tableId || t.number),
    }));
  }, [tablesList]);

  const [selectedTable, setSelectedTable] = useState(initialTableId || "");
  const [customerName, setCustomerName] = useState("");
  const [customerMobile, setCustomerMobile] = useState("");
  const [cart, setCart] = useState({});
  const [menuSearch, setMenuSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Live feedback states
  const [touched, setTouched] = useState({
    table: false,
    name: false,
    mobile: false,
    items: false,
  });
  const [nameLimitMsg, setNameLimitMsg] = useState("");
  const [mobileInputWarning, setMobileInputWarning] = useState("");
  const [qtyLimitMsg, setQtyLimitMsg] = useState("");

  // The floor map does not load the menu by itself
  useEffect(() => {
    if (isOpen) useMenuStore.getState().fetchMenuData();
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      if (initialTableId) setSelectedTable(initialTableId);
      setTouched({ table: false, name: false, mobile: false, items: false });
      setNameLimitMsg("");
      setMobileInputWarning("");
      setQtyLimitMsg("");
    } else {
      setSelectedTable("");
      setCustomerName("");
      setCustomerMobile("");
      setCart({});
      setMenuSearch("");
      setTouched({ table: false, name: false, mobile: false, items: false });
      setNameLimitMsg("");
      setMobileInputWarning("");
      setQtyLimitMsg("");
    }
  }, [isOpen, initialTableId]);

  const activeSession = sessions.find((s) => s.tableId === selectedTable && s.status === "active");

  const filteredMenuItems = useMemo(() => {
    if (!menuSearch) return orderable;
    const term = menuSearch.toLowerCase();
    return orderable.filter((item) => itemLabel(item).toLowerCase().includes(term));
  }, [orderable, menuSearch]);

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .filter(([_, qty]) => qty > 0)
      .map(([key, qty]) => {
        const item = orderable.find((m) => m.key === key);
        return item ? { ...item, quantity: qty } : null;
      })
      .filter(Boolean);
  }, [cart, orderable]);

  const cartTotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // Live errors
  const tableError = touched.table ? validateTableSelection(selectedTable) : "";
  const nameError =
    (touched.name || customerName.length > 0 ? validateCustomerName(customerName) : "") || nameLimitMsg;
  const mobileError =
    customerMobile.length > 0 || mobileInputWarning
      ? validateCustomerMobile(customerMobile, { nonDigitAttempted: Boolean(mobileInputWarning) })
      : "";
  const itemsError =
    qtyLimitMsg ||
    (touched.items && cartItems.length === 0 ? "Please add at least one menu item to the order." : "");

  const handleTableChange = (val) => {
    setSelectedTable(val);
    setTouched((prev) => ({ ...prev, table: true }));
  };

  const handleNameChange = (e) => {
    let val = e.target.value;
    setTouched((prev) => ({ ...prev, name: true }));
    if (val.length > ORDER_FIELD_LIMITS.CUSTOMER_NAME) {
      val = val.slice(0, ORDER_FIELD_LIMITS.CUSTOMER_NAME);
      setNameLimitMsg(`Maximum ${ORDER_FIELD_LIMITS.CUSTOMER_NAME} characters reached.`);
    } else if (val.length === ORDER_FIELD_LIMITS.CUSTOMER_NAME) {
      setNameLimitMsg(`Maximum ${ORDER_FIELD_LIMITS.CUSTOMER_NAME} characters reached.`);
    } else {
      setNameLimitMsg("");
    }
    setCustomerName(val);
  };

  const handleMobileChange = (e) => {
    const raw = e.target.value;
    setTouched((prev) => ({ ...prev, mobile: true }));
    const hadNonDigits = /[^\d]/.test(raw);
    const digitsOnly = raw.replace(/\D/g, "");
    const exceededMax = digitsOnly.length > ORDER_FIELD_LIMITS.CUSTOMER_MOBILE;
    const clamped = digitsOnly.slice(0, ORDER_FIELD_LIMITS.CUSTOMER_MOBILE);

    if (hadNonDigits) {
      setMobileInputWarning("Mobile number can contain digits (0-9) only.");
    } else if (exceededMax) {
      setMobileInputWarning(`Maximum ${ORDER_FIELD_LIMITS.CUSTOMER_MOBILE} digits allowed.`);
    } else {
      setMobileInputWarning("");
    }

    setCustomerMobile(clamped);
  };

  const setItemQuantity = (itemId, rawQty) => {
    setTouched((prev) => ({ ...prev, items: true }));
    const parsed = Math.max(0, Math.floor(Number(rawQty) || 0));
    if (parsed > ORDER_FIELD_LIMITS.ITEM_QUANTITY_MAX) {
      setQtyLimitMsg(`Maximum ${ORDER_FIELD_LIMITS.ITEM_QUANTITY_MAX} quantity allowed per item.`);
      setCart((prev) => ({ ...prev, [itemId]: ORDER_FIELD_LIMITS.ITEM_QUANTITY_MAX }));
      return;
    }
    setQtyLimitMsg("");
    setCart((prev) => ({ ...prev, [itemId]: parsed }));
  };

  const updateQuantity = (itemId, delta) => {
    setTouched((prev) => ({ ...prev, items: true }));
    const current = cart[itemId] || 0;
    const nextQty = current + delta;
    if (nextQty > ORDER_FIELD_LIMITS.ITEM_QUANTITY_MAX) {
      setQtyLimitMsg(`Maximum ${ORDER_FIELD_LIMITS.ITEM_QUANTITY_MAX} quantity allowed per item.`);
      return;
    }
    setQtyLimitMsg("");
    setCart((prev) => ({ ...prev, [itemId]: Math.max(0, nextQty) }));
  };

  const handleSubmit = async () => {
    setTouched({ table: true, name: true, mobile: true, items: true });

    const nextTableErr = validateTableSelection(selectedTable);
    const nextNameErr = validateCustomerName(customerName);
    const nextMobileErr = customerMobile ? validateCustomerMobile(customerMobile) : "";
    const nextItemsErr =
      cartItems.length === 0
        ? "Please add at least one menu item to the order."
        : cartItems.map((i) => validateItemQuantity(i.quantity)).find(Boolean) || "";

    const firstError = nextTableErr || nextNameErr || nextMobileErr || nextItemsErr;
    if (firstError) {
      toast.error(firstError);
      return;
    }

    setSubmitting(true);
    try {
      const res = await addOrder({
        tableId: selectedTable,
        sessionId: activeSession?.id,
        source: "manual",
        customer: {
          name: customerName.trim() || null,
          mobile: customerMobile || null,
        },
        items: cartItems.map((item) => ({
          menuItemId: item.menuItemId,
          name: item.name,
          variantName: item.variantName || undefined,
          quantity: item.quantity,
          price: item.price,
        })),
      });

      if (res?.ok) {
        toast.success("Manual order added successfully.");
        handleClose();
      } else {
        // The menu may have changed since it was loaded here
        useMenuStore.getState().fetchMenuData(true);
        toast.error(res?.error || "Failed to add manual order");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setSelectedTable("");
    setCustomerName("");
    setCustomerMobile("");
    setCart({});
    setMenuSearch("");
    setTouched({ table: false, name: false, mobile: false, items: false });
    setNameLimitMsg("");
    setMobileInputWarning("");
    setQtyLimitMsg("");
    onClose();
  };

  return (
    <Drawer isOpen={isOpen} onClose={handleClose} title="Add Manual Order" size="lg">
      <div className="space-y-5">
        {/* Table Selection */}
        <div>
          <Select
            label="Select Table"
            required
            value={selectedTable}
            onChange={handleTableChange}
            options={[{ value: "", label: "Select a table" }, ...tables]}
            error={tableError}
          />
          {selectedTable && activeSession && (
            <div className="mt-2 p-3 bg-purple-50 border border-purple-200 rounded-lg">
              <p className="text-sm text-purple-700 font-medium">● Active Session</p>
              <p className="text-xs text-purple-600">Current Session Total: {formatCurrency(activeSession.total)}</p>
              <p className="text-xs text-purple-600 mt-1">This order will add to the existing session.</p>
            </div>
          )}
          {selectedTable && !activeSession && (
            <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-700 font-medium">○ No Active Session</p>
              <p className="text-xs text-green-600">This order will start a new table session.</p>
            </div>
          )}
        </div>

        {/* Customer Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldCounterLabel
              htmlFor="manual-order-customer-name"
              label="Customer Name"
              optional
              count={customerName.length}
              max={ORDER_FIELD_LIMITS.CUSTOMER_NAME}
              hasError={Boolean(nameError)}
            />
            <input
              id="manual-order-customer-name"
              type="text"
              value={customerName}
              onChange={handleNameChange}
              onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
              placeholder="e.g. Rahul Sharma"
              className={`w-full px-3 py-2 rounded-lg border text-sm text-theme bg-surface transition-colors placeholder:text-secondary focus:outline-none focus:ring-2 ${
                nameError
                  ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                  : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
              }`}
            />
            {nameError && <p className="text-xs text-red-500 mt-1">{nameError}</p>}
          </div>

          <div>
            <FieldCounterLabel
              htmlFor="manual-order-customer-mobile"
              label="Customer Mobile"
              optional
              count={customerMobile.length}
              max={ORDER_FIELD_LIMITS.CUSTOMER_MOBILE}
              hasError={Boolean(mobileError)}
            />
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-theme bg-primary-light/20 text-theme text-sm select-none">
                +91
              </span>
              <input
                id="manual-order-customer-mobile"
                type="tel"
                inputMode="numeric"
                value={customerMobile}
                onChange={handleMobileChange}
                onBlur={() => setTouched((prev) => ({ ...prev, mobile: true }))}
                placeholder="10-digit mobile number"
                className={`w-full px-3 py-2 rounded-r-lg border text-sm text-theme bg-surface transition-colors placeholder:text-secondary focus:outline-none focus:ring-2 ${
                  mobileError
                    ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                    : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                }`}
              />
            </div>
            {mobileError ? (
              <p className="text-xs text-red-500 mt-1">{mobileError}</p>
            ) : customerMobile.length === ORDER_FIELD_LIMITS.CUSTOMER_MOBILE ? (
              <p className="text-xs text-emerald-600 mt-1">Valid 10-digit mobile number</p>
            ) : (
              <p className="text-xs text-secondary mt-1">Used to link visit history & loyalty</p>
            )}
          </div>
        </div>

        {/* Menu Items */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-theme">
              Add Items <span className="text-red-500">*</span>
            </h3>
            <span className="text-xs text-secondary">
              {cartItems.length} item{cartItems.length === 1 ? "" : "s"} selected
            </span>
          </div>
          <SearchInput
            value={menuSearch}
            onChange={setMenuSearch}
            placeholder="Search menu items..."
            maxLength={ORDER_FIELD_LIMITS.MENU_SEARCH}
            showCount
          />
          <div
            className={`space-y-2 max-h-64 overflow-y-auto border rounded-lg p-2 ${
              itemsError ? "border-red-400" : "border-theme"
            }`}
          >
            {filteredMenuItems.length === 0 ? (
              <p className="text-center text-secondary py-4 text-sm">No menu items found.</p>
            ) : (
              filteredMenuItems.map((item) => {
                const currentQty = cart[item.key] || 0;
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between p-2 hover:bg-primary-light/20 rounded"
                  >
                    <div>
                      <p className="text-sm font-medium text-theme">{itemLabel(item)}{item.isCombo && <span className="ml-1.5 text-[11px] font-normal text-secondary">Combo</span>}</p>
                      <p className="text-xs text-secondary">{formatCurrency(item.price)}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, -1)}
                        disabled={currentQty === 0}
                        aria-label={`Decrease ${itemLabel(item)}`}
                        className="w-7 h-7 rounded-full bg-gray-200 text-theme hover:bg-gray-300 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={ORDER_FIELD_LIMITS.ITEM_QUANTITY_MAX}
                        value={currentQty}
                        onChange={(e) => setItemQuantity(item.key, e.target.value)}
                        aria-label={`${itemLabel(item)} quantity`}
                        className="w-12 h-7 text-center text-sm text-theme bg-surface border border-theme rounded-md focus:outline-none focus:border-[var(--color-primary)]"
                      />
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, 1)}
                        disabled={currentQty >= ORDER_FIELD_LIMITS.ITEM_QUANTITY_MAX}
                        aria-label={`Increase ${itemLabel(item)}`}
                        className="w-7 h-7 rounded-full bg-primary text-white hover:bg-primary-light flex items-center justify-center disabled:opacity-40 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          {itemsError && <p className="text-xs text-red-500">{itemsError}</p>}
        </div>

        {/* Order Summary */}
        {cartItems.length > 0 && (
          <div className="bg-primary-light/20 rounded-lg p-4">
            <h4 className="font-medium text-theme mb-3">Order Summary</h4>
            <div className="space-y-2">
              {cartItems.map((item) => (
                <div key={item.key} className="flex justify-between text-sm">
                  <span className="text-theme">
                    {itemLabel(item)} × {item.quantity}
                  </span>
                  <span className="text-theme">{formatCurrency(item.price * item.quantity)}</span>
                </div>
              ))}
              <div className="border-t border-theme pt-2 flex justify-between font-medium">
                <span className="text-theme">Total before offers and GST</span>
                <span className="text-theme">{formatCurrency(cartTotal)}</span>
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-3 pt-4 border-t border-theme">
          <Button variant="secondary" className="flex-1" onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <Button className="flex-1" onClick={handleSubmit} loading={submitting}>
            Add Order
          </Button>
        </div>
      </div>
    </Drawer>
  );
}
