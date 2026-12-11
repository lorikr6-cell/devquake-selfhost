-- =============================================================================
-- venue 0021 — Online booking (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0020:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- venues: whether the venue takes booking requests from a public page (off until the owner switches it
-- on), the largest party a guest may book online, how many days ahead and how many hours of notice.
-- reservations: two new statuses (requested: a guest's request waiting for the venue; declined), where the
-- booking came from (staff or online) and, for online ones, a random code that is the guest's key to
-- their own booking page. The scheduled run still deletes a reservation 30 days after its day. SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venues' AND COLUMN_NAME = 'booking_online') = 0,
  'ALTER TABLE venues ADD COLUMN booking_online TINYINT(1) NOT NULL DEFAULT 0,
     ADD COLUMN booking_max_party SMALLINT UNSIGNED NOT NULL DEFAULT 8,
     ADD COLUMN booking_days_ahead SMALLINT UNSIGNED NOT NULL DEFAULT 60,
     ADD COLUMN booking_notice_hours SMALLINT UNSIGNED NOT NULL DEFAULT 2',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

ALTER TABLE reservations
  MODIFY COLUMN status ENUM('requested', 'booked', 'seated', 'cancelled', 'no_show', 'declined')
    NOT NULL DEFAULT 'booked';

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'reservations' AND COLUMN_NAME = 'source') = 0,
  'ALTER TABLE reservations ADD COLUMN source ENUM(''staff'', ''online'') NOT NULL DEFAULT ''staff'',
     ADD COLUMN public_code CHAR(16) CHARACTER SET ascii NULL,
     ADD UNIQUE KEY uq_reservations_code (public_code),
     ADD KEY ix_reservations_requests (venue_id, status, day)',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0021_venue_online_booking');
