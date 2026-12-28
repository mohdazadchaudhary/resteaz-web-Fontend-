"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  BarChart3,
  Bike,
  CalendarDays,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Percent,
  QrCode,
  ReceiptText,
  Settings,
  ShoppingBag,
  Store,
  TrendingUp,
  Truck,
  User,
  Users,
  Utensils,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import OrgContact from "@/components/OrgContact";
import { adminApi } from "@/lib/adminApi";
import { clearAuth, getAuthUser, type AuthUser, type StaffRole } from "@/lib/auth";

interface NavItem {
  href?: string;
  label: string;
  icon: LucideIcon;
  planned?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Operations",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard },
      { href: "/admin/sales", label: "Sales & Revenue", icon: TrendingUp },
      { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
      { href: "/admin/restaurants", label: "Restaurants / Branches", icon: Store },
      { href: "/admin/tables", label: "Tables & QR Management", icon: QrCode },
      { href: "/admin/billing", label: "Billing & Sessions", icon: ReceiptText },
      { href: "/admin/kitchen", label: "Kitchen Display", icon: ChefHat },
    ],
  },
  {
    title: "Catalog & stock",
    items: [
      { href: "/admin/menu", label: "Menu & Categories", icon: Utensils },
      { href: "/admin/inventory", label: "Inventory & Grocery", icon: Package },
      { href: "/admin/suppliers", label: "Suppliers & Purchases", icon: Truck },
    ],
  },
  {
    title: "People",
    items: [
      { href: "/admin/employees", label: "Employees & Staff", icon: Users },
      { href: "/admin/attendance", label: "Attendance", icon: CalendarDays },
      { href: "/admin/payroll", label: "Salary & Payroll", icon: Wallet },
    ],
  },
  {
    title: "Fulfilment",
    items: [
      { href: "/admin/delivery", label: "Delivery Management", icon: Bike },
      { href: "/admin/customers", label: "Customers", icon: User },
      { href: "/admin/payments", label: "Payments & Transactions", icon: CreditCard },
    ],
  },
  {
    title: "Growth",
    items: [
      { label: "Offers & Discounts", icon: Percent, planned: false, href: "/admin/offers" },
      { href: "/admin/reports", label: "Reports & Analytics", icon: BarChart3 },
    ],
  },
  {
    title: "System",
    items: [
      { href: "/admin/settings", label: "Settings", icon: Settings },
      { href: "/admin/audit", label: "Audit Logs", icon: ClipboardList },
    ],
  },
];

const ADMIN_ONLY_PATHS = [
  "/admin/employees",
  "/admin/attendance",
  "/admin/payroll",
  "/admin/settings",
  "/admin/audit",
];

