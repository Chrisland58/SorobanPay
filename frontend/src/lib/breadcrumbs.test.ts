/**
 * breadcrumbs.test.ts
 *
 * Unit tests for route breadcrumb generation and admin destination filtering
 * (Issue #1788).
 */

import {
  buildBreadcrumbs,
  filterAuthorizedBreadcrumbs,
  isAdminPath,
  normalizePathname,
  type BreadcrumbItem,
} from "@/lib/breadcrumbs";

describe("normalizePathname", () => {
  it("strips queries, hashes, duplicate slashes, and trailing slashes", () => {
    expect(normalizePathname("/reports/?status=success#top")).toBe("/reports");
    expect(normalizePathname("///merchant//analytics/")).toBe("/merchant/analytics");
    expect(normalizePathname("/")).toBe("/");
  });

  it("resolves dot-segments safely including traversal attempts", () => {
    expect(normalizePathname("/merchant/./reports")).toBe("/merchant/reports");
    expect(normalizePathname("/merchant/../admin")).toBe("/admin");
    expect(normalizePathname("/reports/../../admin/tenants")).toBe("/admin/tenants");
  });

  it("handles empty, null, undefined, and malformed percent-encoding without throwing", () => {
    expect(normalizePathname("")).toBe("");
    expect(normalizePathname(null)).toBe("");
    expect(normalizePathname(undefined)).toBe("");
    expect(normalizePathname("/merchant/%E0%A4%A")).toBe("/merchant/%E0%A4%A");
  });
});

describe("isAdminPath", () => {
  it("matches /admin and nested /admin/* paths case-insensitively", () => {
    expect(isAdminPath("/admin")).toBe(true);
    expect(isAdminPath("/admin/tenants")).toBe(true);
    expect(isAdminPath("/ADMIN/Protocol-Fee")).toBe(true);
    expect(isAdminPath("/admin%2Ftenants")).toBe(true);
    expect(isAdminPath("/merchant/../admin")).toBe(true);
  });

  it("does not match non-admin routes or partial prefixes", () => {
    expect(isAdminPath("/merchant")).toBe(false);
    expect(isAdminPath("/reports")).toBe(false);
    expect(isAdminPath("/administrator")).toBe(false);
    expect(isAdminPath("/")).toBe(false);
  });
});

describe("buildBreadcrumbs – merchant and reports routes", () => {
  it("builds breadcrumbs for /merchant", () => {
    expect(buildBreadcrumbs({ pathname: "/merchant" })).toEqual([
      { label: "Home", href: "/", isCurrent: false },
      { label: "Merchant Portal", href: "/merchant", isCurrent: true },
    ]);
  });

  it("nests /reports under Merchant Portal for predictable parent navigation", () => {
    expect(buildBreadcrumbs({ pathname: "/reports" })).toEqual([
      { label: "Home", href: "/", isCurrent: false },
      { label: "Merchant Portal", href: "/merchant", isCurrent: false },
      { label: "Reports", href: "/reports", isCurrent: true },
    ]);
  });

  it("handles deeper nested merchant and report sub-routes with known and humanized labels", () => {
    expect(buildBreadcrumbs({ pathname: "/merchant/analytics" })).toEqual([
      { label: "Home", href: "/", isCurrent: false },
      { label: "Merchant Portal", href: "/merchant", isCurrent: false },
      { label: "Analytics", href: "/merchant/analytics", isCurrent: true },
    ]);

    expect(buildBreadcrumbs({ pathname: "/merchant/custom_payout-audit" })).toEqual([
      { label: "Home", href: "/", isCurrent: false },
      { label: "Merchant Portal", href: "/merchant", isCurrent: false },
      {
        label: "Custom Payout Audit",
        href: "/merchant/custom_payout-audit",
        isCurrent: true,
      },
    ]);

    expect(
      buildBreadcrumbs({ pathname: "/reports/monthly-export", sectionLabel: "CSV Preview" }),
    ).toEqual([
      { label: "Home", href: "/", isCurrent: false },
      { label: "Merchant Portal", href: "/merchant", isCurrent: false },
      { label: "Reports", href: "/reports", isCurrent: false },
      { label: "Monthly Export", href: "/reports/monthly-export", isCurrent: false },
      { label: "CSV Preview", href: "/reports/monthly-export", isCurrent: true },
    ]);
  });

  it("appends an optional section label on /merchant", () => {
    expect(
      buildBreadcrumbs({ pathname: "/merchant", sectionLabel: "Batch Collection" }),
    ).toEqual([
      { label: "Home", href: "/", isCurrent: false },
      { label: "Merchant Portal", href: "/merchant", isCurrent: false },
      { label: "Batch Collection", href: "/merchant", isCurrent: true },
    ]);
  });
});

