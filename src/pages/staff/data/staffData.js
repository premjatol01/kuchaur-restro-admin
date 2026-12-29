export const ADMIN_ONLY_MODULES = [
  "Website",
  "Restaurant Profile",
  "Subscription",
  "Settings",
];

export const PERMISSION_GROUPS = [
  {
    group: "Orders & Live Kitchen",
    description: "Orders module: monitor incoming KOT tickets, update dish status, and manage dining sessions",
    permissions: [
      { id: "orders_view", label: "View Orders & KOT", description: "Access the Orders module to view active tickets and order history" },
      { id: "orders_manage", label: "Update Order Status", description: "Accept, mark preparing, ready, served, or cancel orders" },
      { id: "table_sessions", label: "Manage Table Sessions", description: "Open table sessions, add items, and close dining sessions" },
    ],
  },
  {
    group: "Floor Map, Tables & QR",
    description: "Floor map and Tables & QR modules: track live table occupancy and manage QR standees",
    permissions: [
      { id: "tables_view", label: "View Floor Map & Tables", description: "Access Floor Map and Tables & QR to monitor occupancy and standees" },
      { id: "tables_manage", label: "Manage Tables & Export QR", description: "Add or edit tables, assign QR templates, and download QR ZIP files" },
    ],
  },
  {
    group: "Menu Management",
    description: "Menu module: manage categories, dishes, combo meals, pricing, and availability",
    permissions: [
      { id: "menu_view", label: "View Menu, Categories & Combos", description: "Access the Menu module to view items, categories, and combos" },
      { id: "menu_manage", label: "Edit Menu, Categories & Combos", description: "Create or update dishes, categories, combos, and prices" },
      { id: "menu_availability", label: "Toggle Dish Availability", description: "Mark menu items as Available or Unavailable in real time" },
    ],
  },
  {
    group: "Portal Handler & Guest Service",
    description: "Portal handler module: configure diner ordering portal, table games, and waiter alerts",
    permissions: [
      { id: "portal_handler", label: "Portal Categories, Social & Ordering", description: "Configure Top 5 categories, bestsellers, Social/Wi-Fi, and ordering controls" },
      { id: "table_games", label: "Table Games Controls", description: "Toggle Foodie Trivia, Dare & Spin Wheel, and Tic-Tac-Toe" },
      { id: "waiter_handler", label: "Waiter Service Requests", description: "Configure waiter call presets and handle table service alerts" },
    ],
  },
  {
    group: "Offers, Promos & Reviews",
    description: "Offers & promos and Reviews modules: run table discounts and moderate diner feedback",
    permissions: [
      { id: "offers_manage", label: "Manage Offers & Promos", description: "Create, filter, and manage promo codes and discount offers" },
      { id: "reviews_manage", label: "Moderate Reviews & Top 5", description: "Accept or reject customer reviews and feature Portfolio Top 5 reviews" },
    ],
  },
  {
    group: "POS Settlement & Staff RBAC",
    description: "POS settlement and Staff & RBAC modules: collect payments, export reports, and manage staff",
    permissions: [
      { id: "billing_settle", label: "POS Billing & Settlement", description: "Access POS Settlement to record Cash, Card, or UPI payments" },
      { id: "gst_reports", label: "GST Invoices & Excel Exports", description: "Generate GST receipts and export orders or settlement Excel sheets" },
      { id: "staff_manage", label: "Manage Staff & Roles (RBAC)", description: "Access Staff & RBAC to invite members and update permissions" },
    ],
  },
];

export const ALL_PERMISSION_IDS = PERMISSION_GROUPS.flatMap((g) => g.permissions.map((p) => p.id));

export const PRESET_ROLES = [
  {
    id: "admin",
    name: "Restaurant Admin",
    badgeColor: "bg-red-500/10 text-[#dc2626] border-red-500/20",
    description: "Full unrestricted access to all operational modules plus Website, Profile, Subscription, and Settings.",
    permissions: ALL_PERMISSION_IDS,
    isProtected: true,
  },
  {
    id: "manager",
    name: "Floor Manager",
    badgeColor: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
    description: "Oversees Orders, Floor Map, Tables & QR, Menu, Portal Handler, Offers, Reviews, and POS settlements.",
    permissions: [
      "orders_view", "orders_manage", "table_sessions",
      "menu_view", "menu_manage", "menu_availability",
      "tables_view", "tables_manage",
      "portal_handler", "table_games", "waiter_handler",
      "offers_manage", "reviews_manage",
      "billing_settle"
    ],
  },
  {
    id: "kitchen",
    name: "Kitchen Staff / Chef",
    badgeColor: "bg-amber-500/10 text-[#c27803] border-amber-500/20",
    description: "Uses Orders to accept, prepare, and serve KOT tickets, plus Menu availability toggles.",
    permissions: [
      "orders_view", "orders_manage",
      "menu_view", "menu_availability"
    ],
  },
  {
    id: "waiter",
    name: "Waiter / Captain",
    badgeColor: "bg-emerald-500/10 text-[#16a34a] border-emerald-500/20",
    description: "Handles Floor Map, table sessions, waiter requests, order status checks, and menu lookup.",
    permissions: [
      "orders_view", "table_sessions",
      "tables_view", "waiter_handler", "menu_view"
    ],
  },
  {
    id: "cashier",
    name: "Cashier / Billing",
    badgeColor: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
    description: "Operates POS Settlement to close table bills, collect payments, and export GST reports.",
    permissions: [
      "orders_view", "table_sessions",
      "billing_settle", "gst_reports"
    ],
  },
  {
    id: "custom",
    name: "Custom Role",
    badgeColor: "bg-surface-raised text-secondary border-theme",
    description: "Tailored permission set configured manually for specialized team members.",
    permissions: [],
  },
];

export const INITIAL_STAFF_MEMBERS = [];
