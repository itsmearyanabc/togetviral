ALTER TABLE leads ADD COLUMN interest TEXT;
ALTER TABLE leads ADD COLUMN request_id TEXT;
ALTER TABLE leads ADD COLUMN owner TEXT DEFAULT 'Inbox';
ALTER TABLE leads ADD COLUMN due TEXT;
ALTER TABLE leads ADD COLUMN notes TEXT;
ALTER TABLE leads ADD COLUMN appointment TEXT;
ALTER TABLE leads ADD COLUMN lost_reason TEXT;
ALTER TABLE leads ADD COLUMN revenue INTEGER;
ALTER TABLE leads ADD COLUMN first_reply TEXT;
ALTER TABLE leads ADD COLUMN source TEXT;
CREATE UNIQUE INDEX leads_request ON leads(request_id);
CREATE INDEX leads_due ON leads(due,stage);
CREATE TABLE lead_events(id INTEGER PRIMARY KEY,lead INTEGER REFERENCES leads(id) ON DELETE CASCADE,created TEXT DEFAULT CURRENT_TIMESTAMP,stage TEXT,owner TEXT);
CREATE TRIGGER lead_stage AFTER UPDATE OF stage,owner ON leads WHEN OLD.stage IS NOT NEW.stage OR OLD.owner IS NOT NEW.owner
BEGIN
 INSERT INTO lead_events(lead,stage,owner) VALUES(NEW.id,NEW.stage,NEW.owner);
END;
