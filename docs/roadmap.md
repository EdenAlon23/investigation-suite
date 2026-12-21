# 12-week roadmap

Week 0 (Dec 21–27, 2026) is this groundwork. Week 1 starts **Mon Dec 28, 2026**; week 12 ends **Sun Mar 21, 2027**.
Rhythm per week: ~60% module work, ~25% one lab + write-up in `/labs`, ~15% knowledge topic notes in `/notes`.
Every module feature follows: DB/model → backend logic & API → frontend service → UI.

Lab names are CyberDefenders (CD) and Blue Team Labs Online (BTLO) challenges. Some rotate or become premium; if one is gone, pick another in the same category and tool.

| Wk | Dates | Module work | Lab (tool) | Knowledge topic | "Can I explain it?" checkpoint |
|---|---|---|---|---|---|
| 1 | Dec 28 – Jan 3 | **Core auth**: register/login, Argon2id, JWT + refresh rotation, fallback deny policy, audit middleware | CD *WebStrike* (Wireshark) | Prohibition on Money Laundering Law 5760-2000: the offences, predicate offences, what "property" means | Why refresh-token rotation with reuse detection beats long-lived JWTs |
| 2 | Jan 4 – 10 | **Cases + case ACL**: create/list/close, case membership policy (IDOR-proof), audit chain verifier job | CD *PsExec Hunt* (Wireshark) | IMPA: Israel's FIU. What it receives (threshold and unusual-activity reports), what it disseminates, and why it is not an investigating body | Walk through how a request for case X is authorized, line by line |
| 3 | Jan 11 – 17 | **Evidence**: register with streamed SHA-256, custody events, re-verify endpoint, evidence list UI | CD *Tomcat Takeover* (Wireshark) | Chain of custody, forensic imaging, write blockers, hash verification (ISO/IEC 27037 concepts) | What happens to admissibility if a re-hash doesn't match, and how the system shows it |
| 4 | Jan 18 – 24 | **ChainTrace 1** (per your spec): ingest public/synthetic BTC & ETH data → entities + relationships; UTXO vs account normalization | CD *Reveal* (Volatility 3) | UTXO vs account model; addresses vs wallets; change outputs | Draw a UTXO transaction and point to the change output and why it matters for tracing |
| 5 | Jan 25 – 31 | **ChainTrace 2**: heuristics (common-input ownership, peel-chain detection, exchange/OTC tagging), fund-flow graph UI | CD *RedLine* (Volatility 3) | Peel chains, mixers/CoinJoin, bridges, OTC desks, sanctions lists | Explain a peel chain and two heuristics that can be wrong (false positives) |
| 6 | Feb 1 – 7 | **Case-file PDF export v1** (cover, exhibits with hashes, custody chain, findings), immutable evidence storage | CD *Ramnit* (Volatility 3) | Digital evidence admissibility: Evidence Ordinance (institutional records, computer output), Computers Law 5755-1995 | What makes a computer printout admissible, and how our export supports that |
| 7 | Feb 8 – 14 | **Module B 1**: synthetic bank-statement CSV import, normalization (IBAN mod-97, amounts, dates), structuring detector | BTLO *Memory Analysis – Ransomware* (Volatility) | Reporting obligations and structuring (splitting to evade reporting is an offence in itself) | Describe a structuring detector: inputs, window, threshold, false-positive controls |
| 8 | Feb 15 – 21 | **Module B 2**: circular-transfer (cycle) detection, payer↔payee graph, cash-anomaly flags | CD *Szechuan Sauce*, part 1 (Autopsy: disk) | Currency-service providers / money changers (ציינג'ים): licensing under the Supervision of Financial Services (Regulated Financial Services) Law 5776-2016, Capital Market Authority, AML orders | Why money changers are a classic laundering channel and what records they must keep |
| 9 | Feb 22 – 28 | **Module C**: timeline builder (EXIF, browser History SQLite, Windows event logs, app SQLite) → one searchable timeline | CD *Szechuan Sauce*, part 2 (memory + pcap correlation) | Search & seizure of computers (Criminal Procedure (Arrest and Search) Ordinance, computer-material search orders) | Build a timeline from 3 sources and explain clock skew and time zones in evidence |
| 10 | Mar 1 – 7 | **Module D**: entity extractor for Hebrew/English text (wallets with checksum validation, IBANs, Israeli phones → E.164, amounts in ₪/$), cross-case hits | A CD Endpoint Forensics lab (Autopsy, Windows artefacts) | Cash Restriction Law 5778-2018 and its 2022 tightening; crypto in AML orders | Why checksum validation (EIP-55, bech32, mod-97) cuts false positives |
| 11 | Mar 8 – 14 | **Hardening + Azure**: MFA (TOTP), ASVS L2 review, deploy with Bicep + CD workflow, private endpoints | BTLO log-analysis lab (e.g. *Bruteforce*) | Investigation process: from complaint to case file to prosecution; the investigator assistant's role | Walk the STRIDE table for one trust boundary without notes |
| 12 | Mar 15 – 21 | **Demo case** end-to-end on synthetic data: crypto + bank + timeline + entities → exported case file | Timed mock lab (choose an unseen CD lab, 2 h limit) | Full review, mock interviews from `notes/interview-concepts.md` | 10-minute demo of the suite + defend 3 architecture decisions |

## Phase gates
- **End of week 4**: core + evidence done, ASVS table reviewed. You can demo login → case → evidence with custody chain.
- **End of week 8**: ChainTrace + bank analyzer working on synthetic data, PDF export.
- **End of week 12**: all modules, deployed, demo case, 10+ lab write-ups.
