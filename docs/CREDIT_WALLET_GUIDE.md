# Credit wallet and expiry guide

## Credit expiry behavior

Credits added by a successful credit-pack purchase expire 24 hours after that purchase is verified. The wallet's `expiresAt` field records this deadline. When the deadline passes, unused available credits are removed and an `expiry` wallet transaction records the amount. Reserved credits are not expired while an operation is running; if a reservation is released after expiry, the next wallet check expires the returned balance.

The backend checks expiry when a user reads the wallet or transaction history and before reserving credits. A background job also checks expired wallets every five minutes. After the balance expires, the user must purchase another credit pack to use paid features.

The current wallet stores a single aggregate balance, rather than separate dated credit lots. As a result, a new verified purchase starts a fresh 24-hour expiry window for the wallet's available balance. Credit-lot accounting would be needed to expire each purchase independently.

## Where the code lives

- `backend/src/models/Wallet.js` — wallet balance, reserved balance, and the `expiresAt` field.
- `backend/src/services/paymentService.js` — creates credit-pack orders and, after payment verification, grants purchased credits through `creditWallet`.
- `backend/src/services/walletService.js` — creates wallet balances, reserves/settles/releases credits, grants credits, and expires balances. `reserveCredits` is the gate that checks available balance before a paid operation.
- `backend/src/models/WalletTransaction.js` — records wallet activity, including purchase, reserve, settlement, release, refund, and expiry entries.
- `backend/src/jobs/reservationCleanupJob.js` — periodically releases abandoned reservations and expires due wallet balances.
- `backend/src/server.js` — starts the cleanup job when the backend starts.
- `backend/src/services/researchService.js` — wraps searches and AI operations with credit reservation and settlement.
- `backend/src/config/creditConfig.js` — default credit costs by operation. Active database tariffs can override these defaults.
- `backend/src/services/creditService.js` — reads active tariffs and credit packages.

## How credits are deducted

1. `researchService.executeWithCredits` looks up the operation tariff and its credit cost.
2. `walletService.reserveCredits` checks the account allocation and wallet balance, then moves the requested amount from `availableCredits` to `reservedCredits`. It writes a `reserve` transaction. If there is not enough balance, the operation fails with an insufficient-credits response.
3. If the operation succeeds, `settleReservation` marks the reservation settled, counts the used amount in lifetime consumption, and releases any unused reserved amount back to available balance.
4. If the operation fails, `releaseReservation` returns the reserved amount to the available balance.
5. Payment verification grants purchased credits to the wallet. Each wallet transaction has an idempotency key to prevent duplicate charging or crediting when requests are retried.

The configured default costs are in `backend/src/config/creditConfig.js`; inspect the active tariffs through the credit configuration/admin flow because database values can override those defaults.
