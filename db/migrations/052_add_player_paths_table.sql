CREATE TABLE player_paths (
    player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    map_column INTEGER NOT NULL CHECK (map_column >= 0),
    map_row INTEGER NOT NULL CHECK (map_row >= 0),
    PRIMARY KEY (player_id, map_column, map_row)
);