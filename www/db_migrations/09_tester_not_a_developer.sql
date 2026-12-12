-- The pilot `tester` starts over as an ordinary account (asked for by the
-- lead developer, 2026-12-12):
--   * no developer role, so nothing in the Tailor is free any more and
--     unowned gear is taken off at the next login (ui.js enforceOwnedGear);
--   * its best scores are removed from the leaderboard.
-- Coins and gear live on the device, not in the database, so skins the
-- account already collected stay on that phone or browser until its saved
-- data is cleared there.
--
-- Idempotent: only a 'developer' is changed (never a lead developer), an
-- account that is already 'normal' — or does not exist — is left alone, and
-- deleting scores that are already gone does nothing.

UPDATE users SET role = 'normal' WHERE username = 'tester' AND role = 'developer';

DELETE FROM scores WHERE user_id IN (SELECT id FROM (SELECT id FROM users WHERE username = 'tester') AS t);
