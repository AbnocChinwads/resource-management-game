export function createTileMap(rows, columns) {
  const map = [];

  for (let row = 0; row < rows; row++) {
    const newRow = [];

    for (let column = 0; column < columns; column++) {
      newRow.push(0);
    }

    map.push(newRow);
  }

  return map;
}

export function createTerrainArea(
  map,
  startRow,
  startColumn,
  width,
  height,
  tileType,
) {
  for (let row = startRow; row < startRow + height; row++) {
    for (let column = startColumn; column < startColumn + width; column++) {
      map[row][column] = tileType;
    }
  }
}

export function createSettlementTerrain(rows, columns) {
  const map = createTileMap(rows, columns);

  // Forests
  createTerrainArea(map, 2, 3, 6, 5, 2);
  createTerrainArea(map, 14, 8, 7, 6, 2);

  // Rock deposits
  createTerrainArea(map, 3, 28, 5, 4, 3);
  createTerrainArea(map, 16, 31, 5, 5, 3);

  return map;
}

export function createHorizontalPath(map, row, startColumn, length) {
  for (let column = startColumn; column < startColumn + length; column++) {
    map[row][column] = 1;
  }
}

export function createVerticalPath(map, startRow, column, length) {
  for (let row = startRow; row < startRow + length; row++) {
    map[row][column] = 1;
  }
}
