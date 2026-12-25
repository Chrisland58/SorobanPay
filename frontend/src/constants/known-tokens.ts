/**
 * known-tokens.ts
 *
 * Known SEP-41 token metadata per network, sourced from:
 *   - Circle developer docs (USDC, EURC): https://developers.circle.com/stablecoins/usdc-contract-addresses
 *   - StellarExpert API (contract addresses & decimals): https://stellar.expert/explorer
 *
 * The `contract` field is the Soroban C-address of the wrapped SEP-41 token
 * contract. The `issuer` is the classic Stellar G-address of the token issuer
 * (or `"native"` for the wrapped native XLM SAC).
 *
 * When NETWORK_NAME === 'Mainnet' consume MAINNET_TOKENS; otherwise TESTNET_TOKENS.
 *
 * IMPORTANT: Do NOT use these values for financial decisions. Always verify
 * contract addresses, network, and issuer metadata before approving allowances
 * or sending funds. Unknown metadata is always reported as "Unknown" and never
 * guessed.
 */

// ─── Token metadata types ─────────────────────────────────────────────────────

export const UNKNOWN_METADATA_LABEL = "Unknown";

export interface KnownToken {
  /** Short ticker symbol, e.g. "USDC". */
  symbol: string;
  /** Human-readable name, e.g. "USD Coin". */
  name: string;
  /** Soroban contract C-address (56 chars, starts with C). */
  contract: string;
  /** Classic Stellar G-address of the asset issuer, or "native" for XLM SAC. */
  issuer: string;
  /** Number of decimal places (always 7 for Stellar assets). */
  decimals: number;
  /** Optional short description shown in the dropdown. */
  description?: string;
  /** Stellar network where this contract is deployed (e.g. "Testnet" | "Mainnet"). */
  network?: string;
  /** Known human-readable issuer entity label (e.g. "Circle"). Never guessed. */
  issuerName?: string;
}

export interface IssuerDisplayMetadata {
  /** Raw issuer value (G-address, "native", or "Unknown"). */
  raw: string;
  /** User-facing issuer label ("Circle (GBBD47IF…ZLLFLA5)", "Native Stellar asset", or "Unknown"). */
  label: string;
  /** True only when issuer metadata is explicitly known and valid. */
  known: boolean;
}

export interface TokenContextMetadata {
  /** Soroban contract address, or "Unknown" if empty. */
  contract: string;
  /** True when a non-empty contract address is present. */
  contractKnown: boolean;
  /** Stellar network name (e.g. "Testnet", "Mainnet"), or "Unknown" when unavailable. */
  network: string;
  /** True when network metadata is explicitly known. */
  networkKnown: boolean;
  /** Raw issuer G-address, "native", or "Unknown". */
  issuer: string;
  /** Human-readable issuer summary, or "Unknown" when issuer is unknown/missing. */
  issuerLabel: string;
  /** True when issuer metadata is explicitly known. */
  issuerKnown: boolean;
  /** True when matched against a known token registry entry. */
  isKnownToken: boolean;
  /** Token symbol if known, otherwise null (never guessed). */
  symbol: string | null;
  /** Token display name if known, otherwise null (never guessed). */
  name: string | null;
}

// ─── Testnet tokens ───────────────────────────────────────────────────────────
// Sources:
//   USDC:  https://developers.circle.com/stablecoins/usdc-contract-addresses (Stellar Testnet)
//          https://stellar.expert/explorer/testnet/asset/USDC-GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5
//   EURC:  https://developers.circle.com/stablecoins/eurc-contract-addresses (Stellar Testnet)
//          https://stellar.expert/explorer/testnet/asset/EURC-GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO
//   XLM:   https://stellar.expert/explorer/testnet/asset/XLM
//   AQUA:  https://stellar.expert/explorer/testnet/asset/AQUA-GAHPYWLK6YRN7CVYZOO4H3VDRZ7PVF5UJGLZCSPAEIKJE2XSWF5LAGER

