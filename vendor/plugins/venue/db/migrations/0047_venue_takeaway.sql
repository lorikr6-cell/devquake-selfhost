-- Venue 0.99.0: takeaway and delivery orders from the venue page, paid on handover.
-- venue_takeaway: the owner's settings (pickup and delivery switched on separately, a minimum order, the usual
-- preparation time and a short note for delivery such as the area). takeaway_orders: what a guest asked for (items as
-- JSON with names and prices as ordered), the contact needed to hand it over (name, phone, the address only for a
-- delivery) and the state the staff gave it. The guest follows it with the random `code`. Personal data: the scheduled
-- run deletes every order 30 days after it was placed.

CREATE TABLE IF NOT EXISTS venue_takeaway (
  venue_id       INT UNSIGNED      NOT NULL,
  pickup_on      TINYINT(1)        NOT NULL DEFAULT 0,
  delivery_on    TINYINT(1)        NOT NULL DEFAULT 0,
  min_minor      BIGINT UNSIGNED   NOT NULL DEFAULT 0,
  prep_minutes   SMALLINT UNSIGNED NOT NULL DEFAULT 20,
  delivery_note  VARCHAR(300)      NOT NULL DEFAULT '',
  PRIMARY KEY (venue_id),
  CONSTRAINT fk_venue_takeaway_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS takeaway_orders (
  id           INT UNSIGNED    NOT NULL AUTO_INCREMENT,
  venue_id     INT UNSIGNED    NOT NULL,
  code         CHAR(12)        NOT NULL,
  kind         ENUM('pickup','delivery') NOT NULL,
  guest_name   VARCHAR(60)     NOT NULL,
  phone        VARCHAR(30)     NOT NULL,
  address      VARCHAR(200)    NULL,
  note         VARCHAR(200)    NULL,
  items        TEXT            NOT NULL,
  total_minor  BIGINT UNSIGNED NOT NULL,
  status       ENUM('waiting','accepted','ready','done','refused') NOT NULL DEFAULT 'waiting',
  answered_by  VARCHAR(80)     NULL,
  answered_at  DATETIME        NULL,
  created_at   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_takeaway_code (code),
  KEY ix_takeaway_venue (venue_id, status, id),
  KEY ix_takeaway_phone (venue_id, phone),
  CONSTRAINT fk_takeaway_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0047_venue_takeaway');