describe("buildBreadcrumbs – admin authorization and fail-closed security", () => {
  it("never exposes admin destinations when isAdminAuthorized is omitted or false", () => {
    expect(buildBreadcrumbs({ pathname: "/admin" })).toEqual([]);
    expect(buildBreadcrumbs({ pathname: "/admin", isAdminAuthorized: false })).toEqual([]);
    expect(
      buildBreadcrumbs({ pathname: "/admin/tenants", isAdminAuthorized: false }),
    ).toEqual([]);
    expect(
      buildBreadcrumbs({
        pathname: "/admin/protocol-fee",
        isAdminAuthorized: false,
        sectionLabel: "Protocol Fee",
      }),
    ).toEqual([]);
  });

  it("blocks path-traversal and encoded attempts targeting admin routes for unauthorized users", () => {
    expect(
      buildBreadcrumbs({ pathname: "/merchant/../admin", isAdminAuthorized: false }),
    ).toEqual([]);
    expect(
      buildBreadcrumbs({
        pathname: "/reports/../../admin/tenants",
        isAdminAuthorized: false,
      }),
    ).toEqual([]);
    expect(
      buildBreadcrumbs({ pathname: "/admin%2Ftenants", isAdminAuthorized: false }),
    ).toEqual([]);
    expect(
      buildBreadcrumbs({ pathname: "/ADMIN/TENANTS", isAdminAuthorized: false }),
    ).toEqual([]);
  });

  it("builds full admin breadcrumb hierarchy when isAdminAuthorized is true", () => {
    expect(buildBreadcrumbs({ pathname: "/admin", isAdminAuthorized: true })).toEqual([
      { label: "Home", href: "/", isCurrent: false },
      { label: "Admin Dashboard", href: "/admin", isCurrent: true, adminOnly: true },
    ]);

    expect(
      buildBreadcrumbs({
        pathname: "/admin/tenants",
        isAdminAuthorized: true,
      }),
    ).toEqual([
      { label: "Home", href: "/", isCurrent: false },
      { label: "Admin Dashboard", href: "/admin", isCurrent: false, adminOnly: true },
      { label: "Tenants", href: "/admin/tenants", isCurrent: true, adminOnly: true },
    ]);

    expect(
      buildBreadcrumbs({
        pathname: "/admin",
        isAdminAuthorized: true,
        sectionLabel: "Protocol Fee",
      }),
    ).toEqual([
      { label: "Home", href: "/", isCurrent: false },
      { label: "Admin Dashboard", href: "/admin", isCurrent: false, adminOnly: true },
      { label: "Protocol Fee", href: "/admin", isCurrent: true, adminOnly: true },
    ]);
  });

  it("filterAuthorizedBreadcrumbs strips adminOnly and /admin href items for non-admins", () => {
    const raw: BreadcrumbItem[] = [
      { label: "Home", href: "/", isCurrent: false },
      { label: "Admin Dashboard", href: "/admin", isCurrent: false, adminOnly: true },
      { label: "Secret", href: "/admin/settings", isCurrent: true },
    ];

    expect(filterAuthorizedBreadcrumbs(raw, false)).toEqual([
      { label: "Home", href: "/", isCurrent: true },
    ]);
    expect(filterAuthorizedBreadcrumbs(raw, true)).toHaveLength(3);
  });
});

describe("buildBreadcrumbs – unrelated or empty routes", () => {
  it("returns empty array for top-level subscriber or invalid routes", () => {
    expect(buildBreadcrumbs({ pathname: "/" })).toEqual([]);
    expect(buildBreadcrumbs({ pathname: "/dashboard" })).toEqual([]);
    expect(buildBreadcrumbs({ pathname: "/history" })).toEqual([]);
    expect(buildBreadcrumbs({ pathname: null })).toEqual([]);
    expect(buildBreadcrumbs({ pathname: undefined })).toEqual([]);
    expect(buildBreadcrumbs({ pathname: "" })).toEqual([]);
  });
});
