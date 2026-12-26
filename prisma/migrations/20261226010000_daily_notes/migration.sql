CREATE TABLE daily_note (
  "userId" text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  day date NOT NULL,
  body varchar(2000) NOT NULL,
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  PRIMARY KEY ("userId",day)
);
