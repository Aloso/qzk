DROP TABLE IF EXISTS user;
CREATE TABLE user (
	id        TEXT PRIMARY KEY,
  name      TEXT NOT NULL,
  email     TEXT NOT NULL,
  emailPendingVerification  TEXT DEFAULT NULL,
	created   INTEGER NOT NULL,
	roles     TEXT NOT NULL, -- comma separated
  pwHash    TEXT
);
CREATE UNIQUE INDEX user_name ON user(name);
CREATE UNIQUE INDEX user_email ON user(email);
