"use client";

/**
 * MaskedAmount.tsx
 *
 * Presentational component for rendering balance-bearing monetary values that
 * respond consistently to BalancePrivacyContext without modifying any underlying
 * numeric amounts used for calculations or on-chain transactions.
 */

import { useBalancePrivacy } from "@/context/BalancePrivacyContext";

export interface MaskedAmountProps {
  /** Already-formatted monetary string (e.g. "100.0000000" or "$1,250.00"). */
  value: string;
  /** Optional unit suffix shown alongside the value (e.g. "XLM", "tokens"). */
  unit?: string;
  /** Optional CSS classes applied to the outer span. */
  className?: string;
  /** Accessible label used when balances are visible. */
  ariaLabel?: string;
  /** Accessible label used when balances are hidden. Defaults to "Balance hidden". */
  hiddenAriaLabel?: string;
  /** Optional data-testid for automated testing. */
  testId?: string;
}

const PLACEHOLDER_VALUES = new Set(["", "—", "-"]);

export function MaskedAmount({
  value,
  unit,
  className,
  ariaLabel,
  hiddenAriaLabel = "Balance hidden",
  testId,
}: MaskedAmountProps) {
  const { isBalanceHidden, maskValue } = useBalancePrivacy();
  const isPlaceholder = PLACEHOLDER_VALUES.has(value.trim());
  const isMasked = isBalanceHidden && !isPlaceholder;
  const displayText = maskValue(value, unit);

  return (
    <span
      className={className}
      aria-label={isMasked ? hiddenAriaLabel : ariaLabel}
      data-balance-masked={isMasked ? "true" : "false"}
      data-testid={testId}
    >
      {displayText}
    </span>
  );
}

export default MaskedAmount;