/** Role-based visibility for the admin navigation (the backend enforces the same rules). */
function canAccess(href: string, role?: StaffRole): boolean {
  if (!role) return false;
  if (role === "ADMIN") return true;
  if (ADMIN_ONLY_PATHS.some((path) => href === path || href.startsWith(`${path}/`))) return false;
  if (role === "KITCHEN") return href === "/admin/kitchen";
  return true;
}

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  // AdminShell is only mounted on the client after the auth gate, so a lazy
  // initializer is safe and avoids an extra render.
  const [user] = useState<AuthUser | null>(() => getAuthUser());

  useEffect(() => {
    if (user?.role === "KITCHEN" && pathname === "/admin") {
      router.replace("/admin/kitchen");
    }
  }, [user, pathname, router]);

  const logout = async () => {
    await adminApi.logout().catch(() => undefined);
    clearAuth();
    router.replace("/admin/login");
  };

  const visibleGroups = NAV_GROUPS
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.href || canAccess(item.href, user?.role)),
    }))
    .filter((group) => group.items.length > 0);

  const flatItems = NAV_GROUPS.flatMap((group) => group.items);
  const currentLabel = flatItems.find((item) =>
    item.href && (pathname === item.href
      || (item.href !== "/admin" && pathname.startsWith(`${item.href}/`))))?.label
    ?? "Overview";

  const renderSidebar = (mobile: boolean) => {
    const showLabels = mobile || !collapsed;
    return (
      <aside className={`flex h-full flex-col border-r border-stone-200 bg-white ${showLabels ? "w-64" : "w-16"}`}>
        <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-stone-200 px-3">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-stone-900 text-white">
            <Utensils className="h-4 w-4" />
          </div>
          {showLabels && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-stone-900">RestEaz</p>
              <p className="truncate text-[10px] font-medium uppercase tracking-widest text-stone-400">
                Admin console
              </p>
            </div>
          )}
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto px-2 py-3">
          {visibleGroups.map((group) => (
            <div key={group.title}>
              {showLabels && (
                <p className="px-2 pb-1 text-[9px] font-bold uppercase tracking-[0.14em] text-stone-400">
                  {group.title}
                </p>
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = Boolean(item.href) && (pathname === item.href
                    || (item.href !== "/admin" && pathname.startsWith(`${item.href}/`)));
                  const content = (
                    <span
                      title={!showLabels ? item.label : undefined}
                      className={`flex items-center gap-2.5 rounded-lg px-2 py-2 text-xs font-medium transition ${
                        active
                          ? "bg-stone-900 text-white shadow-sm"
                          : item.planned
                            ? "cursor-not-allowed text-stone-400"
                            : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                      } ${showLabels ? "" : "justify-center"}`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {showLabels && <span className="flex-1 truncate">{item.label}</span>}
                      {showLabels && item.planned && (
                        <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-stone-400">
                          Soon
                        </span>
                      )}
                    </span>
                  );
                  return (
                    <li key={item.label}>
                      {item.href ? (
                        <Link href={item.href} onClick={() => setMobileOpen(false)}>
                          {content}
                        </Link>
                      ) : (
                        content
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-stone-200 p-2">
          <Link
            href="/"
            className={`mb-1 flex items-center gap-2 rounded-lg px-2 py-2 text-[10px] font-semibold text-stone-500 transition hover:bg-stone-100 hover:text-stone-900 ${showLabels ? "" : "justify-center"}`}
            title="Open customer app"
          >
            <Utensils className="h-4 w-4 shrink-0" />
            {showLabels && <span>Open customer app</span>}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            className="hidden w-full items-center justify-center rounded-lg p-2 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 lg:flex"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
      </aside>
    );
  };

  return (
    <div className="flex min-h-screen bg-stone-50 text-stone-900">
      <div className="sticky top-0 hidden h-screen shrink-0 lg:block">
        {renderSidebar(false)}
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="absolute inset-0 bg-stone-900/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 h-full">{renderSidebar(true)}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-stone-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-stone-400">
                Admin
              </p>
              <h1 className="text-sm font-bold tracking-tight text-stone-900">{currentLabel}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-stone-500">
            {user && (
              <span className="hidden items-center gap-1.5 rounded-full border border-stone-200 bg-white px-2.5 py-1 font-semibold text-stone-700 sm:inline-flex">
                {user.username}
                <span className="rounded bg-stone-900 px-1.5 py-0.5 text-[9px] font-bold text-white">
                  {user.role}
                </span>
              </span>
            )}
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 py-1 font-semibold text-stone-600 transition hover:bg-stone-100"
            >
              <LogOut className="h-3 w-3" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>

        <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-stone-200 px-4 py-4 text-center text-[11px] text-stone-500 sm:px-6">
          <OrgContact />
          <a
            href="https://www.linkedin.com/in/mohdazadchaudhary5/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Developed by © Mohd Azad Chaudhary on LinkedIn (opens in a new tab)"
            className="rounded-sm font-semibold underline underline-offset-2 transition-colors hover:text-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
          >
            Developed by © Mohd Azad Chaudhary
          </a>
        </footer>
      </div>
    </div>
  );
}
