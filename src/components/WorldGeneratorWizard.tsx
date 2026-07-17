/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { MapSettings, BiomeType } from '../types';
import { generateWorldName } from '../utils/generators';
import { Sparkles, ArrowRight, ArrowLeft, Dices, ChevronDown, ChevronUp, Compass, Settings, ShieldAlert } from 'lucide-react';

interface WorldGeneratorWizardProps {
  onGenerate: (settings: MapSettings) => void;
  onCancel: () => void;
}

const STEP_TITLES = [
  'Schöpfungsname & Seed',
  'Kartendimensionen',
  'Wasser-Verhältnis',
  'Geländehöhen',
  'Klima & Biome',
  'Temperaturen',
  'Feuchtigkeit',
  'Bewaldungsdichte',
  'Bevölkerungsdichte',
  'Fraktionen & Königreiche',
  'Fantasy-Einfluss'
];

const BIOMES_SELECTION: { value: BiomeType; label: string; desc: string }[] = [
  { value: 'polar', label: 'Polar/Eis', desc: 'Ewiges Eis und eisige Stürme' },
  { value: 'tundra', label: 'Tundra', desc: 'Karge Mooslandschaften und Frostboden' },
  { value: 'temperate_forest', label: 'Gemäßigter Wald', desc: 'Dichte Laub- und Nadelwälder' },
  { value: 'plains', label: 'Ebene / Steppe', desc: 'Weite Grasländer und Hügel' },
  { value: 'mediterranean', label: 'Mediterran', desc: 'Olivenbäume und sanfte Küstenhügel' },
  { value: 'desert', label: 'Sengende Wüste', desc: 'Wandende Sanddünen und Ruinen' },
  { value: 'savanna', label: 'Savanne', desc: 'Trockenes Grasland und seltene Akazien' },
  { value: 'rainforest', label: 'Regenwald', desc: 'Undurchdringlicher Dschungel und Flüsse' },
  { value: 'swamp', label: 'Sumpfland', desc: 'Nebelverhangene Moore und Alraunen' },
  { value: 'volcanic', label: 'Vulkanisch', desc: 'Fließende Lava und schwarze Basaltberge' },
  { value: 'magical', label: 'Arkane Zone', desc: 'Schwebende Kristalle und farbiger Nebel' }
];

