# Perspica Repository Migration

## Build
- Replace the starter screen with the repository’s responsive Solana transaction-intelligence experience, preserving its navigation, sample transactions, decoded-result display, risk flags, pricing section, and footer.
- Recreate `POST /api/decode` in TanStack Start with the existing mock response and validation semantics; keep the API stateless and credential-free.
- Keep the existing TanStack stack and design-system setup; add app-specific route metadata.

## Verify
- Run the relevant tests and preview build checks.
- Exercise the page and the decoder with valid, missing, and short signatures; confirm the displayed result and API errors.

## Scope
- The repository contains no database, user accounts, uploaded data, or live chain/AI provider. Do not invent those capabilities or claim live transaction analysis.
