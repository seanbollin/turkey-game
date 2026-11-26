import castSheet from "../supermarket-cast.svg?raw";

const sprites = { granny: "granny", nana: "coupon", slime: "spill", cashier: "clerk", gobbler: "turkey" };

export function loadEnemyArt(loader) {
  const sheet = new DOMParser().parseFromString(castSheet, "image/svg+xml");
  for (const [kind, id] of Object.entries(sprites)) {
    const sprite = sheet.getElementById(id);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="76" height="68" viewBox="0 0 38 34" shape-rendering="crispEdges">${sprite.innerHTML}</svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    loader.once("complete", () => URL.revokeObjectURL(url));
    loader.svg(`enemy-${kind}`, url);
  }
}
