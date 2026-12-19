CREATE TABLE login_state(id INTEGER PRIMARY KEY CHECK(id=1), failures INTEGER DEFAULT 0, until_time INTEGER DEFAULT 0);
INSERT INTO login_state(id) VALUES(1);
CREATE TABLE admin_sessions(token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
CREATE TABLE site_links(id INTEGER PRIMARY KEY CHECK(id=1), settings TEXT NOT NULL);
CREATE TABLE visits(day TEXT, visitor TEXT, location TEXT, entry TEXT, views INTEGER DEFAULT 1, PRIMARY KEY(day,visitor)) WITHOUT ROWID;
