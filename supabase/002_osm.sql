-- Bổ sung cho nguồn OpenStreetMap (chạy sau schema.sql).
alter table restaurants add column if not exists osm_id text unique;   -- "node/123", "way/456"
alter table restaurants add column if not exists cuisine text;         -- tag cuisine của OSM, vd "vietnamese;noodle"
