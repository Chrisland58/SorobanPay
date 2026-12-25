import { fireEvent, render, screen, within } from "@testing-library/react";
import { TokenCombobox } from "@/components/TokenCombobox";
import type { KnownToken } from "@/constants/known-tokens";

const TOKENS: KnownToken[] = [
  {
    symbol: "AUSD",
    name: "Anchor Dollar",
    contract: "C" + "A".repeat(55),
    issuer: "G" + "A".repeat(55),
    issuerName: "Anchor",
    network: "Testnet",
    decimals: 7,
    description: "Dollar token",
  },
  {
    symbol: "USDC",
    name: "USD Coin",
    contract: "C" + "B".repeat(55),
    issuer: "G" + "B".repeat(55),
    issuerName: "Circle",
    network: "Testnet",
    decimals: 7,
    description: "Circle token",
  },
];

function renderCombobox(
  value = "",
  onChange = jest.fn(),
  options?: { tokens?: KnownToken[]; networkName?: string },
) {
  render(
    <TokenCombobox
      id="token-contract"
      value={value}
      onChange={onChange}
      tokens={options?.tokens ?? TOKENS}
      networkName={options?.networkName}
    />,
  );
  return {
    input: screen.getByRole("combobox"),
    onChange,
  };
}

describe("TokenCombobox search", () => {
  it("ranks ticker prefixes ahead of weaker substring matches", () => {
    const { input } = renderCombobox();
    fireEvent.change(input, { target: { value: "usd" } });

    const options = screen.getAllByRole("option");
    expect(within(options[0]).getByText("USDC")).toBeInTheDocument();
    expect(within(options[1]).getByText("AUSD")).toBeInTheDocument();
  });

  it("matches descriptions and contract prefixes without case sensitivity", () => {
    const { input } = renderCombobox();

    fireEvent.change(input, { target: { value: "CIRCLE" } });
    expect(screen.getByRole("option", { name: /USDC/ })).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "cbbbb" } });
    expect(screen.getByRole("option", { name: /USDC/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /AUSD/ })).not.toBeInTheDocument();
  });

  it("selects a match by keyboard and recovers from an empty result", () => {
    const onChange = jest.fn();
    const { input } = renderCombobox("", onChange);
    fireEvent.change(input, { target: { value: "not-a-token" } });

    expect(screen.getByRole("status")).toHaveTextContent(/No known tokens match/i);
    expect(screen.getByRole("option", { name: /Custom address/ })).toBeInTheDocument();
    fireEvent.change(input, { target: { value: "usdc" } });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onChange).toHaveBeenLastCalledWith(TOKENS[1].contract);
    expect(input).toHaveValue(TOKENS[1].contract);
    expect(input).toHaveAttribute("aria-expanded", "false");
  });
});

describe("TokenCombobox issuer and network context (#1787)", () => {
  it("exposes full contract address, network, and known issuer metadata on every option", () => {
    const { input } = renderCombobox("", jest.fn(), { networkName: "Testnet" });
    fireEvent.focus(input);

    const usdcOption = screen.getByRole("option", { name: /USDC/ });
    expect(usdcOption).toHaveAttribute("data-token-contract", TOKENS[1].contract);
    expect(usdcOption).toHaveAttribute("data-token-network", "Testnet");
    expect(usdcOption).toHaveAttribute("data-token-issuer", TOKENS[1].issuer);
    expect(within(usdcOption).getByText(TOKENS[1].contract)).toBeInTheDocument();
    expect(within(usdcOption).getByText(/Network: Testnet/i)).toBeInTheDocument();
    expect(within(usdcOption).getByText(/Circle/i)).toBeInTheDocument();
  });

  it("displays selected token contract, network, and issuer verification summary", () => {
    renderCombobox(TOKENS[1].contract, jest.fn(), { networkName: "Testnet" });

    const summary = screen.getByTestId("selected-token-context");
    expect(summary).toHaveTextContent("USDC");
    expect(summary).toHaveTextContent("Network: Testnet");
    expect(summary).toHaveTextContent(TOKENS[1].contract);
    expect(summary).toHaveTextContent("Circle");
  });

  it("explicitly identifies missing issuer and network metadata as Unknown without guessing", () => {
    const incompleteTokens: KnownToken[] = [
      {
        symbol: "MYST",
        name: "Mystery Token",
        contract: "C" + "M".repeat(55),
        issuer: "",
        decimals: 7,
      },
    ];

    const { input } = renderCombobox("", jest.fn(), { tokens: incompleteTokens });
    fireEvent.focus(input);

    const option = screen.getByRole("option", { name: /MYST/ });
    expect(option).toHaveAttribute("data-token-network", "Unknown");
    expect(option).toHaveAttribute("data-token-issuer", "Unknown");
    expect(within(option).getByText("Network: Unknown")).toBeInTheDocument();
    expect(within(option).getByText("Unknown")).toBeInTheDocument();
  });

  it("marks issuer as Unknown for custom unlisted contract addresses and never guesses", () => {
    const customContract = "C" + "Z".repeat(55);
    renderCombobox(customContract, jest.fn(), { networkName: "Mainnet" });

    const customContext = screen.getByTestId("custom-token-context");
    expect(customContext).toHaveTextContent("Unlisted token");
    expect(customContext).toHaveTextContent("Network: Mainnet");
    expect(customContext).toHaveTextContent("Unknown");
    expect(customContext).toHaveTextContent(customContract);
  });

  it("shows Network: Unknown for custom contracts when no network context is supplied", () => {
    const customContract = "C" + "Y".repeat(55);
    renderCombobox(customContract, jest.fn());

    const customContext = screen.getByTestId("custom-token-context");
    expect(customContext).toHaveTextContent("Network: Unknown");
    expect(customContext).toHaveTextContent("Unknown");
  });
});
