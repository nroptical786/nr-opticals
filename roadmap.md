# NR Optical roadmap

## Earlier repair brief (done)
- [x] Role/status changes save to the database first; last Master Admin protected; live re-check of role/status
- [x] Customer, visit, prescription, appointment, settings and price saves: no fake success

## NR Optical master brief + Perfect Replica public website
- [ ] Official NR Optical logo everywhere (header, footer, portal, admin, login, PWA icons, favicon)
- [ ] Public website matches the Perfect Replica design and real business details
- [ ] Payments: fix missing billing_period column; verified payment always activates membership (verify + webhook, idempotent, recovery)
- [ ] "No membership" bug: pick the right membership row per customer everywhere
- [ ] Membership management for Admin + Master Admin (all statuses, stats, per-customer details)
- [ ] Users & Roles: every account with role, status, membership, age; search + filters
- [ ] Create Customer: Age instead of required email; age saved and shown
- [ ] 70% discount on Frames and Glasses only, one shared rule, old % labels removed
- [ ] Shop Settings: WhatsApp, opening/closing time, holidays; save confirmed by database; public site uses them
- [ ] Legal & DPDP: consent records with name, mobile, IST date/time, version; search + date filter; withdrawals
- [ ] Partnership & Revenue for Admin too, with date filters (today, yesterday, 7/30 days, month, previous month, custom)
- [ ] Sign-in stays after refresh / reopen; correct dashboard restored
- [ ] iPhone/Android: no input zoom, no sideways scrolling, safe areas
- [ ] Tests for payment activation, discount, membership status; browser checks on phone sizes

## Current branding-only replacement
- [ ] Audit and replace active logo references using the latest supplied artwork
- [ ] Update favicon, installation icons and branding cache version
- [ ] Verify public screens at six widths, tests and assets; report session-gated checks accurately
- [ ] Commit only branding changes on the existing main branch; publishing not requested
