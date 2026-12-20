ALTER TABLE player_tasks
ADD COLUMN map_column INTEGER,
ADD COLUMN map_row INTEGER;

ALTER TABLE player_buildings
ADD COLUMN map_column INTEGER,
ADD COLUMN map_row INTEGER;