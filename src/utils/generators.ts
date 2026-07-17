/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SeededRandom } from './noise';
import { BiomeType, SettlementType } from '../types';

// Lists of word parts for fantasy generators
const prefixList = ['Eld', 'Val', 'Oakh', 'Shadow', 'Frost', 'Iron', 'Glimmer', 'Wyrm', 'Zephyr', 'Aethel', 'Raven', 'Stone', 'Bright', 'Storm', 'Gold', 'Wild', 'Deep', 'High', 'Amber', 'Dusk', 'Dawn', 'Dragon', 'Rune', 'Silver', 'Copper', 'Mist', 'Cloud', 'Thorn', 'Bramble', 'Nether', 'Sun', 'Moon', 'Star'];
const infixList = ['en', 'or', 'ar', 'ur', 'on', 'el', 'ia', 'is', 'an', 'al', 'in', 'ast', 'ath', 'um', 'us', 'over', 'under', 'wood', 'glen', 'stone', 'run', 'dale'];
const suffixList = ['gard', 'crest', 'haven', 'ford', 'wood', 'tooth', 'hold', 'fort', 'glen', 'dale', 'vale', 'keep', 'crag', 'cliff', 'shire', 'bridge', 'gate', 'reach', 'fall', 'spire', 'peak', 'rock', 'marsh', 'field', 'wall', 'port', 'bay'];

const rulerTitles = ['König', 'Königin', 'Großdruide', 'Erzmagier', 'Eiseneisler', 'Erzherzog', 'Kaiser', 'Kaiserin', 'Ratsvorsitzender', 'Schattenfürst', 'Häuptling', 'Hüter', 'Freigraf', 'Baron'];
const rulerFirstNames = ['Roderick', 'Elenwe', 'Thargor', 'Sylas', 'Cynthia', 'Malakor', 'Valerius', 'Althea', 'Garrick', 'Rowena', 'Balthazar', 'Isolde', 'Doran', 'Lyra', 'Kaelen', 'Vespera', 'Ignis', 'Freya'];
const rulerLastNames = ['Eisenfaust', 'Lichtbringer', 'Schattenläufer', 'Drachenblut', 'Sturmbringer', 'Mondweber', 'Eichenherz', 'Silberhaar', 'Goldbarren', 'Rauhreif', 'Nachtweber', 'Runenleser'];

const crestSymbols = ['Löwe', 'Adler', 'Drache', 'Einhorn', 'Eichel', 'Krone', 'Schwert', 'Schild', 'Stern', 'Mond', 'Sonne', 'Baum', 'Schlange', 'Greif', 'Wolf', 'Hammer', 'Kelch', 'Turm'];

const settlementNameParts = {
  village: ['Heim', 'Weiler', 'Dorf', 'Hütte', 'Ruh', 'Siedlung', 'Eck', 'Brunn', 'Bach'],
  town: ['Burg', 'Stadt', 'Markt', 'Hafen', 'Brücke', 'Tor', 'Wall', 'Furt', 'Berg'],
  capital: ['Thron', 'Feste', 'Krone', 'Palast', 'Sitz', 'Hort', 'Zitadelle'],
  castle: ['Wacht', 'Wehr', 'Kastell', 'Turm', 'Feste', 'Posten', 'Schanze'],
  dungeon: ['Gruft', 'Grab', 'Katakombe', 'Höhle', 'Mine', 'Kerker', 'Verlies', 'Schlund', 'Tiefe'],
  ruin: ['Asche', 'Zerfall', 'Trümmer', 'Schutt', 'Schatten', 'Überrest', 'Staub'],
  monster_lair: ['Nest', 'Bau', 'Lager', 'Rudel', 'Höhle', 'Sumpf', 'Kluft', 'Hügel'],
  magic_zone: ['Auge', 'Nexus', 'Kreis', 'Säule', 'Spalte', 'Wirbel', 'Quell', 'Altar']
};

