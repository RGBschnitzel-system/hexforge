/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Hex, MapData, MapSettings, Kingdom, BiomeType, ElevationType, SettlementType, Settlement } from '../types';
import { SeededRandom, Noise2D } from './noise';
import { generateKingdomDetails, generateSettlementName } from './generators';

// Helper: distance between two hex coordinates (axial)
export function getHexDistance(q1: number, r1: number, q2: number, r2: number): number {
  return (Math.abs(q1 - q2) + Math.abs(q1 + r1 - q2 - r2) + Math.abs(r1 - r2)) / 2;
}

// Hex neighbor directions (axial coordinate offsets)
export const axialDirections = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 }
];

export function getHexNeighbors(col: number, row: number, cols: number, rows: number) {
  // We use odd-r offset coordinates for grid layout, let's map offsets or axial
  // Standard axial: q = col - (row - (row & 1)) / 2, r = row
  // Let's get neighbors in grid row/col space. For offset coordinate grid (odd-r):
  const neighbors: { col: number; row: number }[] = [];
  const parity = row & 1;
  const offsets = parity === 1 ? [
    { dc: 1, dr: 0 },  // East
    { dc: 1, dr: -1 }, // North-East
    { dc: 0, dr: -1 }, // North-West
    { dc: -1, dr: 0 }, // West
    { dc: 0, dr: 1 },  // South-West
    { dc: 1, dr: 1 }   // South-East
  ] : [
    { dc: 1, dr: 0 },  // East
    { dc: 0, dr: -1 }, // North-East
    { dc: -1, dr: -1 },// North-West
    { dc: -1, dr: 0 }, // West
    { dc: -1, dr: 1 }, // South-West
    { dc: 0, dr: 1 }   // South-East
  ];

  for (const o of offsets) {
    const nc = col + o.dc;
    const nr = row + o.dr;
    if (nc >= 0 && nc < cols && nr >= 0 && nr < rows) {
      neighbors.push({ col: nc, row: nr });
    }
  }
  return neighbors;
}

// Map grid sizes
export const MAP_SIZE_PRESETS = {
  tiny: { cols: 24, rows: 18 },
  small: { cols: 40, rows: 30 },
  medium: { cols: 60, rows: 45 },
  large: { cols: 80, rows: 60 },
  huge: { cols: 100, rows: 75 },
  gigantic: { cols: 150, rows: 110 },
  continental: { cols: 240, rows: 180 }
};

