/**
 * Breadcrumbs.test.tsx
 *
 * Component tests verifying semantic breadcrumb markup, route orientation,
 * and fail-closed admin destination protection (Issue #1788).
 */

import React from "react";
import { render, screen, within } from "@testing-library/react";
import { Breadcrumbs } from "@/components/Breadcrumbs";

let mockPathname: string | null = "/reports";

jest.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

jest.mock("next/link", () => {
  const Link = ({
    children,
    href,
    ...props
  }: {
    children: React.ReactNode;
    href: string;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  );
  Link.displayName = "Link";
  return Link;
});

describe("Breadcrumbs component (#1788)", () => {
  beforeEach(() => {
    mockPathname = "/reports";
  });

  it("renders semantic <nav> and <ol> markup reflecting the current nested merchant route", () => {
    render(<Breadcrumbs />);

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    const list = within(nav).getByRole("list");
    const listItems = within(list).getAllByRole("listitem");

    expect(listItems).toHaveLength(3);

    const homeLink = within(nav).getByRole("link", { name: "Home" });
    expect(homeLink).toHaveAttribute("href", "/");

    const merchantLink = within(nav).getByRole("link", { name: "Merchant Portal" });
    expect(merchantLink).toHaveAttribute("href", "/merchant");

    // Active current route is non-interactive text with aria-current="page"
    const current = within(nav).getByText("Reports");
    expect(current).toHaveAttribute("aria-current", "page");
    expect(within(nav).queryByRole("link", { name: "Reports" })).not.toBeInTheDocument();
  });

  it("renders authorized admin breadcrumbs including active subsection", () => {
    mockPathname = "/admin";
    render(<Breadcrumbs isAdminAuthorized={true} sectionLabel="Tenants" />);

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(within(nav).getByRole("link", { name: "Admin Dashboard" })).toHaveAttribute(
      "href",
      "/admin",
    );
    expect(within(nav).getByText("Tenants")).toHaveAttribute("aria-current", "page");
  });

  it("renders nothing and exposes zero admin destinations for unauthorized users on /admin routes", () => {
    mockPathname = "/admin/tenants";
    const { container } = render(<Breadcrumbs isAdminAuthorized={false} />);

    expect(container.firstChild).toBeNull();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.queryByText(/admin/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/tenants/i)).not.toBeInTheDocument();
  });

  it("defaults isAdminAuthorized to false when prop is omitted", () => {
    mockPathname = "/admin";
    const { container } = render(<Breadcrumbs />);

    expect(container.firstChild).toBeNull();
  });

  it("renders nothing for non-nested routes or null pathname", () => {
    mockPathname = "/dashboard";
    const { container, rerender } = render(<Breadcrumbs />);
    expect(container.firstChild).toBeNull();

    mockPathname = null;
    rerender(<Breadcrumbs />);
    expect(container.firstChild).toBeNull();
  });

  it("honors explicit pathname prop override over usePathname()", () => {
    mockPathname = "/";
    render(<Breadcrumbs pathname="/merchant/analytics" />);

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getByRole("link", { name: "Merchant Portal" })).toHaveAttribute(
      "href",
      "/merchant",
    );
    expect(within(nav).getByText("Analytics")).toHaveAttribute("aria-current", "page");
  });
});