export function generateWorldName(seed: string): string {
  const rand = new SeededRandom(seed);
  const p = rand.pick(prefixList);
  const s = rand.pick(suffixList);
  // 50% chance of infix
  if (rand.next() > 0.5) {
    const i = rand.pick(infixList);
    return `${p}${i}${s.toLowerCase()}`;
  }
  return `${p}${s.toLowerCase()}`;
}

export function generateKingdomDetails(seed: string, index: number) {
  const rand = new SeededRandom(seed + '_kingdom_' + index);
  
  const kingdomPrefix = ['Königreich', 'Archipel', 'Bündnis von', 'Erzherzogtum', 'Heiliges Reich', 'Fürstentum', 'Schattenreich', 'Waldläufer-Bund', 'Gilde der'];
  const kingdomAdjectives = ['Goldene', 'Eiserne', 'Uralte', 'Flüsternde', 'Erhabene', 'Verlorene', 'Heilige', 'Stürmische', 'Smaragdgrüne', 'Dunkle'];
  const kingdomNouns = ['Eldoria', 'Tarn', 'Gilead', 'Arandor', 'Theron', 'Oakhaven', 'Ashenfeld', 'Riven', 'Karak', 'Valoria'];
  
  let name = '';
  const style = rand.next();
  if (style < 0.3) {
    name = `${rand.pick(kingdomPrefix)} ${rand.pick(kingdomNouns)}`;
  } else if (style < 0.7) {
    name = `${rand.pick(kingdomAdjectives)}s ${rand.pick(kingdomPrefix).split(' ')[0]} ${rand.pick(kingdomNouns)}`;
  } else {
    name = `${rand.pick(kingdomPrefix)} ${rand.pick(kingdomAdjectives)}s`;
  }
  
  const rulerTitle = rand.pick(rulerTitles);
  const rulerName = `${rand.pick(rulerFirstNames)} ${rand.pick(rulerLastNames)}`;
  const ruler = `${rulerTitle} ${rulerName}`;
  
  const crest = rand.pick(crestSymbols);
  const capital = generateWorldName(seed + '_capital_' + index);
  
  const factionAdjs = ['Eiserne', 'Flüsternde', 'Goldene', 'Heilige', 'Rebellische', 'Schweigende'];
  const factionNouns = ['Hand', 'Vanguard', 'Kabal', 'Bruderschaft', 'Orden', 'Wacht', 'Krone', 'Schatten'];
  
  const factions = [
    `Die ${rand.pick(factionAdjs)} ${rand.pick(factionNouns)}`,
    `Die Bewahrer des ${rand.pick(['Uralten Runensteins', 'Grünen Hains', 'Goldenen Kelchs', 'Lichts'])}`
  ];

  const colors = [
    '#B23A48', // Crimson Red
    '#284B3F', // Forest Green
    '#1B263B', // Deep Blue
    '#D4AF37', // Gold Accent
    '#5C3D2E', // Brown Wood
    '#805A3B', // Copper
    '#4A3B32', // Dark Grey
    '#432C51', // Dark Violet
    '#1A5F7A', // Teal
    '#5F8D4E', // Olive
    '#D61C4E', // Coral Red
    '#4D96FF', // Light Blue
    '#FF6B6B', // Peach
    '#E8AA42', // Amber
    '#8E3200', // Rust
    '#4E6C50', // Moss
    '#393E46', // Charcoal
    '#A7D129'  // Bright Lime
  ];
  
  const color = colors[index % colors.length];

  const lores = [
    `${name} ist ein uraltes Reich, gegründet nach den Kriegen der ersten Epoche. Regiert von ${ruler}, stützt es seine Macht auf reichen Handel und kühne Diplomatie.`,
    `In den dichten Wäldern und verborgenen Tälern erstreckt sich ${name}. Unter der Führung von ${ruler} bewahren sie die Naturgeheimnisse und wehren Eindringlinge mit lautlosen Pfeilen ab.`,
    `Ein stolzes und wehrhaftes Land, geprägt von den steilen Klippen und tiefen Schluchten, auf denen es errichtet wurde. ${ruler} herrscht mit eiserner Hand über ein Volk von Schmieden und Kriegern.`,
    `Ein mystisches Reich, in dem Magie in der Luft liegt und schwebende Inseln die Landschaft zieren. Hier studiert ${ruler} mit den Gelehrten die Sterne und das Erbe der Alten.`
  ];
  const lore = rand.pick(lores);

  return { id: `k_${index}`, name, color, ruler, capital, crest, factions, lore };
}

