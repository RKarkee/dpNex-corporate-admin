
import { hasAnyPermission, hasPermission } from "@/shared/auth/permissions";
import type { User } from "@/shared/auth/types";
import {NavItem} from "@/shared/config/nav-constant"; 
import {sidebarNav} from "@/shared/config/nav-constant";
/**
 * Single source of truth for sidebar navigation.
 * Add an entry here and it appears in the desktop sidebar and the mobile drawer.
 */


/** No `permission` means visible to all. Parents with no surviving children are dropped. */
export function filterNavByPermission(
  items: NavItem[],
  user: User | null,
): NavItem[] {
  return items.reduce<NavItem[]>((acc, item) => {
    const allowed = item.permission
      ? hasPermission(user, item.permission)
      : item.anyPermission
        ? hasAnyPermission(user, item.anyPermission)
        : true;

    if (!allowed) return acc;

    if (item.children && item.children.length > 0) {
      const children = filterNavByPermission(item.children, user);
      if (children.length === 0 && !item.href) return acc;
      acc.push({ ...item, children });
      return acc;
    }

    acc.push(item);
    return acc;
  }, []);
}

/** True when `href` is the current route or an ancestor of it. */
export function isHrefActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** True when any descendant of `item` matches the current route. */
export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.href && isHrefActive(pathname, item.href)) return true;
  return (item.children ?? []).some((child) => isNavItemActive(pathname, child));
}

/** Breadcrumb-ish title lookup used by the page header. */
export function findNavTitle(
  pathname: string,
  items: NavItem[] = sidebarNav,
): string | undefined {
  for (const item of items) {
    if (item.href && isHrefActive(pathname, item.href)) return item.title;
    if (item.children) {
      const nested = findNavTitle(pathname, item.children);
      if (nested) return nested;
    }
  }
  return undefined;
}

/**
 * Where this user starts: the first menu page they may open, in menu order.
 * Dashboard comes first, so users with `view_reports_summary` start there;
 * others (e.g. QA's "Corporate Operations" role) start on the first page their
 * role allows instead of an error (QA FE-113). Falls back to Profile, which
 * has no permission gate.
 */
export function homePathFor(user: User | null): string {
  const first = (items: NavItem[]): string | undefined => {
    for (const item of items) {
      if (item.href) return item.href;
      const nested = item.children ? first(item.children) : undefined;
      if (nested) return nested;
    }
    return undefined;
  };
  return first(filterNavByPermission(sidebarNav, user)) ?? "/profile";
}
