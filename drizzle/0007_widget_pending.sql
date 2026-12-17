ALTER TABLE widget_links ADD COLUMN pending_digest TEXT;
ALTER TABLE widget_links ADD COLUMN pending_until INTEGER;
ALTER TABLE widget_links ADD COLUMN pending_names INTEGER;
CREATE UNIQUE INDEX widget_pending_digest ON widget_links(pending_digest);