export function generateSettlementName(seed: string, type: SettlementType): string {
  const rand = new SeededRandom(seed);
  const prefixes = ['Ober', 'Unter', 'Neu', 'Alt', 'Tief', 'Hoch', 'Gischt', 'Stein', 'Wald', 'Sonnen', 'Mond', 'Sturm', 'Finster', 'Heilig', 'Drachen'];
  const parts = (settlementNameParts as Record<SettlementType, string[]>)[type] || settlementNameParts.village;
  const suffix = rand.pick(parts) as string;
  
  if (rand.next() > 0.4) {
    const pref = rand.pick(prefixes);
    return `${pref}${suffix.toLowerCase()}`;
  }
  
  const root = generateWorldName(seed + '_root_settlement');
  return `${root}-${suffix}`;
}

export function generateQuest(seed: string, locationName: string, type: SettlementType): string {
  const rand = new SeededRandom(seed);
  const actions = {
    dungeon: ['Säubere die unheiligen Hallen von', 'Berge das verlorene Relikt aus', 'Finde das Tagebuch des verschollenen Abenteurers in', 'Banne das böse Ritual in den Tiefen von'],
    castle: ['Verteidige die Garnison von', 'Liefere eine geheime Nachricht an den Kommandanten von', 'Decke die Verschwörung im Inneren von', 'Befreie einen hochrangigen Gefangenen aus den Kerkern von'],
    ruin: ['Erforsche die eingestürzten Gewölbe von', 'Entschlüssele die uralten Wandinschriften in', 'Besiege das steinerne Monstrum, das in den Ruinen von', 'Suche nach dem Schatz der vergessenen Könige in'],
    monster_lair: ['Vernichte die Bestie, die ihr Nest nahe', 'Befreie die entführten Dorfbewohner aus dem Lager bei', 'Sammle seltene Kräuter, die nur im gefährlichen Territorium von', 'Beseitige den Unterschlupf der Banditen bei'],
    magic_zone: ['Untersuche die instabilen Magieströme nahe', 'Schließe das geöffnete Portal am', 'Sammle magische Kristalle aus dem schwebenden Feld bei', 'Beschütze die Magier bei ihrer rituellen Fokussierung am'],
    village: ['Hilf den Dorfbewohnern von', 'Finde die gestohlenen Nutztiere des Bauern nahe', 'Löse das Rätsel um den verfluchten Brunnen in', 'Eskortiere die Karawane sicher nach'],
    town: ['Ermittle im Diebstahl des Handelskontors in', 'Besorge wertvolle Waren für den Handwerker aus', 'Gewinne den Einfluss der lokalen Gildenführer in', 'Zerschlage das illegale Schmugglernetzwerk im Hafen von'],
    capital: ['Tritt vor den Thronrat in', 'Enthülle das Attentat auf den Regenten in', 'Finde den königlichen Spion, der Informationen aus', 'Gewinne das Vertrauen der Palastwache in'],
    bridge: ['Sichere den strategischen Übergang bei', 'Vertreibe die Brückentrolle unter der', 'Repariere die Befestigung an der', 'Bezahle oder umgehe den illegalen Zollposten auf der'],
    harbor: ['Sichere das Frachtschiff im Hafen von', 'Finde die Schmugglerkarte im Hafendistrikt von', 'Miete ein Schiff für eine gefährliche Überfahrt am Kai von', 'Rette den schiffbrüchigen Seemann aus dem Leuchtturm nahe']
  };

  const actionList = actions[type] || actions['village'];
  const action = rand.pick(actionList);
  
  const rewards = ['Goldbeutel', 'Runenverzierte Klinge', 'Seltener Heiltrank', 'Königlicher Erlass', 'Mystischer Edelstein', 'Dankbarkeit des Volkes'];
  const reward = rand.pick(rewards);
  
  return `${action} ${locationName}. Belohnung: ${reward}.`;
}

