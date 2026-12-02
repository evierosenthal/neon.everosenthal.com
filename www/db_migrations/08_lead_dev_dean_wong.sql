-- Make the pilot `dean_wong` a lead developer (asked for by the lead
-- developer, 2026-12-02). Lead developers get everything developers get, can
-- grant and revoke developer accounts, can run these migrations from
-- Settings, and find the secret-level doorways on any day.
--
-- Roles are normally handed out by email (LEAD_DEVELOPER_EMAILS in
-- config.php); this one goes by username because only the username is known.
--
-- Idempotent: an account that is already a lead developer is left as it is.
-- Each migration is applied once (schema_migrations remembers it), so the
-- dean_wong account must exist before this one runs: if it did not, nothing
-- happened and the role has to be given another way (LEAD_DEVELOPER_EMAILS,
-- or a further migration).

UPDATE users SET role = 'lead_developer' WHERE username = 'dean_wong' AND role <> 'lead_developer';
