// The path being walked now. Everything else reads its shape from here.
export let cur, X, H, DX, HALF, foot, POI, Z0, Z1, END;
export function use(p) { cur = p; ({ X, H, DX, HALF, foot, POI, Z0, Z1, END } = p); }
