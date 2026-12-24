# Balance Privacy Mode

Balance Privacy Mode lets subscribers, merchants, and operators hide displayed monetary balances and amounts when presenting, screen-sharing, or recording without disconnecting their wallet or losing application context.

---

## How to Use

1. Locate the **Balances / Hidden** toggle button in the top-right utility bar next to the theme and language controls.
2. Click the button (or press **Enter** / **Space** while focused) to enable **Balance Privacy Mode**.
3. All balance-bearing displays immediately switch to a consistent masked placeholder (`••••••`).
4. Click the same control again at any time to restore the visible values.

### Accessibility

- The toggle uses a native `<button>` with `aria-pressed` (`true` when balances are hidden, `false` when visible) and an explicit `aria-label` describing the next action.
- Toggling emits a polite screen-reader announcement (`aria-live="polite"`) confirming whether balances are hidden or visible.
- Masked values announce `"Balance hidden"` to assistive technologies so sensitive amounts are not read aloud during screen-sharing sessions.

---

## Covered UI Surfaces

When Balance Privacy Mode is enabled, monetary displays are consistently masked across:

- **Subscription Form (`TokenInfoPanel`)** — subscriber token balance, approved allowance, and balance/allowance warning figures.
- **Subscriber Dashboard (`SubscriptionCard`)** — recurring subscription amounts.
- **Merchant Portal (`MerchantSubscriptionsTable` & batch summary)** — subscriber payment amounts and batch collection totals.
- **Payment History (`PaymentHistoryTable`)** — executed payment amounts.
- **Merchant Reports (`/reports`)** — payment report amount column.
- **Merchant Analytics (`AnalyticsDashboard`)** — Monthly Recurring Revenue (MRR) axis ticks, tooltips, and screen-reader table figures.
- **Admin Dashboard (`/admin`)** — protocol USD volume and fees collected cards.

Unavailable placeholders (such as `—`) are preserved as-is so missing values are never mistaken for hidden balances.

---

## Calculation & Transaction Safety Invariant

Balance Privacy Mode is **strictly presentational**:

- On-chain state remains the single source of truth.
- Numeric and `bigint` values used for pre-flight balance/allowance checks, batch totals, chart geometry, CSV report exports, and Soroban transaction construction are **never altered or masked**.
- Wallet signing prompts (Freighter) always display the exact transaction payload submitted to the network.

---

## Persistence & Privacy

- Preference state is stored locally in `localStorage` under `sorobanpay_balance_privacy_mode` as `"true"` or `"false"` and synchronized across browser tabs via the `storage` event.
- No wallet addresses, balances, secrets, or personally identifying data are stored or logged.
- If `localStorage` is unavailable (for example, in restricted private-browsing environments), the toggle continues to operate safely in memory.
