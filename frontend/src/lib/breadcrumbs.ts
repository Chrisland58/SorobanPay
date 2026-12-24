/**
 * breadcrumbs.ts
 *
 * Route-aware breadcrumb resolution for nested Merchant and Admin views (Issue #1788).
 *
 * Security & orientation invariants:
 * - Pathnames are normalized before matching (stripping queries/hashes,
 *   decoding safely, and resolving `.` / `..` traversal segments).
 * - Admin destinations (`/admin` and `/admin/*`) are strictly fail-closed:
 *   when `isAdminAuthorized` is false or omitted, NO admin-only breadcrumb
 *   items are ever returned.
 * - Non-nested top-level routes (e.g. `/`, `/dashboard`, `/history`) return
 *   an empty trail so unrelated pages remain uncluttered.
 */

export interface BreadcrumbItem {
  /** Human-readable label shown to users and screen readers. */
  label: string;
  /** Destination route path. */
  href: string;
  /** True for the current active page (rendered with aria-current="page"). */
  isCurrent: boolean;
  /** Marks destinations that must never be exposed to unauthorized users. */
  adminOnly?: boolean;
}

export interface BreadcrumbContext {
  /** Current route pathname (e.g. "/merchant", "/reports", "/admin/tenants"). */
  pathname: string | null | undefined;
  /**
   * Whether the viewer is verified as an authorized administrator.
   * Defaults to `false` (fail-closed).
   */
  isAdminAuthorized?: boolean;
  /** Optional active subsection label within the current page (e.g. "Tenants"). */
  sectionLabel?: string | null;
}

const MERCHANT_SEGMENT_LABELS: Record<string, string> = {
  reports: "Reports",
  analytics: "Analytics",
  subscribers: "Subscribers",
  payouts: "Payouts",
  webhooks: "Webhooks",
  settings: "Settings",
};

const ADMIN_SEGMENT_LABELS: Record<string, string> = {
  metrics: "Protocol Metrics",
  tenants: "Tenants",
  "protocol-fee": "Protocol Fee",
  fees: "Protocol Fee",
  settings: "Settings",
  audit: "Audit Log",
};

function safeDecodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/**
 * Normalize a raw route pathname by removing query/hash fragments, decoding
 * percent-encoded segments safely, and resolving dot-segments (`.` and `..`).
 */
export function normalizePathname(rawPath: string | null | undefined): string {
  if (!rawPath || typeof rawPath !== "string") return "";

  const withoutQueryOrHash = rawPath.split(/[?#]/, 1)[0].trim();
  if (!withoutQueryOrHash) return "";

  const decodedPath = safeDecodeSegment(withoutQueryOrHash);
  const rawSegments = decodedPath.split("/");
  const resolvedSegments: string[] = [];

  for (const part of rawSegments) {
    const trimmed = part.trim();
    if (!trimmed || trimmed === ".") continue;
    if (trimmed === "..") {
      resolvedSegments.pop();
      continue;
    }
    resolvedSegments.push(trimmed);
  }

  return resolvedSegments.length === 0 ? "/" : `/${resolvedSegments.join("/")}`;
}

/**
 * Returns true if the pathname targets an admin-only route (`/admin` or `/admin/*`).
 */
export function isAdminPath(pathname: string | null | undefined): boolean {
  const normalized = normalizePathname(pathname).toLowerCase();
  return normalized === "/admin" || normalized.startsWith("/admin/");
}

/**
 * Humanize an arbitrary URL segment safely using known labels or title-casing.
 */
function formatSegmentLabel(
  segment: string,
  knownLabels: Record<string, string>,
): string {
  const key = segment.toLowerCase();
  if (knownLabels[key]) {
    return knownLabels[key];
  }

  const cleaned = segment.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return "Details";

  return cleaned
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

/**
 * Defense-in-depth filter ensuring no admin-only destination is ever exposed
 * to an unauthorized user.
 */
export function filterAuthorizedBreadcrumbs(
  items: BreadcrumbItem[],
  isAdminAuthorized = false,
): BreadcrumbItem[] {
  const filtered = isAdminAuthorized
    ? items
    : items.filter((item) => !item.adminOnly && !isAdminPath(item.href));

  return filtered.map((item, idx) => ({
    ...item,
    isCurrent: idx === filtered.length - 1,
  }));
}

/**
 * Build an ordered breadcrumb trail for nested merchant and admin routes.
 */
export function buildBreadcrumbs({
  pathname,
  isAdminAuthorized = false,
  sectionLabel,
}: BreadcrumbContext): BreadcrumbItem[] {
  const normalized = normalizePathname(pathname);
  if (!normalized || normalized === "/") {
    return [];
  }

  const segments = normalized.slice(1).split("/");
  const rootSegment = segments[0].toLowerCase();
  const trimmedSection = sectionLabel?.trim() || "";

  // ── Admin routes (/admin, /admin/*) — fail-closed ─────────────────────────
  if (rootSegment === "admin") {
    if (!isAdminAuthorized) {
      return [];
    }

    const items: BreadcrumbItem[] = [
      { label: "Home", href: "/", isCurrent: false },
      { label: "Admin Dashboard", href: "/admin", isCurrent: false, adminOnly: true },
    ];

    let accumulatedPath = "/admin";
    for (const seg of segments.slice(1)) {
      accumulatedPath += `/${seg}`;
      items.push({
        label: formatSegmentLabel(seg, ADMIN_SEGMENT_LABELS),
        href: accumulatedPath,
        isCurrent: false,
        adminOnly: true,
      });
    }

    if (trimmedSection) {
      items.push({
        label: trimmedSection,
        href: accumulatedPath,
        isCurrent: true,
        adminOnly: true,
      });
    }

    return filterAuthorizedBreadcrumbs(items, true);
  }

  // ── Merchant reports route (/reports, /reports/*) ─────────────────────────
  if (rootSegment === "reports") {
    const items: BreadcrumbItem[] = [
      { label: "Home", href: "/", isCurrent: false },
      { label: "Merchant Portal", href: "/merchant", isCurrent: false },
      { label: "Reports", href: "/reports", isCurrent: false },
    ];

    let accumulatedPath = "/reports";
    for (const seg of segments.slice(1)) {
      accumulatedPath += `/${seg}`;
      items.push({
        label: formatSegmentLabel(seg, MERCHANT_SEGMENT_LABELS),
        href: accumulatedPath,
        isCurrent: false,
      });
    }

    if (trimmedSection) {
      items.push({
        label: trimmedSection,
        href: accumulatedPath,
        isCurrent: true,
      });
    }

    return filterAuthorizedBreadcrumbs(items, isAdminAuthorized);
  }

  // ── Merchant portal routes (/merchant, /merchant/*) ───────────────────────
  if (rootSegment === "merchant") {
    const items: BreadcrumbItem[] = [
      { label: "Home", href: "/", isCurrent: false },
      { label: "Merchant Portal", href: "/merchant", isCurrent: false },
    ];

    let accumulatedPath = "/merchant";
    for (const seg of segments.slice(1)) {
      accumulatedPath += `/${seg}`;
      items.push({
        label: formatSegmentLabel(seg, MERCHANT_SEGMENT_LABELS),
        href: accumulatedPath,
        isCurrent: false,
      });
    }

    if (trimmedSection) {
      items.push({
        label: trimmedSection,
        href: accumulatedPath,
        isCurrent: true,
      });
    }

    return filterAuthorizedBreadcrumbs(items, isAdminAuthorized);
  }

  return [];
}
