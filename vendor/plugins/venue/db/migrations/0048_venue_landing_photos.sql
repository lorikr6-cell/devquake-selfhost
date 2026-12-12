-- Venue 0.100.0: the photo gallery of the venue page (/v/<slug>). The owner adds up to 8 photos, each shrunk in the
-- browser to a PNG, JPEG or WebP data address (at most 200 000 characters) with an optional short caption. They are
-- stored in the database (never on disk: a redeploy replaces the folder) and served by an open route while the page
-- is online. Pictures of the venue only, no guest data.

CREATE TABLE IF NOT EXISTS venue_landing_photos (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  venue_id    INT UNSIGNED  NOT NULL,
  photo       MEDIUMTEXT    NOT NULL,
  caption     VARCHAR(80)   NOT NULL DEFAULT '',
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_landing_photos_venue (venue_id, id),
  CONSTRAINT fk_landing_photos_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0048_venue_landing_photos');
