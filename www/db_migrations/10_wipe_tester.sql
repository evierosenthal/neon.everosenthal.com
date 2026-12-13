-- Start-over for one account: users.data_reset counts how many times an
-- account has been wiped. The game remembers, per device and account, the
-- last count it saw; when an account logs in with a higher count the device
-- clears everything it saved — coins, owned and equipped gear, the secret
-- quest prizes, the daily chest and its own high scores (ui.js / AppState
-- applyDataReset). Coins and gear live on the device, not in the database,
-- so this is the only way the server can take them back.
--
-- Then the pilot `tester` is wiped (asked for by the lead developer,
-- 2026-12-12): its count goes up by one. Migration 09 already made it an
-- ordinary account and removed its leaderboard scores.
--
-- The column is added only if it is missing, so that part is a safe no-op
-- on a current database; the wipe itself runs once (schema_migrations).

SET @sql := (SELECT IF(
  (SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = 'users'
      AND column_name = 'data_reset') = 0,
  'ALTER TABLE users ADD COLUMN data_reset INT UNSIGNED NOT NULL DEFAULT 0 AFTER role',
  'DO 0'));
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

UPDATE users SET data_reset = data_reset + 1 WHERE username = 'tester';
