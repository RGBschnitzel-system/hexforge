/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ElevationType = 'water' | 'flat' | 'hills' | 'mountain' | 'extreme';
export type BiomeType = 
  | 'polar'
  | 'tundra'
  | 'temperate_forest'
  | 'plains'
  | 'mediterranean'
  | 'desert'
  | 'savanna'
  | 'rainforest'
  | 'swamp'
  | 'volcanic'
  | 'magical'
  | 'ocean'
  | 'coast';

export type SettlementType = 
  | 'village' 
  | 'town' 
  | 'capital' 
  | 'castle' 
  | 'dungeon' 
  | 'bridge' 
  | 'harbor' 
  | 'magic_zone' 
  | 'ruin' 
  | 'monster_lair';

export interface Settlement {
  type: SettlementType;
  name: string;
}

export interface Kingdom {
  id: string;
  name: string;
  color: string;
  ruler: string;
  capital: string;
  crest: string; // symbol name
  lore?: string;
  factions?: string[];
}

export interface Hex {
  id: string; // "q,r" or "col,row"
  col: number;
  row: number;
  q: number;
  r: number;
  
  biome: BiomeType;
  elevation: ElevationType;
  elevationValue: number; // 0 to 1
  
  temperature: 'cold' | 'normal' | 'hot';
  temperatureValue: number; // 0 to 1
  
  rainfall: 'dry' | 'normal' | 'wet';
  rainfallValue: number; // 0 to 1
  
  population: number; // raw count
  dangerLevel: number; // 1 to 5
  resources: string[]; // e.g. ['iron', 'gold', 'crystal', 'mana']
  
  kingdomId: string | null; // ID of the kingdom owning this tile
  road: boolean;
  river: boolean;
  settlement: Settlement | null;
  customNotes: string;
  discovered: boolean; // For Fog of War
}

export interface MapData {
  id: string;
  name: string;
  seed: string;
  cols: number;
  rows: number;
  hexes: { [key: string]: Hex };
  kingdoms: Kingdom[];
  fantasyLevel: string;
  createdAt: string;
  updatedAt: string;
}

export interface MapSettings {
  name: string;
  seed: string;
  size: 'tiny' | 'small' | 'medium' | 'large' | 'huge' | 'gigantic' | 'continental' | 'custom';
  layout?: 'continents' | 'islands' | 'pangea' | 'lake';
  customSize: { cols: number; rows: number };
  waterPercentage: number; // 0 - 100
  elevation: 'flat' | 'hills' | 'mountain' | 'extreme';
  mountainRegions: {
    north: boolean;
    south: boolean;
    east: boolean;
    west: boolean;
    random: boolean;
  };
  climates: BiomeType[];
  temperature: 'cold' | 'normal' | 'hot';
  rainfall: 'dry' | 'normal' | 'wet';
  forestDensity: number; // 0 - 100
  populationDensity: 'empty' | 'sparse' | 'normal' | 'dense' | 'megacities';
  kingdomCount: number; // 1 - 20
  fantasyLevel: 'realistic' | 'low_fantasy' | 'fantasy' | 'high_fantasy' | 'epic_fantasy';
  
  // Advanced Settings
  advanced: {
    volcanoCount: number;
    canyonCount: number;
    coastlineCurviness: number;
    riverCount: number;
    lakeCount: number;
    swampPercentage: number;
    islandChains: boolean;
    snowLevel: number; // 0 - 100
    resources: string[];
    roadDensity: number;
    dungeonCount: number;
    ruinCount: number;
    monsterCampCount: number;
  };
}

export type PaintToolType = 
  | 'select'
  | 'pan'
  | 'brush_biome'
  | 'brush_elevation'
  | 'brush_kingdom'
  | 'brush_road'
  | 'brush_river'
  | 'brush_settlement'
  | 'brush_fog_reveal'
  | 'brush_fog_hide'
  | 'delete_feature';

export interface BrushSettings {
  tool: PaintToolType;
  radius: number; // 1, 2, 3...
  selectedBiome: BiomeType;
  selectedElevation: ElevationType;
  selectedKingdomId: string | null;
  selectedSettlementType: SettlementType;
  selectedSettlementName: string;
  rectSelection: boolean;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  mapData: MapData;
}
