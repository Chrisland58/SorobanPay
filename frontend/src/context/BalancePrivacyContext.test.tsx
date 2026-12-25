/**
 * BalancePrivacyContext.test.tsx
 *
 * Automated coverage for Issue #1786: optional balance privacy mode.
 *
 * Covers:
 * - Successful toggle and explicit setter behavior
 * - Consistent masking across multiple balance-bearing displays
 * - Persistence to localStorage and cross-tab storage event sync
 * - Calculation & transaction payload invariance while masked
 * - Boundary & failure cases (storage errors, corrupted values, placeholders, outside-provider fallback)
 */

import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import {
  BALANCE_PRIVACY_STORAGE_KEY,
  BalancePrivacyProvider,
  MASKED_BALANCE_VALUE,
  maskBalanceValue,
  useBalancePrivacy,
} from "@/context/BalancePrivacyContext";
import { MaskedAmount } from "@/components/MaskedAmount";

function PrivacyConsumer({
  rawBalance = 100_000_000n,
  onCompute,
}: {
  rawBalance?: bigint;
  onCompute?: (amount: bigint) => void;
}) {
  const { isBalanceHidden, setBalanceHidden, toggleBalancePrivacy, maskValue } =
    useBalancePrivacy();

  return (
    <div>
      <span data-testid="hidden-state">{String(isBalanceHidden)}</span>
      <span data-testid="masked-helper">{maskValue("250.50", "USDC")}</span>
      <MaskedAmount value="100.0000000" unit="XLM" testId="amount-xlm" />
      <MaskedAmount value="—" testId="amount-placeholder" />
      <button type="button" onClick={toggleBalancePrivacy} data-testid="toggle-btn">
        Toggle
      </button>
      <button type="button" onClick={() => setBalanceHidden(true)} data-testid="hide-btn">
        Hide
      </button>
      <button type="button" onClick={() => setBalanceHidden(false)} data-testid="show-btn">
        Show
      </button>
      <button
        type="button"
        onClick={() => onCompute?.(rawBalance)}
        data-testid="compute-btn"
      >
        Compute
      </button>
    </div>
  );
}

describe("maskBalanceValue helper", () => {
  it("returns original formatted value with optional unit when visible", () => {
    expect(maskBalanceValue("100.0000000", false)).toBe("100.0000000");
    expect(maskBalanceValue("100.0000000", false, "XLM")).toBe("100.0000000 XLM");
  });

  it("masks formatted value consistently when hidden", () => {
    expect(maskBalanceValue("100.0000000", true)).toBe(MASKED_BALANCE_VALUE);
    expect(maskBalanceValue("100.0000000", true, "XLM")).toBe(`${MASKED_BALANCE_VALUE} XLM`);
  });

  it("preserves empty and unavailable placeholder strings even when hidden", () => {
    expect(maskBalanceValue("", true)).toBe("");
    expect(maskBalanceValue("   ", true, "XLM")).toBe("   ");
    expect(maskBalanceValue("—", true)).toBe("—");
    expect(maskBalanceValue("-", true, "USDC")).toBe("-");
  });
});

