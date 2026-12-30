ALTER TABLE buildings
ADD COLUMN required_terrain INTEGER,
ADD COLUMN terrain_range INTEGER;

UPDATE buildings
SET
    required_terrain = 2,
    terrain_range = 2
WHERE name = 'Woodcutters Hut';

UPDATE buildings
SET
    required_terrain = 3,
    terrain_range = 1
WHERE name IN ('Quarry', 'Mine');