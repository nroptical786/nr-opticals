# OptiCare repair roadmap (from the full-stack repair brief)

- [ ] Role changes: wait for the database, show success only after it saves, reload the account list
- [ ] Account status (disable / lock / activate): wait for the database, block sign-in and data access right away
- [ ] Protect the last Master Admin and stop direct edits of roles/status from the browser (database rules)
- [ ] Signed-in users pick up role/status changes without a reload (re-check on focus + every minute)
- [ ] Customer create / edit / delete: no silent fallbacks, no duplicate mobile numbers, delete removes sign-in too
- [ ] Visits, prescriptions, appointments: no fake success when the server fails
- [ ] Settings, price, offers, videos: save first, then update the screen; empty lists stay empty (no sample data)
- [ ] Data refresh: a failed load is not treated as "no records"
- [ ] Profile name/mobile edits go through the server with checks
- [ ] Tests for role, status, last Master Admin and PIN rules; run all tests
- [ ] Browser check of Master Admin role + status changes surviving reload
- [ ] GitHub: Lovable syncs commits to the connected repo; pushing to a separate repair branch is outside what this project can do
