/**
 * known-tokens.test.ts
 *
 * Unit tests for token issuer, contract, and network metadata resolution (Issue #1787).
 */

import {
  MAINNET_TOKENS,
  TESTNET_TOKENS,
  UNKNOWN_METADATA_LABEL,
  findTokenByContract,
  formatIssuerDisplay,
  getKnownTokens,
  isNativeIssuer,
  isValidIssuerAddress,
  resolveTokenMetadata,
  type KnownToken,
} from "@/constants/known-tokens";

describe("known-tokens registry metadata", () => {
  it("exposes network, contract, and valid issuer metadata for all testnet tokens", () => {
    expect(TESTNET_TOKENS.length).toBeGreaterThan(0);
    for (const token of TESTNET_TOKENS) {
      const meta = resolveTokenMetadata(token);
      expect(meta.contractKnown).toBe(true);
      expect(meta.contract).toMatch(/^C[A-Z2-7]{55}$/);
      expect(meta.networkKnown).toBe(true);
      expect(meta.network).toBe("Testnet");
      expect(meta.issuerKnown).toBe(true);
      expect(meta.issuer).not.toBe(UNKNOWN_METADATA_LABEL);
    }
  });

  it("exposes network, contract, and valid issuer metadata for all mainnet tokens", () => {
    expect(MAINNET_TOKENS.length).toBeGreaterThan(0);
    for (const token of MAINNET_TOKENS) {
      const meta = resolveTokenMetadata(token);
      expect(meta.contractKnown).toBe(true);
      expect(meta.contract).toMatch(/^C[A-Z2-7]{55}$/);
      expect(meta.networkKnown).toBe(true);
      expect(meta.network).toBe("Mainnet");
      expect(meta.issuerKnown).toBe(true);
      expect(meta.issuer).not.toBe(UNKNOWN_METADATA_LABEL);
    }
  });

  it("selects network-specific token lists and finds contracts case-insensitively", () => {
    expect(getKnownTokens("Mainnet")).toBe(MAINNET_TOKENS);
    expect(getKnownTokens("Testnet")).toBe(TESTNET_TOKENS);

    const testnetUsdc = TESTNET_TOKENS[0];
    expect(findTokenByContract(testnetUsdc.contract.toLowerCase(), "Testnet")).toEqual(
      testnetUsdc,
    );
    // Testnet contract must never match Mainnet registry
    expect(findTokenByContract(testnetUsdc.contract, "Mainnet")).toBeUndefined();
  });
});

describe("issuer validation and formatting", () => {
  it("identifies valid G-addresses and native issuers", () => {
    expect(isValidIssuerAddress("G" + "A".repeat(55))).toBe(true);
    expect(isValidIssuerAddress("C" + "A".repeat(55))).toBe(false);
    expect(isValidIssuerAddress("not-an-address")).toBe(false);
    expect(isValidIssuerAddress("")).toBe(false);
    expect(isValidIssuerAddress(null)).toBe(false);

    expect(isNativeIssuer("native")).toBe(true);
    expect(isNativeIssuer(" NATIVE ")).toBe(true);
    expect(isNativeIssuer("G" + "A".repeat(55))).toBe(false);
    expect(isNativeIssuer(undefined)).toBe(false);
  });

  it("formats known issuer with optional issuerName and native assets accurately", () => {
    const validIssuer = "G" + "A".repeat(55);
    const named = formatIssuerDisplay(validIssuer, "Circle");
    expect(named.known).toBe(true);
    expect(named.raw).toBe(validIssuer);
    expect(named.label).toContain("Circle");
    expect(named.label).toContain("GAAAAAAA");

    const unnamed = formatIssuerDisplay(validIssuer);
    expect(unnamed.known).toBe(true);
    expect(unnamed.label).toBe(validIssuer);

    const nativeNamed = formatIssuerDisplay("native", "Stellar Native Asset (SAC)");
    expect(nativeNamed.known).toBe(true);
    expect(nativeNamed.raw).toBe("native");
    expect(nativeNamed.label).toBe("Stellar Native Asset (SAC) (native)");

    const nativePlain = formatIssuerDisplay("native");
    expect(nativePlain.known).toBe(true);
    expect(nativePlain.label).toBe("Native Stellar asset");
  });

  it("marks empty, malformed, or missing issuers as Unknown without guessing", () => {
    for (const invalid of ["", "   ", null, undefined, "unknown", "Circle", "C" + "A".repeat(55)]) {
      const formatted = formatIssuerDisplay(invalid, "ShouldNotBeGuessed");
      expect(formatted.known).toBe(false);
      expect(formatted.raw).toBe(UNKNOWN_METADATA_LABEL);
      expect(formatted.label).toBe(UNKNOWN_METADATA_LABEL);
    }
  });
});