export const TESTNET_TOKENS: KnownToken[] = [
  {
    symbol: "USDC",
    name: "USD Coin",
    contract: "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA",
    issuer: "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
    issuerName: "Circle",
    network: "Testnet",
    decimals: 7,
    description: "Circle testnet USDC — no real value",
  },
  {
    symbol: "EURC",
    name: "Euro Coin",
    contract: "CCUUDM434BMZMYWYDITHFXHDMIVTGGD6T2I5UKNX5BSLXLW7HVR4MCGZ",
    issuer: "GB3Q6QDZYTHWT7E5PVS3W7FUT5GVAFC5KSZFFLPU25GO7VTC3NM2ZTVO",
    issuerName: "Circle",
    network: "Testnet",
    decimals: 7,
    description: "Circle testnet EURC — no real value",
  },
  {
    symbol: "XLM",
    name: "Stellar Lumens (wrapped)",
    contract: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
    issuer: "native",
    issuerName: "Stellar Native Asset (SAC)",
    network: "Testnet",
    decimals: 7,
    description: "Wrapped native XLM SEP-41 contract",
  },
  {
    symbol: "AQUA",
    name: "Aquarius",
    contract: "CDNVQW44C3HALYNVQ4SOBXY5EWYTGVYXX6JPESOLQDABJI5FC5LTRRUE",
    issuer: "GAHPYWLK6YRN7CVYZOO4H3VDRZ7PVF5UJGLZCSPAEIKJE2XSWF5LAGER",
    issuerName: "Aquarius",
    network: "Testnet",
    decimals: 7,
    description: "Aquarius AMM governance token",
  },
];

// ─── Mainnet tokens ───────────────────────────────────────────────────────────
// Sources:
//   USDC:  https://developers.circle.com/stablecoins/usdc-contract-addresses (Stellar)
//          https://stellar.expert/explorer/public/asset/USDC-GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN
//   EURC:  https://developers.circle.com/stablecoins/eurc-contract-addresses (Stellar)
//          https://stellar.expert/explorer/public/asset/EURC-GDHU6WRG4IEQXM5NZ4BMPKOXHW76MZM4Y2IEMFDVXBSDP6SJY4ITNPP2
//   XLM:   https://stellar.expert/explorer/public/asset/XLM
//   AQUA:  https://stellar.expert/explorer/public/asset/AQUA-GBNZILSTVQZ4R7IKQDGHYGY2QXL5QOFJYQMXPKWRRM5PAV7Y4M67AQUA

