# NR Optical roadmap

## Earlier repair brief (done)
- [x] Role/status changes save to the database first; last Master Admin protected; live re-check of role/status
- [x] Customer, visit, prescription, appointment, settings and price saves: no fake success

## NR Optical master brief + Perfect Replica public website
- [x] Official NR Optical artwork wired through all existing shared logo surfaces and installation assets (signed-in visual checks remain blocked below)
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
- [x] Audit and replace active logo references using the latest supplied complete artwork; no symbol crop
- [x] Update favicon, installation icons and branding cache version
- [x] Verify 24 public screen/width combinations and all eight icon/manifest URLs; 119 tests pass; existing sign-in error documented
- [ ] Signed-in customer/admin/master-admin and printable interaction checks: blocked by existing sign-in hook error and unavailable user-managed-backend session minting
- [x] Prepare branding-only changes for commit on existing main; publishing not requested
- [ ] Remote main verification: blocked because GitHub fetch/push and remote inspection are not available to the agent
