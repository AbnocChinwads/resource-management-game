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