describe("BalancePrivacyContext", () => {
  beforeEach(() => {
    window.localStorage.clear();
    jest.restoreAllMocks();
  });

  it("defaults to visible balances and toggles to masked and back", () => {
    render(
      <BalancePrivacyProvider>
        <PrivacyConsumer />
      </BalancePrivacyProvider>,
    );

    expect(screen.getByTestId("hidden-state")).toHaveTextContent("false");
    expect(screen.getByTestId("amount-xlm")).toHaveTextContent("100.0000000 XLM");
    expect(screen.getByTestId("amount-xlm")).toHaveAttribute("data-balance-masked", "false");
    expect(screen.getByTestId("masked-helper")).toHaveTextContent("250.50 USDC");

    fireEvent.click(screen.getByTestId("toggle-btn"));

    expect(screen.getByTestId("hidden-state")).toHaveTextContent("true");
    expect(screen.getByTestId("amount-xlm")).toHaveTextContent(`${MASKED_BALANCE_VALUE} XLM`);
    expect(screen.getByTestId("amount-xlm")).toHaveAttribute("data-balance-masked", "true");
    expect(screen.getByTestId("amount-xlm")).toHaveAttribute("aria-label", "Balance hidden");
    expect(screen.getByTestId("masked-helper")).toHaveTextContent(`${MASKED_BALANCE_VALUE} USDC`);
    expect(screen.getByTestId("amount-placeholder")).toHaveTextContent("—");
    expect(screen.getByTestId("amount-placeholder")).toHaveAttribute("data-balance-masked", "false");
    expect(window.localStorage.getItem(BALANCE_PRIVACY_STORAGE_KEY)).toBe("true");

    fireEvent.click(screen.getByTestId("show-btn"));

    expect(screen.getByTestId("hidden-state")).toHaveTextContent("false");
    expect(screen.getByTestId("amount-xlm")).toHaveTextContent("100.0000000 XLM");
    expect(window.localStorage.getItem(BALANCE_PRIVACY_STORAGE_KEY)).toBe("false");
  });

  it("restores persisted hidden state from localStorage on mount", () => {
    window.localStorage.setItem(BALANCE_PRIVACY_STORAGE_KEY, "true");

    render(
      <BalancePrivacyProvider>
        <PrivacyConsumer />
      </BalancePrivacyProvider>,
    );

    expect(screen.getByTestId("hidden-state")).toHaveTextContent("true");
    expect(screen.getByTestId("amount-xlm")).toHaveTextContent(`${MASKED_BALANCE_VALUE} XLM`);
  });

  it("falls back to visible when localStorage contains an invalid value", () => {
    window.localStorage.setItem(BALANCE_PRIVACY_STORAGE_KEY, "unexpected-value");

    render(
      <BalancePrivacyProvider>
        <PrivacyConsumer />
      </BalancePrivacyProvider>,
    );

    expect(screen.getByTestId("hidden-state")).toHaveTextContent("false");
  });

  it("supports initialHidden override without overwriting from storage", () => {
    window.localStorage.setItem(BALANCE_PRIVACY_STORAGE_KEY, "false");

    render(
      <BalancePrivacyProvider initialHidden={true}>
        <PrivacyConsumer />
      </BalancePrivacyProvider>,
    );

    expect(screen.getByTestId("hidden-state")).toHaveTextContent("true");
  });

  it("syncs state across browser tabs via storage events", () => {
    render(
      <BalancePrivacyProvider>
        <PrivacyConsumer />
      </BalancePrivacyProvider>,
    );

    expect(screen.getByTestId("hidden-state")).toHaveTextContent("false");

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: BALANCE_PRIVACY_STORAGE_KEY,
          newValue: "true",
        }),
      );
    });
    expect(screen.getByTestId("hidden-state")).toHaveTextContent("true");

    // Unrelated storage keys should not change state
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "other_key",
          newValue: "false",
        }),
      );
    });
    expect(screen.getByTestId("hidden-state")).toHaveTextContent("true");
  });

  it("degrades gracefully when localStorage throws during read or write", () => {
    jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });
    jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });

    render(
      <BalancePrivacyProvider>
        <PrivacyConsumer />
      </BalancePrivacyProvider>,
    );

    expect(screen.getByTestId("hidden-state")).toHaveTextContent("false");

    expect(() => {
      fireEvent.click(screen.getByTestId("hide-btn"));
    }).not.toThrow();

    expect(screen.getByTestId("hidden-state")).toHaveTextContent("true");
  });

  it("does not alter underlying numeric amounts used for calculations or transactions", () => {
    const rawAmount = 425_000_000n;
    const onCompute = jest.fn();

    render(
      <BalancePrivacyProvider initialHidden={true}>
        <PrivacyConsumer rawBalance={rawAmount} onCompute={onCompute} />
      </BalancePrivacyProvider>,
    );

    expect(screen.getByTestId("amount-xlm")).toHaveTextContent(`${MASKED_BALANCE_VALUE} XLM`);

    fireEvent.click(screen.getByTestId("compute-btn"));
    expect(onCompute).toHaveBeenCalledWith(425_000_000n);
  });

  it("returns safe default unmasked behavior when consumed outside a provider", () => {
    render(<PrivacyConsumer />);

    expect(screen.getByTestId("hidden-state")).toHaveTextContent("false");
    expect(screen.getByTestId("amount-xlm")).toHaveTextContent("100.0000000 XLM");

    // Calling default no-op handlers does not throw
    expect(() => {
      fireEvent.click(screen.getByTestId("toggle-btn"));
      fireEvent.click(screen.getByTestId("hide-btn"));
    }).not.toThrow();
    expect(screen.getByTestId("hidden-state")).toHaveTextContent("false");
  });
});
