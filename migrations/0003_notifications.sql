CREATE TABLE IF NOT EXISTS telegram_settings (
 id INTEGER PRIMARY KEY CHECK (id=1),
 config TEXT NOT NULL
);
ALTER TABLE leads ADD COLUMN notification TEXT;
