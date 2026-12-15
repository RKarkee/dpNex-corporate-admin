import {
  BarChart3,
  Bell,
  ClipboardCheck,
  Contact,
  FileBarChart2,
  FileText,
  Landmark,
  Layers,
  LifeBuoy,
  LayoutDashboard,
  ListChecks,
  Package,
  PackageSearch,
  PiggyBank,
  Receipt,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Truck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  title: string;
  href?: string;
  icon: LucideIcon;
  children?: NavItem[];
  /**
   * A permission name exactly as `/me` returns it — `view_user`, not
   * `users.view`. Names are globally unique, so no group prefix is needed.
   * Omit to show the item to every signed-in user.
   */
  permission?: string;
  /** Visible if the user holds *any* of these. Use for a section that several
   *  permissions can open. Ignored when `permission` is set. */
  anyPermission?: string[];
};

export const sidebarNav: NavItem[] = [
  {
    title: "Dashboard",
    href: "/dashboard",
    // QA FE-113. Keep in step with `dashboard/permissions.ts`.
    anyPermission: ["view_reports_summary"],
    icon: LayoutDashboard,
  },
  {
    title: "Check Rate / Track",
    href: "/rate-track",
    icon: PackageSearch,
    // Either tab is worth opening — see `rate-track/permissions.ts`.
    anyPermission: ["view_rate", "track_consignment"],
  },
  {
    title: "Users",
    href: "/users",
    icon: Users,
    // `corporate_view_any_user` is the list-scope grant; `view_user` covers a
    // user who may only open their own record. Either should reveal the link.
    anyPermission: ["corporate_view_any_user", "view_user"],
  },
  {
    title: "Roles",
    href: "/roles",
    icon: ShieldCheck,
    // `corporate_view_any_role` is the list grant; `view_role` covers opening
    // a single role. Either should reveal the section.
    anyPermission: ["corporate_view_any_role", "view_role"],
  },
  {
    title: "Consignments",
    icon: Package,
    children: [
      {
        title: "Requests",
        href: "/consignments/request",
        icon: FileText,
        anyPermission: ["view_consignment", "create_consignment"],
      },
      {
        title: "Shipments",
        href: "/consignments/admin",
        icon: Shield,
        anyPermission: ["view_consignment", "view_any_consignment"],
      },
    ],
  },
  {
    title: "Pickup Requests",
    href: "/pickup-requests",
    icon: Truck,
    // The list API needs one of these (Postman). Keep in step with
    // `pickup-requests/permissions.ts`.
    anyPermission: ["view_pickup_request", "view_any_pickup_request", "manage_pickup_requests"],
  },
  {
    title: "Reports",
    icon: BarChart3,
    // Each report is gated by the permission its API checks (QA FE-113);
    // keep in step with `reports/*/permissions.ts`.
    children: [
      {
        title: "Consignment",
        href: "/reports/consignments",
        icon: FileBarChart2,
        // QA FE-113. Name from QA only: confirm with backend.
        anyPermission: ["view_reports_operations"],
      },
      {
        title: "Customer",
        href: "/reports/customers",
        icon: Contact,
        anyPermission: ["view_reports_summary"],
      },
      {
        title: "Requests",
        href: "/reports/requests",
        icon: ListChecks,
        // QA FE-113. Name from QA only: confirm with backend.
        anyPermission: ["view_reports_operations"],
      },
      {
        title: "Billing",
        href: "/reports/billing",
        icon: Receipt,
        anyPermission: ["view_reports_financial"],
      },
      {
        title: "Outstanding",
        href: "/reports/outstanding",
        icon: PiggyBank,
        anyPermission: ["view_reports_financial"],
      },
      {
        title: "Summary",
        href: "/reports/summary",
        icon: Layers,
        anyPermission: ["view_reports_summary"],
      },
    ],
  },
  {
    title: "Billing",
    icon: Wallet,
    children: [
      {
        title: "Invoice",
        href: "/billing/invoices",
        icon: Receipt,
        // See `billing/invoices/permissions.ts`.
        permission: "view_billing",
      },
      {
        title: "Billing Accounts",
        href: "/billing/accounts",
        icon: Landmark,
        // No grant of its own in `/me` — rides on the billing group's
        // `view_billing`. See `billing/accounts/permissions.ts`.
        permission: "view_billing",
      },
    ],
  },
  {
    title: "Approval Requests",
    href: "/approval-requests",
    icon: ClipboardCheck,
    // Approvals are granted per request type — see
    // `approval-requests/permissions.ts`. Holding any one of these is enough
    // to have a list worth opening.
    anyPermission: [
      "request_credit_limit",
      "request_discounts",
      "request_corporate_setting_update",
    ],
  },
  {
    title: "Notifications",
    icon: Bell,
    children: [
      {
        title: "Inbox",
        href: "/notifications",
        icon: Bell,
      },
      {
        title: "Settings",
        href: "/notifications/settings",
        icon: SlidersHorizontal,
      },
    ],
  },
  {
    title: "Support Tickets",
    href: "/support-tickets",
    icon: LifeBuoy,
    // No permission gate: support is open to every signed-in user of the
    // corporate, and the API scopes the list to their own tickets anyway.
  },
  {
    title:"Profile",
    href:"/profile",
    icon:Users,
    // anyPermission:["view_profile","create_profile"]
  }
];