export function generateWorldMap(settings: MapSettings): MapData {
  const seed = settings.seed || Math.random().toString(36).substring(2, 9);
  const rand = new SeededRandom(seed);
  const noiseGen = new Noise2D(seed);

  // Determine dimensions
  let cols = 60;
  let rows = 45;
  if (settings.size !== 'custom' && MAP_SIZE_PRESETS[settings.size]) {
    cols = MAP_SIZE_PRESETS[settings.size].cols;
    rows = MAP_SIZE_PRESETS[settings.size].rows;
  } else {
    cols = settings.customSize.cols;
    rows = settings.customSize.rows;
  }

  const hexes: { [key: string]: Hex } = {};

  // Step 1: Initial elevation noise calculation
  const rawHexes: { col: number; row: number; height: number; key: string }[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const key = `${c},${r}`;
      
      // Map row/col to axial coordinates for hexagonal calculations
      const q = c - Math.floor(r / 2);
      const hexR = r;

      // Base terrain noise
      // We scale the frequency depending on the map size so details look consistent
      const scaleX = 12 / cols;
      const scaleY = 12 / rows;
      
      let heightVal = noiseGen.fbm(c * scaleX, r * scaleY, 4, 0.45);

      // Apply mountain regions modifiers if checked
      if (settings.mountainRegions.north && r < rows * 0.3) {
        heightVal += (1.0 - (r / (rows * 0.3))) * 0.3;
      }
      if (settings.mountainRegions.south && r > rows * 0.7) {
        heightVal += ((r - rows * 0.7) / (rows * 0.3)) * 0.3;
      }
      if (settings.mountainRegions.west && c < cols * 0.3) {
        heightVal += (1.0 - (c / (cols * 0.3))) * 0.3;
      }
      if (settings.mountainRegions.east && c > cols * 0.7) {
        heightVal += ((c - cols * 0.7) / (cols * 0.3)) * 0.3;
      }

      // Apply layout patterns
      const layout = settings.layout || 'continents';
      
      if (layout === 'continents') {
        // Multiple large continents: 2-3 centers
        const c1x = cols * 0.28;
        const c1y = rows * 0.45;
        const c2x = cols * 0.72;
        const c2y = rows * 0.55;
        
        const d1x = (c - c1x) / (cols * 0.38);
        const d1y = (r - c1y) / (rows * 0.38);
        const dist1 = Math.sqrt(d1x * d1x + d1y * d1y);
        
        const d2x = (c - c2x) / (cols * 0.38);
        const d2y = (r - c2y) / (rows * 0.38);
        const dist2 = Math.sqrt(d2x * d2x + d2y * d2y);
        
        const continentalWeight = Math.max(
          Math.max(0, 1.25 - dist1),
          Math.max(0, 1.25 - dist2)
        );
        
        // Edge mask
        const borderX = Math.min(c, cols - 1 - c) / (cols * 0.08);
        const borderY = Math.min(r, rows - 1 - r) / (rows * 0.08);
        const borderMask = Math.min(1, borderX) * Math.min(1, borderY);
        
        heightVal = (heightVal * 0.65 + heightVal * continentalWeight * 0.55) * borderMask;
      } else if (layout === 'islands') {
        // Scattered smaller islands: higher frequency noise, light boundary mask
        const borderX = Math.min(c, cols - 1 - c) / (cols * 0.05);
        const borderY = Math.min(r, rows - 1 - r) / (rows * 0.05);
        const borderMask = Math.min(1, borderX) * Math.min(1, borderY);
        heightVal = noiseGen.fbm(c * (18 / cols), r * (18 / rows), 4, 0.5) * borderMask;
      } else if (layout === 'pangea') {
        // One single supercontinent in the center
        const dx = (c - cols / 2) / (cols / 2);
        const dy = (r - rows / 2) / (rows / 2);
        const dist = Math.sqrt(dx * dx + dy * dy);
        const pangeaWeight = Math.max(0, 1.3 - dist * 1.2);
        heightVal *= pangeaWeight;
      } else if (layout === 'lake') {
        // Ring of land around a central sea
        const dx = (c - cols / 2) / (cols / 2);
        const dy = (r - rows / 2) / (rows / 2);
        const dist = Math.sqrt(dx * dx + dy * dy);
        const ringWeight = Math.max(0, 1.0 - Math.abs(dist - 0.55) * 2.5);
        
        const borderX = Math.min(c, cols - 1 - c) / (cols * 0.06);
        const borderY = Math.min(r, rows - 1 - r) / (rows * 0.06);
        const borderMask = Math.min(1, borderX) * Math.min(1, borderY);
        
        heightVal = (heightVal * 0.45 + 0.55 * ringWeight) * borderMask;
      }

      rawHexes.push({ col: c, row: r, height: Math.min(1, Math.max(0, heightVal)), key });
    }
  }

  // Step 2: Establish ocean/land threshold based on waterPercentage settings
  // Sort by height to find the percentile split
  const sortedHexes = [...rawHexes].sort((a, b) => a.height - b.height);
  const waterCount = Math.floor((settings.waterPercentage / 100) * sortedHexes.length);
  const thresholdVal = sortedHexes[waterCount] ? sortedHexes[waterCount].height : 0.45;

  // Step 3: Populate hex properties
  for (const rh of rawHexes) {
    const q = rh.col - Math.floor(rh.row / 2);
    
    let isWater = rh.height < thresholdVal;
    let elevation: ElevationType = 'flat';
    let normHeight = 0;

    if (isWater) {
      elevation = 'water';
      normHeight = rh.height / (thresholdVal || 0.001); // 0 to 1 range for water depth
    } else {
      // Scale land height to 0..1
      const landRange = 1.0 - thresholdVal;
      normHeight = landRange > 0 ? (rh.height - thresholdVal) / landRange : 0.5;

      // Classify elevation
      if (normHeight > 0.82) {
        elevation = 'extreme';
      } else if (normHeight > 0.58) {
        elevation = 'mountain';
      } else if (normHeight > 0.32) {
        elevation = 'hills';
      } else {
        elevation = 'flat';
      }

      // Climate overrides: Adjust based on settings
      if (settings.elevation === 'flat') {
        if (elevation === 'extreme') elevation = 'hills';
        if (elevation === 'mountain') elevation = 'hills';
      } else if (settings.elevation === 'hills') {
        if (elevation === 'extreme') elevation = 'mountain';
      } else if (settings.elevation === 'extreme') {
        if (elevation === 'flat' && rand.next() > 0.6) elevation = 'hills';
      }
    }

    // Latitude-based temperature calculation (hot equator, cold poles)
    const equatorY = rows / 2;
    const distToEquator = Math.abs(rh.row - equatorY) / equatorY; // 0 to 1
    let tempVal = 1.0 - distToEquator; // 1 at equator, 0 at pole
    
    // Mix with a bit of noise
    tempVal = tempVal * 0.7 + noiseGen.noise(rh.col * 0.15, rh.row * 0.15) * 0.3;

    // Shift temperature based on global settings
    if (settings.temperature === 'cold') {
      tempVal -= 0.25;
    } else if (settings.temperature === 'hot') {
      tempVal += 0.25;
    }
    tempVal = Math.min(1, Math.max(0, tempVal));

    const temperature: 'cold' | 'normal' | 'hot' = 
      tempVal < 0.35 ? 'cold' : (tempVal > 0.70 ? 'hot' : 'normal');

    // Rainfall calculation
    let rainVal = noiseGen.fbm(rh.col * 0.2 + 5, rh.row * 0.2 + 5, 3, 0.5);
    
    // Coasts have higher rainfall; deep mountains block rain (rain shadow)
    if (isWater) {
      rainVal += 0.1;
    } else {
      // Distance to ocean check
      if (rh.col < 2 || rh.col > cols - 3 || rh.row < 2 || rh.row > rows - 3) {
        rainVal += 0.15; // Closer to edge = coast
      }
    }

    // Shift rainfall based on global settings
    if (settings.rainfall === 'dry') {
      rainVal -= 0.25;
    } else if (settings.rainfall === 'wet') {
      rainVal += 0.25;
    }
    rainVal = Math.min(1, Math.max(0, rainVal));

    const rainfall: 'dry' | 'normal' | 'wet' = 
      rainVal < 0.35 ? 'dry' : (rainVal > 0.68 ? 'wet' : 'normal');

    // Determine Biome
    let biome: BiomeType = 'plains';
    if (isWater) {
      if (normHeight < 0.5) {
        biome = 'ocean';
      } else {
        biome = 'coast';
      }
    } else {
      // Land biomes mapping
      if (temperature === 'cold') {
        if (rainfall === 'dry') {
          biome = 'polar';
        } else if (rainfall === 'normal') {
          biome = 'tundra';
        } else {
          biome = 'tundra'; // Or cold forest
        }
      } else if (temperature === 'normal') {
        if (rainfall === 'dry') {
          biome = 'plains';
        } else if (rainfall === 'normal') {
          biome = 'temperate_forest';
        } else {
          biome = 'swamp';
        }
      } else { // Hot temperature
        if (rainfall === 'dry') {
          biome = 'desert';
        } else if (rainfall === 'normal') {
          biome = 'savanna';
        } else {
          biome = 'rainforest';
        }
      }

      // Extra Biome overlays based on advanced settings
      if (elevation === 'mountain' || elevation === 'extreme') {
        if (temperature === 'cold') biome = 'polar'; // snowy peaks
      }

      // Climate subset restrictor (make sure it stays inside settings.climates if provided)
      if (settings.climates.length > 0 && !settings.climates.includes(biome)) {
        // Fallback to closest matching biome in settings
        biome = rand.pick(settings.climates);
      }

      // Volcanic / Magical lands overrides based on Fantasy Level
      const fLevel = settings.fantasyLevel;
      if (fLevel === 'fantasy' || fLevel === 'high_fantasy' || fLevel === 'epic_fantasy') {
        const magicChance = fLevel === 'epic_fantasy' ? 0.08 : (fLevel === 'high_fantasy' ? 0.04 : 0.015);
        const randMagic = rand.next();
        
        if (randMagic < magicChance) {
          biome = 'magical';
        } else if (randMagic < magicChance * 1.5 && (elevation === 'mountain' || elevation === 'extreme')) {
          biome = 'volcanic';
        }
      }
    }

    hexes[rh.key] = {
      id: rh.key,
      col: rh.col,
      row: rh.row,
      q,
      r: rh.row,
      biome,
      elevation,
      elevationValue: normHeight,
      temperature,
      temperatureValue: tempVal,
      rainfall,
      rainfallValue: rainVal,
      population: 0,
      dangerLevel: 1,
      resources: [],
      kingdomId: null,
      road: false,
      river: false,
      settlement: null,
      customNotes: '',
      discovered: true
    };
  }

  // Step 4: River Generation
  // Flow water from mountain heights to ocean
  const riverCount = settings.advanced.riverCount;
  const mountains = Object.values(hexes).filter(h => h.elevation === 'mountain' || h.elevation === 'extreme');
  
  if (mountains.length > 0) {
    const actualRivers = Math.min(riverCount, mountains.length);
    for (let rIdx = 0; rIdx < actualRivers; rIdx++) {
      let current = rand.pick(mountains);
      let limit = 25; // prevent infinite loops
      
      while (current && current.elevation !== 'water' && limit > 0) {
        current.river = true;
        
        // Find neighbor with lowest elevation value
        const neighbors = getHexNeighbors(current.col, current.row, cols, rows);
        let lowest: Hex | null = null;
        let lowestElev = current.elevationValue;
        
        for (const n of neighbors) {
          const nHex = hexes[`${n.col},${n.row}`];
          if (nHex) {
            // Give water bias (coasts are low)
            const nVal = nHex.elevation === 'water' ? -0.1 : nHex.elevationValue;
            if (nVal < lowestElev) {
              lowestElev = nVal;
              lowest = nHex;
            }
          }
        }
        
        if (lowest && lowest.id !== current.id) {
          current = lowest;
        } else {
          // No lower ground, stop or flow into random land
          if (neighbors.length > 0) {
            const nextCell = hexes[`${neighbors[0].col},${neighbors[0].row}`];
            current = nextCell && nextCell.id !== current.id ? nextCell : null;
          } else {
            current = null;
          }
        }
        limit--;
      }
      if (current) current.river = true; // terminate in ocean/coast
    }
  }

  // Step 5: Establish Kingdoms & Borders
  const kingdoms: Kingdom[] = [];
  const kCount = Math.min(settings.kingdomCount, 20);
  
  // Pick starter location for kingdoms
  // Capital hexes should be on land, flat or hills, not in highly dangerous zones
  const possibleCapitals = Object.values(hexes).filter(h => 
    h.elevation !== 'water' && 
    h.elevation !== 'extreme' && 
    h.biome !== 'desert' && 
    h.biome !== 'volcanic'
  );

  const chosenCapitals: Hex[] = [];
  
  for (let k = 0; k < kCount; k++) {
    // Generate name and details
    const kDetails = generateKingdomDetails(seed, k);
    kingdoms.push(kDetails);

    // Pick a capital hex separated by at least 6 hexes from others if possible
    let starter: Hex | null = null;
    let attempts = 30;
    
    while (attempts > 0) {
      const candidate = rand.pick(possibleCapitals);
      if (candidate && !chosenCapitals.includes(candidate)) {
        // Distance check
        let ok = true;
        for (const existing of chosenCapitals) {
          if (getHexDistance(candidate.q, candidate.r, existing.q, existing.r) < 6) {
            ok = false;
            break;
          }
        }
        if (ok || attempts < 5) {
          starter = candidate;
          break;
        }
      }
      attempts--;
    }

    if (!starter && possibleCapitals.length > 0) {
      // Back up: just pick any valid land
      starter = possibleCapitals[k % possibleCapitals.length];
    }

    if (starter) {
      starter.kingdomId = kDetails.id;
      starter.settlement = {
        type: 'capital',
        name: kDetails.capital
      };
      starter.population = rand.intRange(50000, 250000);
      starter.dangerLevel = 1;
      chosenCapitals.push(starter);
    }
  }

  // Territorial Expansion BFS
  // Expand each kingdom outwards. Each queue item tracks { hex, cost }
  if (chosenCapitals.length > 0) {
    const queue: { hex: Hex; kingdomId: string; cost: number }[] = [];
    const visited: { [key: string]: number } = {};

    for (const cap of chosenCapitals) {
      if (cap.kingdomId) {
        queue.push({ hex: cap, kingdomId: cap.kingdomId, cost: 0 });
        visited[cap.id] = 0;
      }
    }

    // Sort queue to expand evenly
    let qIdx = 0;
    const maxTerritoryRadius = Math.max(5, Math.floor(cols / 4));

    while (qIdx < queue.length) {
      const { hex: curr, kingdomId, cost } = queue[qIdx++];
      
      if (cost >= maxTerritoryRadius) continue;

      const neighbors = getHexNeighbors(curr.col, curr.row, cols, rows);
      for (const n of neighbors) {
        const nHex = hexes[`${n.col},${n.row}`];
        if (!nHex) continue;

        // Cost of expansion based on terrain
        let terrainCost = 1;
        if (nHex.elevation === 'water') {
          terrainCost = 8; // hard to expand over water
        } else if (nHex.elevation === 'mountain') {
          terrainCost = 4;
        } else if (nHex.elevation === 'extreme') {
          terrainCost = 7;
        } else if (nHex.biome === 'swamp' || nHex.biome === 'desert') {
          terrainCost = 3;
        }

        const totalCost = cost + terrainCost;
        if (totalCost > maxTerritoryRadius) continue;

        // If unclaimed or claimed at a higher cost, overtake
        if (nHex.kingdomId === null || (visited[nHex.id] !== undefined && visited[nHex.id] > totalCost)) {
          // Oceans shouldn't belong to kingdoms usually, let's keep deep oceans unclaimed
          if (nHex.biome !== 'ocean') {
            nHex.kingdomId = kingdomId;
            visited[nHex.id] = totalCost;
            queue.push({ hex: nHex, kingdomId, cost: totalCost });
          }
        }
      }
    }
  }

  // Step 6: Place settlements (Towns, Villages, Castles, Dungeons, Ruins)
  const settlementTargets = Object.values(hexes).filter(h => h.elevation !== 'water');
  
  // Towns
  const townCount = Math.max(4, Math.floor(cols * rows / 120));
  for (let t = 0; t < townCount; t++) {
    const target = rand.pick(settlementTargets);
    if (target && !target.settlement) {
      const name = generateSettlementName(seed + '_town_' + t, 'town');
      target.settlement = { type: 'town', name };
      target.population = rand.intRange(10000, 45000);
      target.dangerLevel = 1 + (target.elevation === 'mountain' ? 1 : 0);
    }
  }

  // Villages
  const villageCount = Math.max(8, Math.floor(cols * rows / 60));
  for (let v = 0; v < villageCount; v++) {
    const target = rand.pick(settlementTargets);
    if (target && !target.settlement) {
      const name = generateSettlementName(seed + '_vil_' + v, 'village');
      target.settlement = { type: 'village', name };
      target.population = rand.intRange(200, 3000);
      target.dangerLevel = rand.intRange(1, 2);
    }
  }

  // Castles (Fortresses) - place on borders or hills/mountains
  const castleCount = Math.max(3, Math.floor(cols * rows / 200));
  for (let cIdx = 0; cIdx < castleCount; cIdx++) {
    // Look for border hexes or hills
    const borderHexes = Object.values(hexes).filter(h => 
      h.elevation !== 'water' && 
      !h.settlement && 
      getHexNeighbors(h.col, h.row, cols, rows).some(n => {
        const nHex = hexes[`${n.col},${n.row}`];
        return nHex && nHex.kingdomId !== h.kingdomId;
      })
    );
    const pool = borderHexes.length > 0 ? borderHexes : settlementTargets;
    const target = rand.pick(pool);
    if (target && !target.settlement) {
      const name = generateSettlementName(seed + '_castle_' + cIdx, 'castle');
      target.settlement = { type: 'castle', name };
      target.population = rand.intRange(1000, 8000);
      target.dangerLevel = 2;
    }
  }

  // Bridges (near rivers crossing plains)
  const riverHexes = Object.values(hexes).filter(h => h.river && h.elevation !== 'water' && !h.settlement);
  const bridgeCount = Math.min(settings.advanced.riverCount, riverHexes.length);
  for (let b = 0; b < bridgeCount; b++) {
    const target = rand.pick(riverHexes);
    if (target && !target.settlement) {
      const name = `${target.col}-${target.row}-Brücke`;
      target.settlement = { type: 'bridge', name };
      target.dangerLevel = 1;
    }
  }

  // Harbors (coastal tiles next to land)
  const coastalHexes = Object.values(hexes).filter(h => 
    h.biome === 'coast' && 
    !h.settlement &&
    getHexNeighbors(h.col, h.row, cols, rows).some(n => {
      const nHex = hexes[`${n.col},${n.row}`];
      return nHex && nHex.elevation !== 'water';
    })
  );
  const harborCount = Math.max(2, Math.floor(cols * rows / 350));
  for (let hIdx = 0; hIdx < harborCount; hIdx++) {
    const target = rand.pick(coastalHexes);
    if (target && !target.settlement) {
      const name = generateSettlementName(seed + '_harbor_' + hIdx, 'harbor');
      target.settlement = { type: 'harbor', name };
      target.population = rand.intRange(500, 4000);
    }
  }

  // Dungeons, Ruins, Monster Lairs, Magic Zones
  const wildTargets = Object.values(hexes).filter(h => h.elevation !== 'water' && !h.settlement && h.kingdomId === null);
  const pool = wildTargets.length > 0 ? wildTargets : settlementTargets.filter(h => !h.settlement);

  // Dungeons
  const dungeonCount = settings.advanced.dungeonCount;
  for (let dg = 0; dg < dungeonCount; dg++) {
    const target = rand.pick(pool);
    if (target && !target.settlement) {
      const name = generateSettlementName(seed + '_dung_' + dg, 'dungeon');
      target.settlement = { type: 'dungeon', name };
      target.dangerLevel = rand.intRange(4, 5);
    }
  }

  // Ruins
  const ruinCount = settings.advanced.ruinCount;
  for (let ru = 0; ru < ruinCount; ru++) {
    const target = rand.pick(pool);
    if (target && !target.settlement) {
      const name = generateSettlementName(seed + '_ruin_' + ru, 'ruin');
      target.settlement = { type: 'ruin', name };
      target.dangerLevel = rand.intRange(2, 4);
    }
  }

  // Monster Camps/Lairs
  const monsterCount = settings.advanced.monsterCampCount;
  for (let mc = 0; mc < monsterCount; mc++) {
    const target = rand.pick(pool);
    if (target && !target.settlement) {
      const name = generateSettlementName(seed + '_mon_' + mc, 'monster_lair');
      target.settlement = { type: 'monster_lair', name };
      target.dangerLevel = rand.intRange(3, 5);
    }
  }

  // Magic zones (crystal rifts, mystical nexuses)
  if (settings.fantasyLevel !== 'realistic') {
    const magicCount = settings.fantasyLevel === 'epic_fantasy' ? 12 : (settings.fantasyLevel === 'high_fantasy' ? 6 : 2);
    for (let mz = 0; mz < magicCount; mz++) {
      const target = rand.pick(pool);
      if (target && !target.settlement) {
        const name = generateSettlementName(seed + '_magic_' + mz, 'magic_zone');
        target.settlement = { type: 'magic_zone', name };
        target.dangerLevel = rand.intRange(3, 5);
        target.biome = 'magical'; // transform biome
      }
    }
  }

  // Step 7: Roads pathfinding (A*)
  // Let's connect all towns of a kingdom to the capital.
  // And connect towns to each other if close.
  const kingdomsList = kingdoms.map(k => k.id);
  for (const kId of kingdomsList) {
    const kCapital = Object.values(hexes).find(h => h.kingdomId === kId && h.settlement?.type === 'capital');
    const kTowns = Object.values(hexes).filter(h => h.kingdomId === kId && h.settlement?.type === 'town');

    if (kCapital && kTowns.length > 0) {
      for (const town of kTowns) {
        // Find A* path on the hex grid
        const path = findAStarPath(kCapital, town, hexes, cols, rows);
        if (path) {
          for (const hexInPath of path) {
            hexInPath.road = true;
          }
        }
      }
    }
  }

  // Step 8: Resource Distribution
  // Iron, Gold, Silver, Coal, Crystal, Mana
  const resourcesToScat = settings.advanced.resources.length > 0 
    ? settings.advanced.resources 
    : ['iron', 'gold', 'silver', 'coal', 'crystal', 'mana'];

  for (const h of Object.values(hexes)) {
    if (h.elevation === 'water') {
      if (rand.next() < 0.05) h.resources.push('fish');
      if (rand.next() < 0.01) h.resources.push('pearls');
      continue;
    }

    if (h.elevation === 'mountain' || h.elevation === 'extreme') {
      if (rand.next() < 0.25) {
        const metal = rand.pick(['iron', 'coal', 'silver']);
        if (resourcesToScat.includes(metal)) h.resources.push(metal);
      }
      if (rand.next() < 0.08) {
        const precious = rand.pick(['gold', 'crystal']);
        if (resourcesToScat.includes(precious)) h.resources.push(precious);
      }
    }

    if (h.biome === 'magical' || h.settlement?.type === 'magic_zone') {
      if (rand.next() < 0.35 && resourcesToScat.includes('mana')) {
        h.resources.push('mana');
      }
      if (rand.next() < 0.20 && resourcesToScat.includes('crystal')) {
        h.resources.push('crystal');
      }
    }

    if (h.biome === 'temperate_forest' || h.biome === 'rainforest') {
      if (rand.next() < 0.15) h.resources.push('wood');
    }

    if (h.biome === 'plains' || h.biome === 'mediterranean') {
      if (rand.next() < 0.10) h.resources.push('wheat');
      if (rand.next() < 0.05 && resourcesToScat.includes('iron')) h.resources.push('iron');
    }
  }

  return {
    id: 'map_' + Date.now() + '_' + Math.floor(rand.next() * 1000),
    name: settings.name || 'Neuer Kontinent',
    seed,
    cols,
    rows,
    hexes,
    kingdoms,
    fantasyLevel: settings.fantasyLevel,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

// Simple A* Pathfinding implementation for Hex Grid
function findAStarPath(start: Hex, goal: Hex, hexes: { [key: string]: Hex }, cols: number, rows: number): Hex[] | null {
  const openSet: Hex[] = [start];
  const cameFrom: { [key: string]: string } = {};

  const gScore: { [key: string]: number } = {};
  gScore[start.id] = 0;

  const fScore: { [key: string]: number } = {};
  fScore[start.id] = getHexDistance(start.q, start.r, goal.q, goal.r);

  const keyOfMinF = () => {
    let minNode = openSet[0];
    let minVal = fScore[minNode.id];
    for (const node of openSet) {
      if (fScore[node.id] < minVal) {
        minVal = fScore[node.id];
        minNode = node;
      }
    }
    return minNode;
  };

  while (openSet.length > 0) {
    const current = keyOfMinF();

    if (current.id === goal.id) {
      // Reconstruct path
      const path: Hex[] = [current];
      let currKey = current.id;
      while (cameFrom[currKey]) {
        currKey = cameFrom[currKey];
        const prevHex = hexes[currKey];
        if (prevHex) path.push(prevHex);
      }
      return path.reverse();
    }

    // Remove current from openSet
    const idx = openSet.indexOf(current);
    if (idx > -1) openSet.splice(idx, 1);

    const neighbors = getHexNeighbors(current.col, current.row, cols, rows);
    for (const n of neighbors) {
      const neighbor = hexes[`${n.col},${n.row}`];
      if (!neighbor) continue;

      // Imposing movement cost
      let movementCost = 1.0;
      if (neighbor.elevation === 'water') {
        movementCost = 15.0; // avoid water bridges
      } else if (neighbor.elevation === 'extreme') {
        movementCost = 10.0; // avoid cliffs
      } else if (neighbor.elevation === 'mountain') {
        movementCost = 5.0;
      } else if (neighbor.biome === 'swamp') {
        movementCost = 3.0;
      }

      // Existing roads are extremely cheap
      if (neighbor.road) {
        movementCost = 0.2;
      }

      const tentativeGScore = gScore[current.id] + movementCost;
      const neighborG = gScore[neighbor.id] !== undefined ? gScore[neighbor.id] : Infinity;

      if (tentativeGScore < neighborG) {
        cameFrom[neighbor.id] = current.id;
        gScore[neighbor.id] = tentativeGScore;
        fScore[neighbor.id] = tentativeGScore + getHexDistance(neighbor.q, neighbor.r, goal.q, goal.r);

        if (!openSet.some(o => o.id === neighbor.id)) {
          openSet.push(neighbor);
        }
      }
    }
  }

  return null; // Path not found
}
