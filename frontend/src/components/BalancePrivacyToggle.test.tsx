/**
 * BalancePrivacyToggle.test.tsx
 *
 * Automated tests verifying the single accessible balance privacy control masks
 * all balance-bearing UI consistently while keeping transaction/calculation data intact.
 */

import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  BalancePrivacyProvider,
  MASKED_BALANCE_VALUE,
} from "@/context/BalancePrivacyContext";
import { BalancePrivacyToggle } from "@/components/BalancePrivacyToggle";
import SubscriptionCard from "@/components/SubscriptionCard";
import PaymentHistoryTable from "@/components/PaymentHistoryTable";
import type { PaymentEvent } from "@/hooks/usePaymentHistory";

jest.mock("@/constants/network", () => ({
  CONTRACT_ID: "C" + "A".repeat(55),
  RPC_URL: "https://soroban-testnet.stellar.org",
  NETWORK_PASSPHRASE: "Test SDF Network ; September 2015",
  NETWORK_NAME: "Testnet",
}));

jest.mock("@/lib/cancel_builder", () => ({
  buildAndSubmitCancel: jest.fn().mockResolvedValue({ txHash: "abc123" }),
}));

const MOCK_EVENTS: PaymentEvent[] = [
  {
    id: "evt-1",
    ledger: 100,
    timestamp: "2026-06-01T12:00:00Z",
    subscriber: "G" + "A".repeat(55),
    merchant: "G" + "B".repeat(55),
    token: "C" + "C".repeat(55),
    amount: "75.50",
    amountStroops: "755000000",
    txHash: "a".repeat(64),
    eventType: "executed",
  },
  {
    id: "evt-2",
    ledger: 101,
    timestamp: "2026-06-02T12:00:00Z",
    subscriber: "G" + "A".repeat(55),
    merchant: "G" + "B".repeat(55),
    token: "C" + "C".repeat(55),
    amount: "—",
    amountStroops: "0",
    txHash: "b".repeat(64),
    eventType: "cancelled",
  },
];

describe("BalancePrivacyToggle", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders an accessible control with aria-pressed and dynamic aria-label", () => {
    render(
      <BalancePrivacyProvider>
        <BalancePrivacyToggle />
      </BalancePrivacyProvider>,
    );

    const toggle = screen.getByRole("button", { name: /hide monetary balances/i });
    expect(toggle).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(toggle);

    const activeToggle = screen.getByRole("button", { name: /show monetary balances/i });
    expect(activeToggle).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("status")).toHaveTextContent(/balance privacy mode enabled/i);

    fireEvent.click(activeToggle);

    expect(
      screen.getByRole("button", { name: /hide monetary balances/i }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("status")).toHaveTextContent(/balance privacy mode disabled/i);
  });

  it("masks balance-bearing UI across subscription cards and payment history consistently", () => {
    render(
      <BalancePrivacyProvider>
        <BalancePrivacyToggle />
        <SubscriptionCard
          subscriber={"G" + "A".repeat(55)}
          merchant={"G" + "B".repeat(55)}
          token={"C" + "C".repeat(55)}
          amount={250_000_000n}
          interval={2_592_000}
          nextPayment={Math.floor(Date.now() / 1000) + 86_400}
          subscriptionKey="sub-1"
          isCancelling={false}
          cancelledAt={null}
          onCancelled={jest.fn()}
          onCancelStateChange={jest.fn()}
        />
        <PaymentHistoryTable
          events={MOCK_EVENTS}
          isLoading={false}
          error={null}
          hasMore={false}
          onLoadMore={jest.fn()}
          onRefresh={jest.fn()}
          isConnected={true}
          networkName="Testnet"
        />
      </BalancePrivacyProvider>,
    );

    // Visible by default
    expect(screen.getByText("25.0000000")).toBeInTheDocument();
    expect(screen.getByText("75.50")).toBeInTheDocument();

    // Enable privacy mode via the single control
    fireEvent.click(screen.getByTestId("balance-privacy-toggle"));

    expect(screen.queryByText("25.0000000")).not.toBeInTheDocument();
    expect(screen.queryByText("75.50")).not.toBeInTheDocument();
    expect(screen.getAllByText(MASKED_BALANCE_VALUE)).toHaveLength(2);
    // Unavailable placeholder remains visible as "—"
    expect(screen.getByText("—")).toBeInTheDocument();

    // Disable privacy mode — exact original amounts return
    fireEvent.click(screen.getByTestId("balance-privacy-toggle"));
    expect(screen.getByText("25.0000000")).toBeInTheDocument();
    expect(screen.getByText("75.50")).toBeInTheDocument();
  });
});