export const MAINNET_TOKENS: KnownToken[] = [
  {
    symbol: "USDC",
    name: "USD Coin",
    contract: "CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75",
    issuer: "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN",
    issuerName: "Circle",
    network: "Mainnet",
    decimals: 7,
    description: "Circle USDC — US Dollar–backed stablecoin",
  },
  {
    symbol: "EURC",
    name: "Euro Coin",
    contract: "CDTKPWPLOURQA2SGTKTUQOWRCBZEORB4BWBOMJ3D3ZTQQSGE5F6JBQLV",
    issuer: "GDHU6WRG4IEQXM5NZ4BMPKOXHW76MZM4Y2IEMFDVXBSDP6SJY4ITNPP2",
    issuerName: "Circle",
    network: "Mainnet",
    decimals: 7,
    description: "Circle EURC — Euro–backed stablecoin",
  },
  {
    symbol: "XLM",
    name: "Stellar Lumens (wrapped)",
    contract: "CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA",
    issuer: "native",
    issuerName: "Stellar Native Asset (SAC)",
    network: "Mainnet",
    decimals: 7,
    description: "Wrapped native XLM SEP-41 contract",
  },
  {
    symbol: "AQUA",
    name: "Aquarius",
    contract: "CAUIKL3IYGMERDRUN6YSCLWVAKIFG5Q4YJHUKM4S4NJZQIA3BAS6OJPK",
    issuer: "GBNZILSTVQZ4R7IKQDGHYGY2QXL5QOFJYQMXPKWRRM5PAV7Y4M67AQUA",
    issuerName: "Aquarius",
    network: "Mainnet",
    decimals: 7,
    description: "Aquarius AMM governance token",
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STELLAR_ISSUER_REGEX = /^G[A-Z2-7]{55}$/;

function truncateStellarAddress(address: string): string {
  if (address.length <= 16) return address;
  return `${address.slice(0, 8)}…${address.slice(-6)}`;
}

/**
 * Returns true if the supplied string is a valid 56-character Stellar G-address.
 */
export function isValidIssuerAddress(issuer: string | null | undefined): boolean {
  if (!issuer) return false;
  return STELLAR_ISSUER_REGEX.test(issuer.trim());
}

/**
 * Returns true when an asset issuer represents the Stellar native XLM asset.
 */
export function isNativeIssuer(issuer: string | null | undefined): boolean {
  if (!issuer) return false;
  return issuer.trim().toLowerCase() === "native";
}

/**
 * Format issuer metadata for display without ever guessing unknown issuers.
 */
export function formatIssuerDisplay(
  issuer: string | null | undefined,
  issuerName?: string | null,
): IssuerDisplayMetadata {
  const trimmedIssuer = issuer?.trim() ?? "";
  const trimmedName = issuerName?.trim() ?? "";

  if (isNativeIssuer(trimmedIssuer)) {
    return {
      raw: "native",
      label: trimmedName ? `${trimmedName} (native)` : "Native Stellar asset",
      known: true,
    };
  }

  if (isValidIssuerAddress(trimmedIssuer)) {
    return {
      raw: trimmedIssuer,
      label: trimmedName
        ? `${trimmedName} (${truncateStellarAddress(trimmedIssuer)})`
        : trimmedIssuer,
      known: true,
    };
  }

  return {
    raw: UNKNOWN_METADATA_LABEL,
    label: UNKNOWN_METADATA_LABEL,
    known: false,
  };
}

/**
 * Resolve complete display context (contract address, network, known issuer)
 * for either a KnownToken entry or a raw contract address string.
 *
 * Unknown or missing metadata is explicitly identified as `"Unknown"` and is
 * never inferred or guessed.
 */
export function resolveTokenMetadata(
  tokenOrContract: KnownToken | string,
  fallbackNetwork?: string | null,
  knownTokens?: KnownToken[],
): TokenContextMetadata {
  const normalizedFallbackNetwork = fallbackNetwork?.trim() ?? "";

  if (typeof tokenOrContract !== "string") {
    const contract = tokenOrContract.contract?.trim() ?? "";
    const rawNetwork = tokenOrContract.network?.trim() || normalizedFallbackNetwork;
    const issuerMeta = formatIssuerDisplay(tokenOrContract.issuer, tokenOrContract.issuerName);
    const symbol = tokenOrContract.symbol?.trim() || null;
    const name = tokenOrContract.name?.trim() || null;

    return {
      contract: contract || UNKNOWN_METADATA_LABEL,
      contractKnown: Boolean(contract),
      network: rawNetwork || UNKNOWN_METADATA_LABEL,
      networkKnown: Boolean(rawNetwork),
      issuer: issuerMeta.raw,
      issuerLabel: issuerMeta.label,
      issuerKnown: issuerMeta.known,
      isKnownToken: true,
      symbol,
      name,
    };
  }

  const trimmedContract = tokenOrContract.trim();

  if (trimmedContract) {
    const searchPool =
      knownTokens ??
      (normalizedFallbackNetwork === "Mainnet"
        ? MAINNET_TOKENS
        : normalizedFallbackNetwork === "Testnet"
          ? TESTNET_TOKENS
          : []);

    const matched = searchPool.find(
      (token) => token.contract.trim().toUpperCase() === trimmedContract.toUpperCase(),
    );

    if (matched) {
      return resolveTokenMetadata(matched, normalizedFallbackNetwork);
    }
  }

  return {
    contract: trimmedContract || UNKNOWN_METADATA_LABEL,
    contractKnown: Boolean(trimmedContract),
    network: normalizedFallbackNetwork || UNKNOWN_METADATA_LABEL,
    networkKnown: Boolean(normalizedFallbackNetwork),
    issuer: UNKNOWN_METADATA_LABEL,
    issuerLabel: UNKNOWN_METADATA_LABEL,
    issuerKnown: false,
    isKnownToken: false,
    symbol: null,
    name: null,
  };
}

/**
 * Return the token list for the given network name.
 *
 * @param networkName  'Mainnet' | 'Testnet' (value of NETWORK_NAME constant)
 */
export function getKnownTokens(networkName: string): KnownToken[] {
  return networkName === "Mainnet" ? MAINNET_TOKENS : TESTNET_TOKENS;
}

/**
 * Look up a token by its Soroban contract address (case-insensitive).
 *
 * @param contract     C-address to find
 * @param networkName  'Mainnet' | 'Testnet'
 * @returns            Matching KnownToken or undefined
 */
export function findTokenByContract(
  contract: string,
  networkName: string,
): KnownToken | undefined {
  return getKnownTokens(networkName).find(
    (t) => t.contract.toUpperCase() === contract.trim().toUpperCase(),
  );
}
