# Interview concepts

For each concept: a 30-second answer, the detail behind it, the trap questions, and where it lives in the suite.
Practise saying the 30-second answer out loud. Mark ✅ when you can do it without notes.

---

## 1. UTXO vs account model ⬜
**30 s:** Bitcoin uses UTXOs: coins are discrete unspent outputs, each transaction consumes whole outputs and creates new ones, so change goes back to a (usually new) address. Ethereum uses accounts: a global balance per address that goes up and down, like a bank account. Tracing UTXO is following coins through a graph of outputs; tracing accounts is following balance flows between addresses, plus contract calls.

**Detail**
- UTXO tx: inputs (references to previous outputs + signatures) → outputs (amount + locking script). Sum(inputs) − sum(outputs) = fee.
- Change output: the part that returns to the sender. Identifying it is the core of BTC tracing (heuristics: new address type match, round payment amount vs non-round change, script type consistency, address reuse).
- Account model: nonce per account, state lives in the account. Tokens (ERC-20) are balances inside a contract, so a USDT transfer is a contract call with a `Transfer` event log, not a native value transfer.
- Privacy: UTXO allows fresh addresses per payment; account model encourages reuse (easier tracing) but smart contracts (mixers, bridges, DEXs) complicate it.

**Traps:** "Is a Bitcoin address a wallet?" No: a wallet is software/keys controlling many addresses. "Where is a BTC balance stored?" Nowhere directly; it is the sum of UTXOs your keys can spend.
**Suite:** ChainTrace normalizes both models to `entities` (CryptoWallet = address or cluster) and `relationships` (TransferredTo, amount `numeric(38,18)`, asset, txid).

## 2. Peel chains ⬜
**30 s:** A peel chain is a long sequence of transactions where a large balance is repeatedly split: each hop "peels" off a small amount to a destination (often an exchange deposit address) and sends the large remainder as change to a new address, which does it again. It is used to cash out gradually while avoiding a single large, visible transfer.

**Detail:** pattern = 1 input (or few) → 2 outputs, one small (the peel) and one large (the remainder), remainder address used once, repeated tens or hundreds of times with short time gaps. Following the large output follows the launderer; following each peel finds the cash-out points.
**Traps:** distinguishing a peel chain from normal exchange hot-wallet batching. Explain the false-positive controls: amount ratio, hop timing, address reuse, known-entity tags.
**Suite:** ChainTrace heuristic (week 5) flags chains with ≥ N hops matching the pattern; each hop is a `relationship` citing the evidence export it came from.

## 3. Mixers / tumblers & CoinJoin ⬜
**30 s:** Mixers break the on-chain link between where funds came from and where they go. Custodial mixers take your coins and return different ones; CoinJoin combines many users' inputs in one transaction with equal-sized outputs; smart-contract mixers like Tornado Cash use deposits and zero-knowledge withdrawals to a new address.

**Detail:** analysis approaches: timing and amount correlation (deposit 10 ETH, withdraw 10 ETH an hour later), equal-output detection for CoinJoin, post-mix behaviour (re-merging mixed outputs defeats the mix), gas-funding links on Ethereum (who paid gas for the fresh withdrawal address).
**Traps:** "Is using a mixer illegal?" Depends on jurisdiction and purpose; in AML terms it is a strong red flag, not proof. Know that Tornado Cash was sanctioned by the US Treasury (OFAC) in 2022 and the sanctions were lifted in 2025 after litigation; that's a good example of how legal status shifts.
**Suite:** entity kind tags + risk score; relationships into/out of known mixer contracts marked with lower confidence downstream.

## 4. Cross-chain bridges ⬜
**30 s:** A bridge moves value between blockchains: you lock or burn tokens on chain A and an equivalent amount is minted or released on chain B. Launderers chain-hop to break tracing tools that only follow one chain.

**Detail:** tracing across a bridge means matching the deposit event on A to the release event on B (bridge contract logs, amounts net of fees, timing, sometimes a shared deposit id). Wrapped assets (WBTC, bridged USDT) are claims on the locked originals.
**Traps:** "Can you trace across a bridge?" Usually yes for transparent bridges by event matching; harder through swaps and privacy chains. Say what evidence you'd need: both chains' tx data and the bridge's contract events.
**Suite:** two `CryptoWallet` entities on different chains linked by `SameAs`/`TransferredTo` with the bridge as an intermediate `Organization` entity.

## 5. OTC desks & money changers (ציינג'ים) ⬜
**30 s:** OTC desks and informal money changers convert large amounts between crypto and fiat outside exchange order books, often for cash. For laundering they're the off-ramp: they can bypass exchange KYC, and in Israel informal changers are a known channel for moving cash and crypto, which is why currency-service providers are licensed and have AML obligations.

