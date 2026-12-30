export function overlapsExistingBuilding(left, top, width, height, buildings) {
  const newRight = left + width;
  const newBottom = top + height;

  return buildings.some((building) => {
    const existingLeft = building.column;
    const existingTop = building.row;
    const existingRight = building.column + building.width;
    const existingBottom = building.row + building.height;

    // Return true only when all four overlap conditions are met.
    return (
      left < existingRight &&
      newRight > existingLeft &&
      top < existingBottom &&
      newBottom > existingTop
    );
  });
}

export function isTerrainBuildable(map, left, top, width, height) {
  for (let row = top; row < top + height; row++) {
    for (let column = left; column < left + width; column++) {
      if (map[row][column] !== 0) {
        return false;
      }
    }
  }
  return true;
}

export function countNearbyTerrain(
  map,
  left,
  top,
  width,
  height,
  requiredTerrain,
  range,
) {
  const right = left + width - 1;
  const bottom = top + height - 1;
  const minRow = Math.max(0, top - range);
  const maxRow = Math.min(map.length - 1, bottom + range);
  const minColumn = Math.max(0, left - range);
  const maxColumn = Math.min(map[0].length - 1, right + range);

  let count = 0;

  for (let row = minRow; row <= maxRow; row++) {
    for (let column = minColumn; column <= maxColumn; column++) {
      const horizontalDistance = Math.max(left - column, column - right, 0);
      const verticalDistance = Math.max(top - row, row - bottom, 0);
      const distance = horizontalDistance + verticalDistance;

      if (
        distance > 0 &&
        distance <= range &&
        map[row][column] === requiredTerrain
      ) {
        count++;
      }
    }
  }
  return count;
}
