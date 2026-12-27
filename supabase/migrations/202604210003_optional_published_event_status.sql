-- Optional: run this only if you want the app/database to store published
-- directly in events.status instead of keeping events.status='draft' and
-- metadata.app_status='published'.

alter type event_status add value if not exists 'published';