**Detail:** red flags: repeated cash deals just under reporting thresholds, many unrelated customers funding one wallet, USDT-TRC20 heavy flows (cheap, fast, common in OTC), back-to-back crypto in / cash out, mismatch between business size and volume.
**Suite:** `MoneyServiceBusiness` entity kind; Module B detects cash patterns, ChainTrace detects the crypto leg, the shared graph links them.

## 6. KYC attribution ⬜
**30 s:** The blockchain shows addresses, not people. Attribution is the step that ties an address to an identity, almost always through a regulated service that did KYC: when funds hit an exchange deposit address, investigators request the account holder's KYC records from the exchange through legal process.

**Detail:** sources: exchange KYC (ID, selfie, bank account, IPs, devices), open-source tags (labelled addresses), seized devices (wallet files, seed phrases), address reuse on forums/marketplaces. Attribution levels: confirmed (legal-process KYC), probable (strong heuristics), possible (OSINT tag). Always record the source and confidence.
**Traps:** "Is a tag from a commercial tool evidence?" It's intelligence that directs legal process; the KYC response from the exchange is the evidence.
**Suite:** `entity_sources.confidence` + `locator`, and `SameAs` relationships between a wallet and a Person entity, each citing its evidence item.

## 7. Structuring (smurfing) ⬜
**30 s:** Structuring is splitting transactions so each stays below a reporting threshold, to avoid triggering a report. Under Israel's money-laundering law, doing a transaction in a way intended to avoid the reporting obligation is an offence in its own right, even if the money is clean.

**Detail:** patterns: many cash deposits just under the threshold in a short window, across branches or accounts, by the same person or a group (smurfs). Detector: sliding window (e.g. 7–30 days), count of transactions in a band below the threshold (e.g. 80–99% of it), aggregate above threshold, number of branches/accounts.
**Traps:** thresholds differ by reporter type and change over time: say "the applicable threshold" and know where to check (the relevant AML order). Legitimate businesses with regular cash takings create false positives; compare against the customer's baseline.
**Suite:** Module B structuring detector (week 7), thresholds as configuration, not code.

## 8. Chain of custody ⬜
**30 s:** Chain of custody is the documented, unbroken record of who collected, held, transferred and examined each piece of evidence, when, and what was done. It proves the evidence in court is the same evidence that was seized and that it wasn't altered.

**Detail:** each link: item id, action, person, date/time, location, purpose, hash at that moment. Gaps or an unexplained hash change let the defence argue tampering or contamination.
**Suite:** `custody_events` (append-only, actor NOT NULL, `sha256_at_event`, `hash_matched`), created automatically on acquisition and on every verification/export.

## 9. Forensic imaging ⬜
**30 s:** A forensic image is a bit-for-bit copy of a storage device, including unallocated space and deleted data, taken through a write blocker so the original isn't modified. Analysis is done on a verified copy, never on the original.

**Detail:** formats: raw/dd (exact bytes), E01 (EnCase: compressed, embedded metadata and hashes), AFF4. Tools: FTK Imager, Guymager, `dd`/`dcfldd`. Live vs dead acquisition: live (RAM, running processes, encryption keys, cloud sessions) is volatile and changes the system slightly, so document every action; order of volatility: CPU/registers → RAM → network state → disk → backups. Mobile: logical vs file-system vs physical extraction (Cellebrite and similar).
**Traps:** "Why not just copy the files?" You'd miss deleted/unallocated data and slack space, and change file metadata (access times).

## 10. Hash verification ⬜
**30 s:** You hash the original at acquisition and the copy afterwards. Identical SHA-256 values show the copy is bit-for-bit identical. Re-hashing at every transfer or before analysis proves nothing changed since.

**Detail:** use SHA-256 (MD5/SHA-1 have practical collisions; many labs still record MD5 alongside for legacy compatibility, but integrity claims rest on SHA-256). A hash proves integrity, not authenticity or who created the file. Hash the image, and optionally each extracted file for deduplication and known-file filtering (NSRL, known-bad hash sets).
**Traps:** "If one bit changes?" The hash changes completely (avalanche effect). "Can two files have the same SHA-256?" Theoretically, but no practical collision is known; that's the security property.
**Suite:** `evidence_items.sha256` (CHECK-constrained hex), `IEvidenceHasher` streams so multi-GB images don't load into RAM, mismatch recorded as a custody event with `hash_matched = false`.

---

## Rapid-fire list (add as you learn)
- Common-input-ownership heuristic and why CoinJoin breaks it
- Address clustering, change detection heuristics
- USDT on Tron (TRC-20) and why it dominates OTC flows
- Seed phrase / BIP-39, xpub, HD wallets (one seed → many addresses)
- Exchange hot vs cold wallets, deposit addresses
- Freezing USDT (Tether can freeze addresses), stablecoin issuer cooperation
- Write blocker, order of volatility, live response
- Timeline analysis, MAC(B) times, time zones and clock skew
- Volatility 3: `windows.pslist`, `pstree`, `netscan`, `malfind`, `cmdline`
- Wireshark: follow TCP stream, export objects, display vs capture filters