export function compileHexLore(hex: {
  col: number;
  row: number;
  biome: BiomeType;
  elevation: string;
  temperature: string;
  rainfall: string;
  population: number;
  resources: string[];
  settlement: { type: SettlementType; name: string } | null;
}, kingdomName: string | null): string {
  const biomeTranslations: { [key in BiomeType]: string } = {
    polar: 'Polareiswüste',
    tundra: 'Tundra',
    temperate_forest: 'Gemäßigter Wald',
    plains: 'Grasebene',
    mediterranean: 'Mediterrane Hügellandschaft',
    desert: 'Wüste',
    savanna: 'Savanne',
    rainforest: 'Regenwald',
    swamp: 'Sumpfland',
    volcanic: 'Vulkanisches Ödland',
    magical: 'Magische Zone',
    ocean: 'Tiefer Ozean',
    coast: 'Küstenlinie'
  };

  const elevationDesc = {
    water: 'im tiefen Wasser gelegen',
    flat: 'flaches Terrain',
    hills: 'sanfte, hügelige Hänge',
    mountain: 'rauhe Bergpässe',
    extreme: 'schwindelerregende, extreme Gipfel'
  };

  const biomeStr = biomeTranslations[hex.biome] || hex.biome;
  const elevStr = elevationDesc[hex.elevation as keyof typeof elevationDesc] || 'unbekanntes Gelände';
  
  let text = `Dieses Feld (${hex.col}, ${hex.row}) ist geprägt von ${biomeStr} und weist ${elevStr} auf. `;
  
  if (hex.temperature === 'cold') text += 'Das Klima ist bitterkalt und unbarmherzig. ';
  else if (hex.temperature === 'hot') text += 'Die Luft flimmert vor sengender Hitze. ';
  else text += 'Das Klima ist angenehm mild und ausgeglichen. ';

  if (hex.rainfall === 'dry') text += 'Es regnet hier so gut wie nie. ';
  else if (hex.rainfall === 'wet') text += 'Ständige Regenfälle und dichter Nebel prägen die Atmosphäre. ';

  if (kingdomName) {
    text += `Das Territorium gehört offiziell zum Reich von **${kingdomName}**. `;
  } else if (hex.biome !== 'ocean' && hex.biome !== 'coast') {
    text += 'Dies ist gesetzloses, wildes Grenzland, das von keiner Krone beansprucht wird. ';
  }

  if (hex.settlement) {
    const sTypeTrans: { [key in SettlementType]: string } = {
      village: 'ein bescheidenes Dorf',
      town: 'eine lebhafte Handelsstadt',
      capital: 'die prachtvolle Hauptstadt',
      castle: 'eine wehrhafte Burgfestung',
      dungeon: 'ein finsteres Gewölbe',
      bridge: 'eine strategische Brücke',
      harbor: 'ein geschäftiger Seehafen',
      magic_zone: 'ein leuchtender Magiezirkel',
      ruin: 'eine verfallene Ruinenstätte',
      monster_lair: 'ein gefürchteter Unterschlupf'
    };
    text += `Mitten in diesem Gebiet steht **${hex.settlement.name}**, ${sTypeTrans[hex.settlement.type]}. `;
  }

  if (hex.resources.length > 0) {
    const list = hex.resources.map(r => r.toUpperCase()).join(', ');
    text += `Lokale Vorkommen von **${list}** machen die Gegend wirtschaftlich oder magisch äußerst begehrt. `;
  }

  if (hex.population > 10000) {
    text += `Mit geschätzten ${hex.population.toLocaleString('de-DE')} Seelen herrscht hier reges Treiben. `;
  } else if (hex.population > 0) {
    text += `Vereinzelt haben sich hier etwa ${hex.population.toLocaleString('de-DE')} Siedler niedergelassen. `;
  } else if (hex.biome !== 'ocean') {
    text += 'Das Land ist unbewohnt und wild. ';
  }

  return text;
}
