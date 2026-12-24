# Merchant & Admin Navigation Breadcrumbs

SorobanPay provides semantic route breadcrumbs for nested Merchant and Admin screens so users and operators always have clear orientation and a predictable path back to parent views.

---

## Route Hierarchy

| Route | Authorization | Breadcrumb Trail |
|---|---|---|
| `/merchant` | Public / Merchant | `Home` / `Merchant Portal` |
| `/reports` | Public / Merchant | `Home` / `Merchant Portal` / `Reports` |
| `/merchant/<subview>` | Public / Merchant | `Home` / `Merchant Portal` / `<Subview>` |
| `/admin` | Verified Admin | `Home` / `Admin Dashboard` |
| `/admin/<subview>` | Verified Admin | `Home` / `Admin Dashboard` / `<Subview>` |
| `/admin` (with active section) | Verified Admin | `Home` / `Admin Dashboard` / `<Section>` |

Non-nested subscriber views (`/`, `/dashboard`, `/history`, `/subscribe`) do not render merchant/admin breadcrumbs.

---

## Accessibility Semantics

The [`Breadcrumbs`](../frontend/src/components/Breadcrumbs.tsx) component follows the WAI-ARIA Breadcrumb pattern:

- Wrapped in `<nav aria-label="Breadcrumb">`.
- Uses an ordered list (`<ol>` / `<li>`) representing the route hierarchy.
- Parent segments render as navigable `<Link>` anchors.
- The active route segment renders as non-interactive text with `aria-current="page"`.
- Visual `/` separators are marked `aria-hidden="true"`.

---

## Authorization & Fail-Closed Guarantee

Admin-only destinations are strictly **fail-closed**:

- [`buildBreadcrumbs`](../frontend/src/lib/breadcrumbs.ts) defaults `isAdminAuthorized` to `false`.
- Unauthorized users viewing `/admin` (for example on the admin token gate before backend verification succeeds) or any nested `/admin/*` route receive an empty breadcrumb list — zero admin destinations or internal labels are rendered.
- Pathnames are normalized before matching (stripping query/hash parameters, decoding percent-encoding safely, and resolving `.` / `..` traversal segments such as `/merchant/../admin`) so path-traversal attempts cannot bypass authorization filtering.
- On [`/admin`](../frontend/src/app/admin/page.tsx), `isAdminAuthorized` becomes `true` only after an authenticated backend admin endpoint returns an OK response and resets immediately if a `401` response is received.
