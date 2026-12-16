// 2D A* Grid Pathfinding across the connected 5-room house
// Prevents Monita from walking through walls or furniture

export interface GridPoint {
  gx: number;
  gz: number;
}

const CELL = 0.35;
const MIN_X = -24.5;
const MAX_X = 4.6;
const MIN_Z = -7.6;
const MAX_Z = 24.0;

const COLS = Math.ceil((MAX_X - MIN_X) / CELL);
const ROWS = Math.ceil((MAX_Z - MIN_Z) / CELL);

interface RectBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

// Walkable interior areas of the 5 rooms + doorways
const WALKABLE_ZONES: RectBox[] = [
  // Monitas Zimmer
  { minX: -3.75, maxX: 3.75, minZ: -3.25, maxZ: 3.25 },
  // Doorway Bedroom <-> Flur (x = -4.0)
  { minX: -4.4, maxX: -3.6, minZ: -0.95, maxZ: 0.75 },
  // Flur
  { minX: -12.3, maxX: -4.1, minZ: -1.4, maxZ: 1.8 },
  // Doorway Flur <-> Bad (z = -1.6)
  { minX: -6.9, maxX: -5.1, minZ: -2.1, maxZ: -1.1 },
  // Bad
  { minX: -9.95, maxX: -4.65, minZ: -6.95, maxZ: -1.8 },
  // Doorway Flur <-> Küche (x = -12.5)
  { minX: -13.0, maxX: -12.0, minZ: -1.1, maxZ: 1.5 },
  // Küche
  { minX: -19.75, maxX: -12.7, minZ: -4.55, maxZ: 2.0 },
  // Open Archway Küche <-> Wohnzimmer (z = 2.2)
  { minX: -18.8, maxX: -13.2, minZ: 1.6, maxZ: 2.8 },
  // Wohnzimmer
  { minX: -19.75, maxX: -11.75, minZ: 2.4, maxZ: 9.15 },
  // Open Garden Doorway (z = 9.48, x in [-19.15, -17.35])
  { minX: -18.95, maxX: -17.55, minZ: 8.8, maxZ: 10.2 },
  // Garten (Garden)
  { minX: -23.0, maxX: -6.8, minZ: 9.85, maxZ: 22.8 },
];

