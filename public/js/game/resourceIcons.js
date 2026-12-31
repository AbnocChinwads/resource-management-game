const resourceIcons = {
  Wheat: "bi-flower1",
  Flour: "bi-bag-fill",
  Bread: "bi-basket-fill",
  Wood: "bi-tree-fill",
  Stone: "bi-gem",
  Ore: "bi-diamond-fill",
  Planks: "bi-stack",
  Charcoal: "bi-fire",
  Iron: "bi-hexagon-fill",
  "Stone Tools": "bi-hammer",
  "Iron Tools": "bi-tools",
};

export function getResourceIcon(resourceName) {
  return resourceIcons[resourceName] ?? "bi-box-seam";
}
