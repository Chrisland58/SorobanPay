"use client";

/**
 * Breadcrumbs.tsx
 *
 * Semantic WAI-ARIA breadcrumb navigation for nested Merchant and Admin views
 * (Issue #1788).
 *
 * Accessibility:
 * - Uses `<nav aria-label="Breadcrumb">` containing an ordered list (`<ol>`).
 * - Ancestor routes render as `<Link>` elements for predictable parent navigation.
 * - The active route renders as non-interactive text with `aria-current="page"`.
 * - Visual separators are marked `aria-hidden="true"`.
 *
 * Security:
 * - Admin-only destinations are fail-closed (`isAdminAuthorized` defaults to `false`)
 *   and never rendered for unauthorized users.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { buildBreadcrumbs } from "@/lib/breadcrumbs";

export interface BreadcrumbsProps {
  /** Optional explicit pathname override; defaults to the active Next.js route. */
  pathname?: string | null;
  /**
   * Whether the viewer is authorized for admin destinations.
   * Defaults to `false` (fail-closed).
   */
  isAdminAuthorized?: boolean;
  /** Optional active subsection label within the current page. */
  sectionLabel?: string | null;
  /** Optional custom accessible name for the navigation landmark. */
  ariaLabel?: string;
  /** Optional wrapper classes. */
  className?: string;
}

export function Breadcrumbs({
  pathname,
  isAdminAuthorized = false,
  sectionLabel,
  ariaLabel = "Breadcrumb",
  className = "",
}: BreadcrumbsProps) {
  const routePathname = usePathname();
  const effectivePathname = pathname ?? routePathname;

  const items = buildBreadcrumbs({
    pathname: effectivePathname,
    isAdminAuthorized,
    sectionLabel,
  });

  if (items.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label={ariaLabel}
      data-testid="breadcrumbs"
      className={className}
    >
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-gray-400">
        {items.map((item, index) => {
          const isCurrent = item.isCurrent || index === items.length - 1;
          return (
            <li
              key={`${item.href}-${item.label}-${index}`}
              className="inline-flex items-center gap-1.5"
            >
              {index > 0 && (
                <span aria-hidden="true" className="text-gray-600 select-none">
                  /
                </span>
              )}
              {isCurrent ? (
                <span
                  aria-current="page"
                  className="font-medium text-gray-200"
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="text-gray-400 hover:text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded"
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default Breadcrumbs;
