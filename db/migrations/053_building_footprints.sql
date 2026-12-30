ALTER TABLE buildings
ADD COLUMN map_width INTEGER NOT NULL DEFAULT 2
    CHECK (map_width > 0),
ADD COLUMN map_height INTEGER NOT NULL DEFAULT 2
    CHECK (map_height > 0);

UPDATE buildings AS b
SET
    map_width = dimensions.width,
    map_height = dimensions.height
FROM (
    VALUES
        ('Cottage', 3, 2),
        ('Workshop', 3, 2),
        ('Bakery', 3, 2),
        ('Blacksmith', 3, 2),
        ('Farm', 4, 4),
        ('Mill', 2, 3),
        ('Mine', 3, 2),
        ('Quarry', 4, 3),
        ('Sawmill', 4, 3),
        ('Smelter', 4, 3),
        ('Food Store', 3, 2),
        ('Granary', 3, 3),
        ('Storehouse', 3, 3)
) AS dimensions(name, width, height)
WHERE b.name = dimensions.name;