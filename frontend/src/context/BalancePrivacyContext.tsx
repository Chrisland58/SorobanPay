"use client";

/**
 * BalancePrivacyContext.tsx
 *
 * Optional balance privacy mode (Issue #1786).
 *
 * Allows users to mask monetary balances and amounts across the UI when sharing
 * or presenting a screen, without disconnecting their wallet or altering any
 * underlying numeric values used for calculations or on-chain transactions.
 *
 * Privacy & safety invariants:
 * - Persists only a single boolean flag ("true" / "false") in localStorage.
 * - Never stores wallet keys, balances, or personal identifiers.
 * - Storage failures (private browsing, quota errors, SSR) degrade gracefully
 *   to in-memory state without throwing.
 * - Defaults safely to unmasked (`isBalanceHidden: false`) if consumed outside
 *   a provider, preserving compatibility with isolated component tests.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export const BALANCE_PRIVACY_STORAGE_KEY = "sorobanpay_balance_privacy_mode";
export const MASKED_BALANCE_VALUE = "••••••";

export interface BalancePrivacyContextValue {
  /** True when balance privacy mode is active and monetary values should be masked. */
  isBalanceHidden: boolean;
  /** Explicitly enable or disable balance privacy mode. */
  setBalanceHidden: (hidden: boolean) => void;
  /** Toggle balance privacy mode on or off. */
  toggleBalancePrivacy: () => void;
  /**
   * Format a balance or monetary string according to the current privacy mode.
   * Never mutates the underlying numeric value used for calculations or transactions.
   */
  maskValue: (formattedValue: string, unit?: string) => string;
}

const PLACEHOLDER_VALUES = new Set(["", "—", "-"]);

/**
 * Pure helper that masks a formatted monetary string when privacy mode is enabled.
 * Unavailable placeholders (empty string, "—", "-") are left as-is so missing data
 * is never confused with a hidden balance.
 */
export function maskBalanceValue(
  formattedValue: string,
  isHidden: boolean,
  unit?: string,
): string {
  const trimmed = formattedValue.trim();
  if (PLACEHOLDER_VALUES.has(trimmed)) {
    return formattedValue;
  }

  if (!isHidden) {
    return unit ? `${formattedValue} ${unit}` : formattedValue;
  }

  return unit ? `${MASKED_BALANCE_VALUE} ${unit}` : MASKED_BALANCE_VALUE;
}

function readStoredPreference(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(BALANCE_PRIVACY_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function writeStoredPreference(hidden: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BALANCE_PRIVACY_STORAGE_KEY, hidden ? "true" : "false");
  } catch {
    // Storage unavailable (private browsing / quota exceeded); keep in-memory state.
  }
}

const DEFAULT_CONTEXT_VALUE: BalancePrivacyContextValue = {
  isBalanceHidden: false,
  setBalanceHidden: () => {},
  toggleBalancePrivacy: () => {},
  maskValue: (formattedValue: string, unit?: string) =>
    maskBalanceValue(formattedValue, false, unit),
};

const BalancePrivacyContext = createContext<BalancePrivacyContextValue>(DEFAULT_CONTEXT_VALUE);

export interface BalancePrivacyProviderProps {
  children: ReactNode;
  /** Optional initial state (primarily for tests and Storybook). */
  initialHidden?: boolean;
}

export function BalancePrivacyProvider({
  children,
  initialHidden,
}: BalancePrivacyProviderProps) {
  const [isBalanceHidden, setIsBalanceHidden] = useState<boolean>(initialHidden ?? false);

  useEffect(() => {
    if (initialHidden !== undefined) return;
    setIsBalanceHidden(readStoredPreference());
  }, [initialHidden]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    function handleStorage(event: StorageEvent) {
      if (event.key === BALANCE_PRIVACY_STORAGE_KEY) {
        setIsBalanceHidden(event.newValue === "true");
      }
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const setBalanceHidden = useCallback((hidden: boolean) => {
    setIsBalanceHidden(hidden);
    writeStoredPreference(hidden);
  }, []);

  const toggleBalancePrivacy = useCallback(() => {
    setIsBalanceHidden((current) => {
      const next = !current;
      writeStoredPreference(next);
      return next;
    });
  }, []);

  const maskValue = useCallback(
    (formattedValue: string, unit?: string) =>
      maskBalanceValue(formattedValue, isBalanceHidden, unit),
    [isBalanceHidden],
  );

  const value = useMemo<BalancePrivacyContextValue>(
    () => ({
      isBalanceHidden,
      setBalanceHidden,
      toggleBalancePrivacy,
      maskValue,
    }),
    [isBalanceHidden, setBalanceHidden, toggleBalancePrivacy, maskValue],
  );

  return (
    <BalancePrivacyContext.Provider value={value}>
      {children}
    </BalancePrivacyContext.Provider>
  );
}

export function useBalancePrivacy(): BalancePrivacyContextValue {
  return useContext(BalancePrivacyContext);
}