export default function WorldGeneratorWizard({ onGenerate, onCancel }: WorldGeneratorWizardProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Core Wizard States (Steps 1 - 11)
  const [name, setName] = useState<string>(generateWorldName('init'));
  const [seed, setSeed] = useState<string>(Math.random().toString(36).substring(2, 9));
  
  const [size, setSize] = useState<'tiny' | 'small' | 'medium' | 'large' | 'huge' | 'gigantic' | 'continental' | 'custom'>('medium');
  const [layout, setLayout] = useState<'continents' | 'islands' | 'pangea' | 'lake'>('continents');
  const [customCols, setCustomCols] = useState(60);
  const [customRows, setCustomRows] = useState(45);

  const [waterPercentage, setWaterPercentage] = useState<number>(35); // 35% water (mostly land)
  
  const [elevation, setElevation] = useState<'flat' | 'hills' | 'mountain' | 'extreme'>('mountain');
  const [mountainRegions, setMountainRegions] = useState({
    north: true,
    south: false,
    east: false,
    west: false,
    random: false
  });

  const [climates, setClimates] = useState<BiomeType[]>([
    'polar', 'tundra', 'temperate_forest', 'plains', 'mediterranean', 'desert', 'savanna', 'rainforest', 'swamp'
  ]);

  const [temperature, setTemperature] = useState<'cold' | 'normal' | 'hot'>('normal');
  const [rainfall, setRainfall] = useState<'dry' | 'normal' | 'wet'>('normal');
  const [forestDensity, setForestDensity] = useState<number>(45);
  const [populationDensity, setPopulationDensity] = useState<'empty' | 'sparse' | 'normal' | 'dense' | 'megacities'>('normal');
  const [kingdomCount, setKingdomCount] = useState<number>(6);
  const [fantasyLevel, setFantasyLevel] = useState<'realistic' | 'low_fantasy' | 'fantasy' | 'high_fantasy' | 'epic_fantasy'>('high_fantasy');

  // Advanced Accordion State
  const [advanced, setAdvanced] = useState({
    volcanoCount: 3,
    canyonCount: 2,
    coastlineCurviness: 50,
    riverCount: 8,
    lakeCount: 4,
    swampPercentage: 15,
    islandChains: true,
    snowLevel: 75,
    resources: ['iron', 'gold', 'silver', 'coal', 'crystal', 'mana'],
    roadDensity: 50,
    dungeonCount: 5,
    ruinCount: 8,
    monsterCampCount: 12
  });

  // Roll Random Name
  const rollName = () => {
    const rolledSeed = Math.random().toString();
    setName(generateWorldName(rolledSeed));
  };

  // Roll Random Seed
  const rollSeed = () => {
    setSeed(Math.random().toString(36).substring(2, 9));
  };

  // Multiple Choice Biome Toggle
  const toggleClimate = (biome: BiomeType) => {
    setClimates(prev => 
      prev.includes(biome) ? prev.filter(b => b !== biome) : [...prev, biome]
    );
  };

  const handleNext = () => {
    if (currentStep < STEP_TITLES.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      // Trigger Finish Generate!
      onGenerate({
        name,
        seed,
        size,
        layout,
        customSize: { cols: customCols, rows: customRows },
        waterPercentage,
        elevation,
        mountainRegions,
        climates,
        temperature,
        rainfall,
        forestDensity,
        populationDensity,
        kingdomCount,
        fantasyLevel,
        advanced
      });
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto bg-[#0D1B2A]/80 backdrop-blur-2xl rounded-2xl overflow-hidden shadow-2xl border border-white/10 flex flex-col md:flex-row h-[550px] animate-fadeIn">
      {/* Left sidebar: Navigation Steps */}
      <div className="w-full md:w-64 bg-black/25 border-b md:border-b-0 md:border-r border-white/10 p-4 flex flex-col justify-between shrink-0">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Compass className="text-[#D4AF37] animate-spin-slow" size={20} />
            <span className="font-display font-semibold text-sm tracking-wider uppercase text-[#D4AF37]">Weltschmied</span>
          </div>
          <div className="hidden md:block space-y-1">
            {STEP_TITLES.map((title, idx) => {
              const active = idx === currentStep;
              const completed = idx < currentStep;
              return (
                <button
                  key={idx}
                  onClick={() => setCurrentStep(idx)}
                  className="w-full text-left py-1 px-2 rounded text-xs transition flex items-center gap-2 cursor-pointer"
                >
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-mono ${active ? 'bg-[#D4AF37] text-[#0D1B2A] font-bold' : completed ? 'bg-[#284B3F] text-[#F7F3E9]' : 'bg-white/5 text-[#F7F3E9]/30'}`}>
                    {idx + 1}
                  </span>
                  <span className={`${active ? 'text-[#D4AF37] font-semibold font-serif italic' : 'text-[#F7F3E9]/50 hover:text-[#F7F3E9]'}`}>
                    {title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Action Controls */}
        <div className="pt-4 border-t border-white/10 flex justify-between items-center text-[10px] text-[#F7F3E9]/40 font-mono">
          <span>HexForge v1.4</span>
          <button 
            onClick={onCancel}
            className="text-rose-400 hover:text-rose-300 transition cursor-pointer font-bold"
          >
            Abbrechen
          </button>
        </div>
      </div>

      {/* Main wizard control form content */}
      <div className="flex-1 bg-transparent p-6 flex flex-col justify-between overflow-y-auto">
        <div className="space-y-4">
          {/* Header */}
          <div>
            <span className="text-[10px] font-mono text-[#D4AF37]/65 uppercase tracking-widest">Schritt {currentStep + 1} von {STEP_TITLES.length}</span>
            <h2 className="text-xl font-display font-semibold text-[#D4AF37] tracking-tight">{STEP_TITLES[currentStep]}</h2>
          </div>

          {/* Form Content by step */}
          <div className="min-h-[220px] pt-2">
            {/* Step 1: Name and seed */}
            {currentStep === 0 && (
              <div className="space-y-4 max-w-md">
                <div className="space-y-1.5">
                  <label className="block text-xs font-mono text-[#F7F3E9]/80">Name der Welt (Eldoria, Valerius...)</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="flex-1 px-3 py-2 bg-[#0D1B2A] border border-white/10 rounded-lg text-[#F7F3E9] outline-none focus:border-[#D4AF37]/40 text-sm font-display font-medium"
                      placeholder="Weltname..."
                    />
                    <button
                      onClick={rollName}
                      className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[#D4AF37] transition cursor-pointer"
                      title="Zufälliger Name"
                    >
                      <Dices size={16} />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-mono text-[#F7F3E9]/80">Schöpfungs-Seed (Zufallsschlüssel)</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={seed}
                      onChange={(e) => setSeed(e.target.value)}
                      className="flex-1 px-3 py-2 bg-[#0D1B2A] border border-white/10 rounded-lg text-[#F7F3E9] outline-none focus:border-[#D4AF37]/40 text-sm font-mono"
                      placeholder="Seed..."
                    />
                    <button
                      onClick={rollSeed}
                      className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[#D4AF37] transition cursor-pointer"
                      title="Zufälliger Seed"
                    >
                      <Dices size={16} />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Sizing dimensions & Geological Layout */}
            {currentStep === 1 && (
              <div className="space-y-4 max-w-lg">
                <div>
                  <label className="block text-xs font-mono text-[#D4AF37] mb-1.5 uppercase tracking-wide">Karten-Dimensionen (Größe)</label>
                  <p className="text-[11px] text-[#F7F3E9]/60 leading-relaxed mb-2.5">Passe die Gitter-Größe deiner Weltkarte an. Kleinere Gitter eignen sich für Inseln, größere für gigantische, detaillierte Kontinente.</p>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['tiny', 'small', 'medium', 'large', 'huge', 'gigantic', 'continental'] as const).map(pSize => (
                      <button
                        key={pSize}
                        onClick={() => setSize(pSize)}
                        className={`py-1.5 px-2 rounded text-[11px] font-mono transition capitalize cursor-pointer border ${size === pSize ? 'bg-[#D4AF37]/10 border-[#D4AF37] text-[#D4AF37] font-bold' : 'bg-white/5 border-white/5 text-[#F7F3E9]/60 hover:bg-white/10'}`}
                      >
                        {pSize === 'tiny' ? 'Winzig (24x18)' 
                         : pSize === 'small' ? 'Klein (40x30)' 
                         : pSize === 'medium' ? 'Mittel (60x45)' 
                         : pSize === 'large' ? 'Groß (80x60)' 
                         : pSize === 'huge' ? 'Riesig (100x75)'
                         : pSize === 'gigantic' ? 'Gigantisch (150x110)'
                         : 'Kontinental (240x180)'}
                      </button>
                    ))}
                    <button
                      onClick={() => setSize('custom')}
                      className={`py-1.5 px-2 rounded text-[11px] font-mono transition capitalize cursor-pointer border ${size === 'custom' ? 'bg-[#D4AF37]/10 border-[#D4AF37] text-[#D4AF37] font-bold' : 'bg-white/5 border-white/5 text-[#F7F3E9]/60 hover:bg-white/10'}`}
                    >
                      Eigener Wert
                    </button>
                  </div>
                </div>

                {size === 'custom' && (
                  <div className="grid grid-cols-2 gap-4 p-2.5 rounded-lg bg-black/25 border border-white/5 animate-fadeIn">
                    <div>
                      <div className="flex justify-between text-[11px] text-[#F7F3E9]/75 mb-1">
                        <span>Spalten (Breite):</span>
                        <span className="text-[#D4AF37] font-mono font-bold">{customCols}</span>
                      </div>
                      <input 
                        type="range" 
                        min={10} 
                        max={300} 
                        value={customCols}
                        onChange={(e) => setCustomCols(parseInt(e.target.value))}
                        className="w-full accent-[#D4AF37] cursor-pointer" 
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-[#F7F3E9]/75 mb-1">
                        <span>Zeilen (Höhe):</span>
                        <span className="text-[#D4AF37] font-mono font-bold">{customRows}</span>
                      </div>
                      <input 
                        type="range" 
                        min={10} 
                        max={220} 
                        value={customRows}
                        onChange={(e) => setCustomRows(parseInt(e.target.value))}
                        className="w-full accent-[#D4AF37] cursor-pointer" 
                      />
                    </div>
                  </div>
                )}

                <div className="border-t border-white/10 pt-3">
                  <label className="block text-xs font-mono text-[#D4AF37] mb-1.5 uppercase tracking-wide">Geologisches Layout (Welt-Form)</label>
                  <p className="text-[11px] text-[#F7F3E9]/60 leading-relaxed mb-2.5">Wähle die tektonische Struktur deiner Welt. Bestimmt die Verteilung von Land und Ozeanen.</p>
                  
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'continents', name: '🌍 Kontinente', desc: 'Mehrere große, getrennte Landmassen.' },
                      { id: 'islands', name: '🏝️ Archipel', desc: 'Dutzende verstreute Inseln & Archipele.' },
                      { id: 'pangea', name: '🪐 Pangäa', desc: 'Ein gigantischer zentraler Superkontinent.' },
                      { id: 'lake', name: '🌀 Binnenmeer', desc: 'Landring um ein gewaltiges inneres Meer.' }
                    ].map(lay => (
                      <button
                        key={lay.id}
                        type="button"
                        onClick={() => setLayout(lay.id as any)}
                        className={`p-2 rounded-lg text-left transition border cursor-pointer ${layout === lay.id ? 'bg-[#D4AF37]/15 border-[#D4AF37] text-[#D4AF37]' : 'bg-white/5 border-white/5 text-[#F7F3E9]/80 hover:bg-white/10'}`}
                      >
                        <div className="font-semibold text-xs font-display">{lay.name}</div>
                        <div className="text-[10px] text-[#F7F3E9]/50 mt-0.5 leading-snug">{lay.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Water percentage */}
            {currentStep === 2 && (
              <div className="space-y-4 max-w-md">
                <p className="text-xs text-[#F7F3E9]/60 leading-relaxed">Verhältnis zwischen Landmassen und Wasser. Ein niedriger Wert erzeugt endlose Wüsten oder Ebenen, ein hoher Wert kleine Inselgruppen.</p>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-[#F7F3E9]/60">Landmassen ({100 - waterPercentage}%)</span>
                    <span className="text-sky-400">Meere ({waterPercentage}%)</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={waterPercentage}
                    onChange={(e) => setWaterPercentage(parseInt(e.target.value))}
                    className="w-full h-2 rounded bg-[#0D1B2A] accent-[#D4AF37]"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-[#F7F3E9]/40">
                    <span>Pangäa (0%)</span>
                    <span>Standard (35%)</span>
                    <span>Archipel (75%)</span>
                    <span>Ewiges Meer (100%)</span>
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Elevation & mountain regions */}
            {currentStep === 3 && (
              <div className="space-y-4 max-w-lg">
                <div className="space-y-1.5 max-w-md">
                  <label className="block text-xs font-mono text-slate-300">Gebirgstyp</label>
                  <select
                    value={elevation}
                    onChange={(e: any) => setElevation(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs bg-slate-850 border border-slate-700 rounded text-slate-200"
                  >
                    <option value="flat">Ebene & Weiden (Keine hohen Berge)</option>
                    <option value="hills">Mittelgebirge & Hügelland (Sanfte Hänge)</option>
                    <option value="mountain">Gebirgig (Klassische Alpengipfel)</option>
                    <option value="extreme">Extremes Hochland (Gletscher & Abgründe)</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-mono text-slate-300">Gebirgs-Massive festlegen (Mountain Regions)</label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {(['north', 'south', 'east', 'west', 'random'] as const).map(dir => (
                      <label 
                        key={dir} 
                        className={`flex items-center gap-1.5 p-2 rounded bg-slate-850/80 border text-xs cursor-pointer select-none transition ${mountainRegions[dir] ? 'border-amber-500 text-amber-400 bg-amber-500/5' : 'border-transparent text-slate-400 hover:border-slate-700'}`}
                      >
                        <input
                          type="checkbox"
                          checked={mountainRegions[dir]}
                          onChange={(e) => setMountainRegions(prev => ({ ...prev, [dir]: e.target.checked }))}
                          className="accent-amber-500 hidden"
                        />
                        <span className="capitalize">{dir === 'north' ? 'Norden' : dir === 'south' ? 'Süden' : dir === 'east' ? 'Osten' : dir === 'west' ? 'Westen' : 'Zufall'}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Step 5: Climate Selector */}
            {currentStep === 4 && (
              <div className="space-y-3">
                <p className="text-xs text-slate-400">Wähle aus, welche Klimazonen und Biome prozedural generiert werden dürfen.</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-[170px] overflow-y-auto pr-1">
                  {BIOMES_SELECTION.map(item => {
                    const active = climates.includes(item.value);
                    return (
                      <button
                        key={item.value}
                        onClick={() => toggleClimate(item.value)}
                        className={`p-2 rounded text-left border text-xs transition cursor-pointer flex flex-col justify-between ${active ? 'border-amber-500/60 bg-amber-500/10 text-amber-400 font-medium' : 'border-slate-800 bg-slate-850/40 text-slate-400 hover:border-slate-700'}`}
                      >
                        <span>{item.label}</span>
                        <span className="text-[9px] text-slate-500 mt-0.5 line-clamp-1">{item.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 6: Temperature */}
            {currentStep === 5 && (
              <div className="space-y-4 max-w-md">
                <p className="text-xs text-slate-400">Verändert die durchschnittlichen Welttemperaturen globales Eisvorkommen und sandige Wüsten.</p>
                <div className="flex gap-2">
                  {(['cold', 'normal', 'hot'] as const).map(temp => (
                    <button
                      key={temp}
                      onClick={() => setTemperature(temp)}
                      className={`flex-1 py-2.5 rounded text-xs font-mono transition border ${temperature === temp ? 'bg-amber-500/10 border-amber-500 text-amber-400 font-bold' : 'bg-slate-800 border-transparent text-slate-400 hover:bg-slate-750'}`}
                    >
                      {temp === 'cold' ? 'Arktisch (Kalt)' : temp === 'normal' ? 'Gemäßigt (Normal)' : 'Äquatorial (Sengend)'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 7: Rainfall */}
            {currentStep === 6 && (
              <div className="space-y-4 max-w-md">
                <p className="text-xs text-slate-400">Globale Feuchtigkeit. Bestimmt, ob sich dichte Dschungel und grüne Moore bilden oder trockene Savannenlandschaften.</p>
                <div className="flex gap-2">
                  {(['dry', 'normal', 'wet'] as const).map(rain => (
                    <button
                      key={rain}
                      onClick={() => setRainfall(rain)}
                      className={`flex-1 py-2.5 rounded text-xs font-mono transition border ${rainfall === rain ? 'bg-amber-500/10 border-amber-500 text-amber-400 font-bold' : 'bg-slate-800 border-transparent text-slate-400 hover:bg-slate-750'}`}
                    >
                      {rain === 'dry' ? 'Arid (Trocken)' : rain === 'normal' ? 'Feucht (Normal)' : 'Humid (Wasserschwer)'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 8: Forest density */}
            {currentStep === 7 && (
              <div className="space-y-4 max-w-md">
                <p className="text-xs text-slate-400">Gibt die Wahrscheinlichkeit an, mit der auf Landfeldern dichte Wälder, dicke Elbenhaine und Urwälder wachsen.</p>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-400">Waldreichtum</span>
                    <span className="text-emerald-400">{forestDensity}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={forestDensity}
                    onChange={(e) => setForestDensity(parseInt(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </div>
              </div>
            )}

            {/* Step 9: Population Density */}
            {currentStep === 8 && (
              <div className="space-y-4 max-w-md">
                <p className="text-xs text-slate-400">Verteilt dichte Ballungszentren, Dörfer und Städte über die bewohnbaren Hexagonfelder des Kontinents.</p>
                <select
                  value={populationDensity}
                  onChange={(e: any) => setPopulationDensity(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs bg-slate-850 border border-slate-700 rounded text-slate-200 outline-none cursor-pointer"
                >
                  <option value="empty">Menschenleere Natur (Keine Siedlungen)</option>
                  <option value="sparse">Grenzland (Einige versprengte Dörfer)</option>
                  <option value="normal">Besiedelt (Gutes Gleichgewicht von Dörfern & Städten)</option>
                  <option value="dense">Königreiche (Viele rege Siedlungen)</option>
                  <option value="megacities">Ballungszentren (Große Hauptstädte und Metropolen)</option>
                </select>
              </div>
            )}

            {/* Step 10: Kingdom count */}
            {currentStep === 9 && (
              <div className="space-y-4 max-w-md">
                <p className="text-xs text-slate-400">Die Anzahl rivalisierender Herrschaftsgebiete, die eigene Grenzen ziehen und eigene Wappen führen.</p>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-400">Machtfraktionen</span>
                    <span className="text-amber-500 font-bold">{kingdomCount} Königreiche</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={16}
                    value={kingdomCount}
                    onChange={(e) => setKingdomCount(parseInt(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                    <span>Einzelherrschaft (1)</span>
                    <span>Kleinstaaten (8)</span>
                    <span>Fraktionskrieg (16)</span>
                  </div>
                </div>
              </div>
            )}

            {/* Step 11: Fantasy Level */}
            {currentStep === 10 && (
              <div className="space-y-4 max-w-md">
                <p className="text-xs text-slate-400">Bestimmt den Einfluss von Magie, Drachenhöhlen, schwimmenden Himmelsinseln und leuchtenden Zauberzonen.</p>
                <select
                  value={fantasyLevel}
                  onChange={(e: any) => setFantasyLevel(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs bg-slate-850 border border-slate-700 rounded text-slate-200 outline-none cursor-pointer"
                >
                  <option value="realistic">Realistisch (Rein physische Geographie)</option>
                  <option value="low_fantasy">Low Fantasy (Sehr seltene Ruinen & Zauber)</option>
                  <option value="fantasy">Standard RPG Fantasy (Ausgewogene Abenteuerelemente)</option>
                  <option value="high_fantasy">High Fantasy (Sichtbare magische Einflüsse & Dungeons)</option>
                  <option value="epic_fantasy">Epic Fantasy (Schwebende Riffe, Portale & Weltenbrand)</option>
                </select>
              </div>
            )}
          </div>

          {/* Advanced Settings Accordion */}
          <div className="border-t border-white/10 pt-3">
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-1.5 text-xs font-mono text-[#D4AF37] hover:brightness-110 transition cursor-pointer"
            >
              <Settings size={12} />
              <span>Erweiterte Generierungsparameter</span>
              {showAdvanced ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>

            {showAdvanced && (
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-lg bg-black/25 border border-white/10 text-[11px] animate-fadeIn max-h-[140px] overflow-y-auto">
                <div className="space-y-1">
                  <span className="text-[#F7F3E9]/60 block">Fluss-Quellen (River Count)</span>
                  <input
                    type="number"
                    value={advanced.riverCount}
                    onChange={(e) => setAdvanced(prev => ({ ...prev, riverCount: Math.max(0, parseInt(e.target.value) || 0) }))}
                    className="w-full bg-[#0D1B2A] border border-white/10 px-2 py-1 rounded text-[#F7F3E9]/90 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[#F7F3E9]/60 block">Dungeon-Dichte (Dungeons)</span>
                  <input
                    type="number"
                    value={advanced.dungeonCount}
                    onChange={(e) => setAdvanced(prev => ({ ...prev, dungeonCount: Math.max(0, parseInt(e.target.value) || 0) }))}
                    className="w-full bg-[#0D1B2A] border border-white/10 px-2 py-1 rounded text-[#F7F3E9]/90 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[#F7F3E9]/60 block">Ruinen (Ruin Count)</span>
                  <input
                    type="number"
                    value={advanced.ruinCount}
                    onChange={(e) => setAdvanced(prev => ({ ...prev, ruinCount: Math.max(0, parseInt(e.target.value) || 0) }))}
                    className="w-full bg-[#0D1B2A] border border-white/10 px-2 py-1 rounded text-[#F7F3E9]/90 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[#F7F3E9]/60 block">Monsterlager (Camps)</span>
                  <input
                    type="number"
                    value={advanced.monsterCampCount}
                    onChange={(e) => setAdvanced(prev => ({ ...prev, monsterCampCount: Math.max(0, parseInt(e.target.value) || 0) }))}
                    className="w-full bg-[#0D1B2A] border border-white/10 px-2 py-1 rounded text-[#F7F3E9]/90 outline-none"
                  />
                </div>
                <div className="space-y-1 col-span-2">
                  <span className="text-[#F7F3E9]/50 block">Generierte Erzvorkommen</span>
                  <span className="text-[10px] text-[#F7F3E9]/40 font-mono">EISEN, GOLD, SILBER, COAL, CRYSTAL, MANA</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom controls */}
        <div className="flex justify-between items-center pt-4 border-t border-white/10">
          <button
            onClick={handleBack}
            disabled={currentStep === 0}
            className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[#F7F3E9]/80 text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-30 disabled:hover:bg-white/5 cursor-pointer"
          >
            <ArrowLeft size={14} />
            Zurück
          </button>

          {currentStep === STEP_TITLES.length - 1 ? (
            <button
              onClick={handleNext}
              className="px-6 py-2.5 rounded-lg bg-[#D4AF37] text-[#0D1B2A] text-xs font-bold tracking-wide uppercase flex items-center gap-1.5 transition-all hover:brightness-110 shadow-[0_0_15px_rgba(212,175,55,0.3)] cursor-pointer"
            >
              <Sparkles size={14} />
              WELT SCHMIEDEN
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="px-5 py-2 rounded-lg bg-[#D4AF37] text-[#0D1B2A] text-xs font-bold tracking-wide flex items-center gap-1.5 transition-all hover:brightness-110 shadow-[0_0_15px_rgba(212,175,55,0.2)] cursor-pointer"
            >
              Weiter
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