// Furniture obstacles (padded by Monita's radius ~0.26m)
const OBSTACLES: RectBox[] = [
  // Bedroom: Bed, Desk, Chair, Shelf, Flower Table
  { minX: -3.35, maxX: -1.2, minZ: -3.35, maxZ: -0.75 }, // Bed
  { minX: 1.35, maxX: 3.48, minZ: -2.75, maxZ: -1.62 }, // Desk
  { minX: 1.82, maxX: 2.48, minZ: -1.56, maxZ: -0.94 }, // Desk chair
  { minX: -3.95, maxX: -3.05, minZ: 1.35, maxZ: 2.95 }, // Bedroom banana shelf
  { minX: 2.85, maxX: 3.65, minZ: 0.65, maxZ: 1.45 }, // Flower table
  { minX: 3.15, maxX: 3.85, minZ: -3.35, maxZ: -2.65 }, // Plant

  // Hallway: Cardboard box, Climbing branch base
  { minX: -8.95, maxX: -8.05, minZ: 0.88, maxZ: 1.68 }, // Cardboard box

  // Bathroom: Bathtub, Shower, Toilet, Vanity Sink
  { minX: -9.95, maxX: -7.75, minZ: -6.95, maxZ: -5.45 }, // Bathtub
  { minX: -5.95, maxX: -4.65, minZ: -6.95, maxZ: -5.55 }, // Shower
  { minX: -9.85, maxX: -8.85, minZ: -3.85, maxZ: -2.95 }, // Toilet
  { minX: -5.85, maxX: -4.65, minZ: -4.65, maxZ: -2.95 }, // Bath vanity & mirror

  // Kitchen: Back & Left Counters, Fridge, Dining Table + 4 Chairs
  { minX: -19.8, maxX: -13.6, minZ: -4.6, maxZ: -3.45 }, // Back kitchen counter
  { minX: -19.8, maxX: -18.55, minZ: -3.6, maxZ: 0.35 }, // Left kitchen counter
  { minX: -14.1, maxX: -12.95, minZ: -4.6, maxZ: -3.4 }, // Fridge
  { minX: -16.95, maxX: -14.75, minZ: -1.65, maxZ: 0.15 }, // Dining table (solid center)
  // Chair footprints (slightly tight so Monita can walk right up beside each chair)
  { minX: -16.3, maxX: -15.4, minZ: -2.18, maxZ: -1.66 }, // Chair 1 (north)
  { minX: -16.3, maxX: -15.4, minZ: 0.16, maxZ: 0.68 }, // Chair 2 (south)
  { minX: -17.52, maxX: -16.96, minZ: -1.18, maxZ: -0.32 }, // Chair 3 (west)
  { minX: -14.74, maxX: -14.18, minZ: -1.18, maxZ: -0.32 }, // Chair 4 (east)

  // Living Room: Couch, Coffee Table, Bookshelves, Climbing Tree
  { minX: -19.55, maxX: -16.85, minZ: 5.05, maxZ: 7.55 }, // Couch
  { minX: -16.05, maxX: -14.65, minZ: 5.45, maxZ: 7.05 }, // Coffee table
  { minX: -16.9, maxX: -12.8, minZ: 8.25, maxZ: 9.25 }, // Shelves along back living wall
  { minX: -12.6, maxX: -11.75, minZ: 3.3, maxZ: 4.35 }, // Living room climbing tree

  // Garden: Treehouse trunk, Shelf, Flower beds, Banana plant, Hammock, Butterfly bush, 4 climbable trees
  { minX: -21.45, maxX: -19.35, minZ: 16.5, maxZ: 18.5 }, // Treehouse big trunk
  { minX: -16.9, maxX: -15.3, minZ: 10.65, maxZ: 11.65 }, // Garden shelf
  { minX: -14.4, maxX: -12.0, minZ: 11.7, maxZ: 13.5 }, // Flower meadow beds
  { minX: -11.25, maxX: -9.55, minZ: 12.0, maxZ: 13.6 }, // Banana plant bed
  { minX: -17.0, maxX: -12.4, minZ: 19.0, maxZ: 20.2 }, // Hammock + support trees
  { minX: -10.4, maxX: -8.6, minZ: 16.75, maxZ: 18.45 }, // Butterfly bush
  { minX: -8.65, maxX: -7.35, minZ: 10.75, maxZ: 12.05 }, // Small cherry tree
  { minX: -8.45, maxX: -7.15, minZ: 14.15, maxZ: 15.45 }, // Medium palm tree
  { minX: -19.25, maxX: -17.95, minZ: 20.75, maxZ: 22.05 }, // Tall birch tree
  { minX: -10.5, maxX: -9.1, minZ: 20.5, maxZ: 21.9 }, // High canopy oak tree
];

function isInRect(x: number, z: number, r: RectBox): boolean {
  return x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
}

export class HouseNavGrid {
  private blocked: Uint8Array;

  constructor() {
    this.blocked = new Uint8Array(COLS * ROWS);
    for (let gz = 0; gz < ROWS; gz++) {
      for (let gx = 0; gx < COLS; gx++) {
        const x = MIN_X + (gx + 0.5) * CELL;
        const z = MIN_Z + (gz + 0.5) * CELL;
        const insideRoom = WALKABLE_ZONES.some((r) => isInRect(x, z, r));
        const hitsObstacle = OBSTACLES.some((o) => isInRect(x, z, o));
        this.blocked[gz * COLS + gx] = insideRoom && !hitsObstacle ? 0 : 1;
      }
    }
  }

  private worldToGrid(x: number, z: number): GridPoint {
    const gx = Math.max(0, Math.min(COLS - 1, Math.floor((x - MIN_X) / CELL)));
    const gz = Math.max(0, Math.min(ROWS - 1, Math.floor((z - MIN_Z) / CELL)));
    return { gx, gz };
  }

  private gridToWorld(gx: number, gz: number): [number, number] {
    return [MIN_X + (gx + 0.5) * CELL, MIN_Z + (gz + 0.5) * CELL];
  }

