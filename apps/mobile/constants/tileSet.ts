export const TILE_SETS = ['default', 'futuristic', 'classic', 'none'] as const;
export type TileSet = (typeof TILE_SETS)[number];
