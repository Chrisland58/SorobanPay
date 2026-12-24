"use client";

/**
 * BalancePrivacyToggle.tsx
 *
 * Single accessible header control to mask/unmask all balance-bearing UI across
 * SorobanPay when presenting or sharing a screen (Issue #1786).
 *
 * Accessibility:
 * - Native <button> with aria-pressed reflecting privacy mode state.
 * - Dynamic aria-label and title describing what clicking will do next.
 * - Screen-reader live region announces state transitions after user interaction.
 * - High-contrast focus-visible ring.
 */

import { useRef, useState } from "react";
import { useBalancePrivacy } from "@/context/BalancePrivacyContext";

export interface BalancePrivacyToggleProps {
  className?: string;
}

export function BalancePrivacyToggle({ className = "" }: BalancePrivacyToggleProps) {
  const { isBalanceHidden, toggleBalancePrivacy } = useBalancePrivacy();
  const [announcement, setAnnouncement] = useState("");
  const toggleCountRef = useRef(0);

  const label = isBalanceHidden ? "Show monetary balances" : "Hide monetary balances";

  function handleToggle() {
    const nextHidden = !isBalanceHidden;
    toggleCountRef.current += 1;
    toggleBalancePrivacy();
    setAnnouncement(
      nextHidden
        ? "Balance privacy mode enabled. Monetary balances are hidden."
        : "Balance privacy mode disabled. Monetary balances are visible.",
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleToggle}
        aria-label={label}
        aria-pressed={isBalanceHidden}
        title={label}
        data-testid="balance-privacy-toggle"
        className={`
          inline-flex items-center justify-center gap-1.5
          h-8 px-2.5 rounded-lg
          border border-gray-700 dark:border-gray-600
          bg-gray-100 dark:bg-gray-800
          text-xs font-medium text-gray-700 dark:text-gray-300
          hover:bg-gray-200 dark:hover:bg-gray-700
          hover:text-gray-900 dark:hover:text-white
          transition-colors duration-150
          focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400
          ${isBalanceHidden ? "ring-1 ring-blue-500/60 text-blue-600 dark:text-blue-300" : ""}
          ${className}
        `}
      >
        {isBalanceHidden ? <EyeOffIcon /> : <EyeIcon />}
        <span className="hidden sm:inline">{isBalanceHidden ? "Hidden" : "Balances"}</span>
      </button>
      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {toggleCountRef.current > 0 ? announcement : ""}
      </span>
    </>
  );
}

function EyeIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17.94 17.94A10.94 10.94 0 0112 19c-6.5 0-10-7-10-7a20.77 20.77 0 015.06-5.94" />
      <path d="M9.9 4.24A10.94 10.94 0 0112 5c6.5 0 10 7 10 7a20.77 20.77 0 01-4.35 5.19" />
      <path d="M14.12 14.12a3 3 0 01-4.24-4.24" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
  );
}

export default BalancePrivacyToggle;