  private isWalkable(gx: number, gz: number): boolean {
    if (gx < 0 || gx >= COLS || gz < 0 || gz >= ROWS) return false;
    return this.blocked[gz * COLS + gx] === 0;
  }

  public isPointWalkable(x: number, z: number): boolean {
    const pt = this.worldToGrid(x, z);
    return this.isWalkable(pt.gx, pt.gz);
  }

  private findNearestWalkable(start: GridPoint): GridPoint {
    if (this.isWalkable(start.gx, start.gz)) return start;
    for (let r = 1; r <= 8; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = start.gx + dx;
          const nz = start.gz + dz;
          if (this.isWalkable(nx, nz)) return { gx: nx, gz: nz };
        }
      }
    }
    return start;
  }

  public findPath(startX: number, startZ: number, goalX: number, goalZ: number): [number, number][] {
    const s = this.findNearestWalkable(this.worldToGrid(startX, startZ));
    const g = this.findNearestWalkable(this.worldToGrid(goalX, goalZ));

    const startIdx = s.gz * COLS + s.gx;
    const goalIdx = g.gz * COLS + g.gx;
    if (startIdx === goalIdx) return [[goalX, goalZ]];

    const total = COLS * ROWS;
    const gScore = new Float32Array(total).fill(Infinity);
    const fScore = new Float32Array(total).fill(Infinity);
    const cameFrom = new Int32Array(total).fill(-1);
    const closed = new Uint8Array(total);
    const open: number[] = [startIdx];

    gScore[startIdx] = 0;
    fScore[startIdx] = Math.hypot(g.gx - s.gx, g.gz - s.gz);

    const dirs = [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
      [1, 1, 1.414],
      [-1, 1, 1.414],
      [1, -1, 1.414],
      [-1, -1, 1.414],
    ];

    let found = false;
    while (open.length > 0) {
      let bestPos = 0;
      for (let i = 1; i < open.length; i++) {
        if (fScore[open[i]] < fScore[open[bestPos]]) bestPos = i;
      }
      const current = open[bestPos];
      if (current === goalIdx) {
        found = true;
        break;
      }
      open.splice(bestPos, 1);
      closed[current] = 1;

      const cx = current % COLS;
      const cz = Math.floor(current / COLS);

      for (let d = 0; d < dirs.length; d++) {
        const nx = cx + dirs[d][0];
        const nz = cz + dirs[d][1];
        if (!this.isWalkable(nx, nz)) continue;
        // Prevent diagonal corner cutting through obstacles
        if (dirs[d][0] !== 0 && dirs[d][1] !== 0) {
          if (!this.isWalkable(cx + dirs[d][0], cz) || !this.isWalkable(cx, cz + dirs[d][1])) {
            continue;
          }
        }
        const nIdx = nz * COLS + nx;
        if (closed[nIdx]) continue;

        const tentative = gScore[current] + dirs[d][2];
        if (tentative < gScore[nIdx]) {
          cameFrom[nIdx] = current;
          gScore[nIdx] = tentative;
          fScore[nIdx] = tentative + Math.hypot(g.gx - nx, g.gz - nz);
          if (!open.includes(nIdx)) open.push(nIdx);
        }
      }
    }

    if (!found) {
      return [[goalX, goalZ]];
    }

    const rawGrid: GridPoint[] = [];
    let cur = goalIdx;
    while (cur !== -1) {
      rawGrid.push({ gx: cur % COLS, gz: Math.floor(cur / COLS) });
      cur = cameFrom[cur];
    }
    rawGrid.reverse();

    // Smooth waypoints by dropping collinear points & replacing final point with exact target
    const worldPts: [number, number][] = [];
    let prevDx = 999;
    let prevDz = 999;
    for (let i = 1; i < rawGrid.length - 1; i++) {
      const dx = rawGrid[i].gx - rawGrid[i - 1].gx;
      const dz = rawGrid[i].gz - rawGrid[i - 1].gz;
      if (dx !== prevDx || dz !== prevDz) {
        worldPts.push(this.gridToWorld(rawGrid[i].gx, rawGrid[i].gz));
        prevDx = dx;
        prevDz = dz;
      }
    }
    worldPts.push([goalX, goalZ]);
    return worldPts;
  }
}

export const houseNavGrid = new HouseNavGrid();
