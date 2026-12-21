## What
<!-- One paragraph: what changes and why. -->

## Layer checklist (feature order)
- [ ] DB / model (entity, configuration, migration)
- [ ] Backend logic & API (service + thin controller + authZ policy)
- [ ] Frontend service (typed API call)
- [ ] UI component

## Security
- [ ] Inputs validated server-side (and client-side for UX)
- [ ] AuthZ checked: global role AND case membership
- [ ] Sensitive actions write an AuditEntry
- [ ] No secrets, no real personal data (synthetic only)

## Interview checkpoint
<!-- One sentence: how would you explain the key design decision in this PR? -->