describe("resolveTokenMetadata", () => {
  it("resolves known contract strings with matching network context", () => {
    const mainnetUsdc = MAINNET_TOKENS[0];
    const meta = resolveTokenMetadata(mainnetUsdc.contract, "Mainnet");

    expect(meta.isKnownToken).toBe(true);
    expect(meta.symbol).toBe("USDC");
    expect(meta.name).toBe("USD Coin");
    expect(meta.network).toBe("Mainnet");
    expect(meta.networkKnown).toBe(true);
    expect(meta.issuer).toBe(mainnetUsdc.issuer);
    expect(meta.issuerKnown).toBe(true);
    expect(meta.contract).toBe(mainnetUsdc.contract);
  });

  it("does not guess issuer or symbol for custom/unlisted contract addresses", () => {
    const customContract = "C" + "Z".repeat(55);
    const meta = resolveTokenMetadata(customContract, "Testnet");

    expect(meta.isKnownToken).toBe(false);
    expect(meta.symbol).toBeNull();
    expect(meta.name).toBeNull();
    expect(meta.contract).toBe(customContract);
    expect(meta.contractKnown).toBe(true);
    expect(meta.network).toBe("Testnet");
    expect(meta.networkKnown).toBe(true);
    expect(meta.issuer).toBe(UNKNOWN_METADATA_LABEL);
    expect(meta.issuerLabel).toBe(UNKNOWN_METADATA_LABEL);
    expect(meta.issuerKnown).toBe(false);
  });

  it("never guesses network when network metadata is missing on both token and caller", () => {
    const partialToken: KnownToken = {
      symbol: "FOO",
      name: "Foo Token",
      contract: "C" + "D".repeat(55),
      issuer: "",
      decimals: 7,
    };

    const meta = resolveTokenMetadata(partialToken);
    expect(meta.network).toBe(UNKNOWN_METADATA_LABEL);
    expect(meta.networkKnown).toBe(false);
    expect(meta.issuer).toBe(UNKNOWN_METADATA_LABEL);
    expect(meta.issuerLabel).toBe(UNKNOWN_METADATA_LABEL);
    expect(meta.issuerKnown).toBe(false);
  });

  it("handles cross-network contract lookup without guessing or misattributing", () => {
    // Testnet USDC contract checked against Mainnet should NOT be identified as known Mainnet USDC
    const testnetUsdc = TESTNET_TOKENS[0];
    const meta = resolveTokenMetadata(testnetUsdc.contract, "Mainnet");

    expect(meta.isKnownToken).toBe(false);
    expect(meta.symbol).toBeNull();
    expect(meta.issuerKnown).toBe(false);
    expect(meta.issuer).toBe(UNKNOWN_METADATA_LABEL);
    expect(meta.network).toBe("Mainnet");
  });

  it("handles empty contract string and omitted network safely", () => {
    const meta = resolveTokenMetadata("   ");

    expect(meta.isKnownToken).toBe(false);
    expect(meta.contract).toBe(UNKNOWN_METADATA_LABEL);
    expect(meta.contractKnown).toBe(false);
    expect(meta.network).toBe(UNKNOWN_METADATA_LABEL);
    expect(meta.networkKnown).toBe(false);
    expect(meta.issuer).toBe(UNKNOWN_METADATA_LABEL);
    expect(meta.issuerKnown).toBe(false);
  });
});
