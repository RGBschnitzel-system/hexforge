/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Hex, MapData, BiomeType, ElevationType, SettlementType, Settlement, Kingdom } from '../types';
import { MapPin, Skull, Shield, Users, Coins, FileText, Sparkles, Plus, Trash2, HelpCircle } from 'lucide-react';

interface HexEditorPanelProps {
  selectedHex: Hex;
  mapData: MapData;
  onUpdateHex: (updatedHex: Hex) => void;
  onGenerateAiLore: (hex: Hex) => Promise<void>;
  onGenerateAiQuest: (hex: Hex) => Promise<void>;
  aiLoading: boolean;
}

const BIOMES: { value: BiomeType; label: string }[] = [
  { value: 'polar', label: 'Polareis' },
  { value: 'tundra', label: 'Tundra' },
  { value: 'temperate_forest', label: 'Gemäßigter Wald' },
  { value: 'plains', label: 'Ebene / Grasland' },
  { value: 'mediterranean', label: 'Mediterrane Hügel' },
  { value: 'desert', label: 'Wüste' },
  { value: 'savanna', label: 'Savanne' },
  { value: 'rainforest', label: 'Regenwald' },
  { value: 'swamp', label: 'Sumpfland' },
  { value: 'volcanic', label: 'Vulkanisches Ödland' },
  { value: 'magical', label: 'Magischer Wald' },
  { value: 'ocean', label: 'Ozean (Tiefwasser)' },
  { value: 'coast', label: 'Küstenmeer (Flachwasser)' }
];

const ELEVATIONS: { value: ElevationType; label: string }[] = [
  { value: 'water', label: 'Meeresspiegel' },
  { value: 'flat', label: 'Flachland' },
  { value: 'hills', label: 'Hügelland' },
  { value: 'mountain', label: 'Gebirge' },
  { value: 'extreme', label: 'Extreme Klippen' }
];

const SETTLEMENTS: { value: SettlementType; label: string }[] = [
  { value: 'village', label: 'Dorf' },
  { value: 'town', label: 'Handelsstadt' },
  { value: 'capital', label: 'Hauptstadt' },
  { value: 'castle', label: 'Ritterburg' },
  { value: 'dungeon', label: 'Verlies / Höhlensystem' },
  { value: 'bridge', label: 'Zollbrücke' },
  { value: 'harbor', label: 'Seehafen' },
  { value: 'magic_zone', label: 'Arkane Zone' },
  { value: 'ruin', label: 'Alte Ruine' },
  { value: 'monster_lair', label: 'Monstertruthahn' }
];

const RESOURCES = ['iron', 'gold', 'silver', 'coal', 'crystal', 'mana', 'wood', 'fish', 'pearls', 'wheat'];

export default function HexEditorPanel({
  selectedHex,
  mapData,
  onUpdateHex,
  onGenerateAiLore,
  onGenerateAiQuest,
  aiLoading
}: HexEditorPanelProps) {
  // Local state for editing form
  const [biome, setBiome] = useState<BiomeType>(selectedHex.biome);
  const [elevation, setElevation] = useState<ElevationType>(selectedHex.elevation);
  const [kingdomId, setKingdomId] = useState<string | null>(selectedHex.kingdomId);
  const [dangerLevel, setDangerLevel] = useState<number>(selectedHex.dangerLevel);
  const [population, setPopulation] = useState<number>(selectedHex.population);
  const [customNotes, setCustomNotes] = useState<string>(selectedHex.customNotes);
  const [road, setRoad] = useState<boolean>(selectedHex.road);
  const [river, setRiver] = useState<boolean>(selectedHex.river);

  // Settlement sub-form
  const [hasSettlement, setHasSettlement] = useState<boolean>(!!selectedHex.settlement);
  const [settlementType, setSettlementType] = useState<SettlementType>(selectedHex.settlement?.type || 'village');
  const [settlementName, setSettlementName] = useState<string>(selectedHex.settlement?.name || '');

  // Resources set
  const [selectedResources, setSelectedResources] = useState<string[]>(selectedHex.resources);

  // Sync state with selected hex
  useEffect(() => {
    setBiome(selectedHex.biome);
    setElevation(selectedHex.elevation);
    setKingdomId(selectedHex.kingdomId);
    setDangerLevel(selectedHex.dangerLevel);
    setPopulation(selectedHex.population);
    setCustomNotes(selectedHex.customNotes);
    setRoad(selectedHex.road);
    setRiver(selectedHex.river);
    setHasSettlement(!!selectedHex.settlement);
    setSettlementType(selectedHex.settlement?.type || 'village');
    setSettlementName(selectedHex.settlement?.name || '');
    setSelectedResources(selectedHex.resources);
  }, [selectedHex]);

  // Handle Save
  const handleSave = () => {
    const settlement: Settlement | null = hasSettlement 
      ? { type: settlementType, name: settlementName || 'Unbenannter Ort' }
      : null;

    onUpdateHex({
      ...selectedHex,
      biome,
      elevation,
      kingdomId,
      dangerLevel,
      population,
      customNotes,
      road,
      river,
      settlement,
      resources: selectedResources
    });
  };

  const toggleResource = (resName: string) => {
    setSelectedResources(prev => 
      prev.includes(resName) ? prev.filter(r => r !== resName) : [...prev, resName]
    );
  };

  const selectedKingdom = mapData.kingdoms.find(k => k.id === kingdomId);

  return (
    <div className="w-full h-full flex flex-col bg-transparent text-[#F7F3E9] overflow-y-auto">
      {/* Header */}
      <div className="p-4 border-b border-white/10 bg-black/20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin size={18} className="text-[#D4AF37]" />
          <div>
            <h3 className="font-display font-medium text-[#D4AF37] text-sm">Feld-Inspektor</h3>
            <p className="text-[10px] font-mono text-[#F7F3E9]/40">Koordinaten: {selectedHex.col}, {selectedHex.row}</p>
          </div>
        </div>
        <button 
          onClick={handleSave}
          className="px-3.5 py-1.5 rounded-lg bg-[#D4AF37] hover:brightness-110 text-[#0D1B2A] text-xs font-bold tracking-wide transition duration-150 cursor-pointer shadow-[0_0_10px_rgba(212,175,55,0.2)]"
        >
          Sichern
        </button>
      </div>

      {/* Editor Fields */}
      <div className="flex-1 p-4 space-y-5">
        {/* Terrain & Biome */}
        <div className="space-y-3">
          <h4 className="text-[11px] font-mono tracking-wider text-[#D4AF37] uppercase">Gelände</h4>
          
          <div>
            <label className="block text-[11px] text-[#F7F3E9]/60 mb-1">Biome</label>
            <select
              value={biome}
              onChange={(e) => setBiome(e.target.value as BiomeType)}
              className="w-full px-2 py-1.5 text-xs bg-[#0D1B2A] border border-white/10 rounded text-[#F7F3E9]/90 focus:border-[#D4AF37]/50 outline-none cursor-pointer"
            >
              {BIOMES.map(b => (
                <option key={b.value} value={b.value}>{b.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-[#F7F3E9]/60 mb-1">Höhenlage (Elevation)</label>
            <select
              value={elevation}
              onChange={(e) => setElevation(e.target.value as ElevationType)}
              className="w-full px-2 py-1.5 text-xs bg-[#0D1B2A] border border-white/10 rounded text-[#F7F3E9]/90 focus:border-[#D4AF37]/50 outline-none cursor-pointer"
            >
              {ELEVATIONS.map(e => (
                <option key={e.value} value={e.value}>{e.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Politics */}
        <div className="space-y-3">
          <h4 className="text-[11px] font-mono tracking-wider text-[#D4AF37] uppercase">Herrschaftsbereich</h4>
          <div>
            <label className="block text-[11px] text-[#F7F3E9]/60 mb-1">Königreich / Fraktion</label>
            <select
              value={kingdomId || ''}
              onChange={(e) => setKingdomId(e.target.value ? e.target.value : null)}
              className="w-full px-2 py-1.5 text-xs bg-[#0D1B2A] border border-white/10 rounded text-[#F7F3E9]/90 focus:border-[#D4AF37]/50 outline-none cursor-pointer"
            >
              <option value="">-- Wildnis (Unbeansprucht) --</option>
              {mapData.kingdoms.map(k => (
                <option key={k.id} value={k.id}>{k.name}</option>
              ))}
            </select>
            {selectedKingdom && (
              <div className="mt-1.5 flex items-center gap-2 px-2 py-1 bg-black/20 rounded border border-white/10">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: selectedKingdom.color }} />
                <span className="text-[10px] text-[#F7F3E9]/80">Regent: {selectedKingdom.ruler}</span>
              </div>
            )}
          </div>
        </div>

        {/* Features checkbox toggles */}
        <div className="flex gap-4">
          <label className="flex items-center gap-1.5 text-xs cursor-pointer select-none">
            <input 
              type="checkbox" 
              checked={road} 
              onChange={(e) => setRoad(e.target.checked)}
              className="accent-[#D4AF37] rounded" 
            />
            <span className="text-[#F7F3E9]/80">Straße</span>
          </label>
          <label className="flex items-center gap-1.5 text-xs cursor-pointer select-none">
            <input 
              type="checkbox" 
              checked={river} 
              onChange={(e) => setRiver(e.target.checked)}
              className="accent-[#D4AF37] rounded" 
            />
            <span className="text-[#F7F3E9]/80">Fluss</span>
          </label>
        </div>

        {/* Settlement Subform */}
        <div className="p-3 rounded bg-[#0D1B2A] border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#F7F3E9]/90 flex items-center gap-1">
              <Shield size={14} className="text-[#D4AF37]" /> Siedlung / Point of Interest
            </span>
            <input 
              type="checkbox" 
              checked={hasSettlement}
              onChange={(e) => setHasSettlement(e.target.checked)}
              className="accent-[#D4AF37] cursor-pointer"
            />
          </div>

          {hasSettlement && (
            <div className="space-y-2.5 pt-1 border-t border-white/5 animate-fadeIn">
              <div>
                <label className="block text-[10px] text-[#F7F3E9]/50 mb-1">Typ</label>
                <select
                  value={settlementType}
                  onChange={(e) => setSettlementType(e.target.value as SettlementType)}
                  className="w-full px-2 py-1 text-xs bg-[#0D1B2A] border border-white/10 rounded text-[#F7F3E9]/90 outline-none"
                >
                  {SETTLEMENTS.map(s => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-[#F7F3E9]/50 mb-1">Name</label>
                <input
                  type="text"
                  value={settlementName}
                  onChange={(e) => setSettlementName(e.target.value)}
                  placeholder="Ortsname eingeben..."
                  className="w-full px-2 py-1 text-xs bg-[#0D1B2A] border border-white/10 rounded text-[#F7F3E9]/90 outline-none focus:border-[#D4AF37]/40"
                />
              </div>
            </div>
          )}
        </div>

        {/* Stats: Danger level, Population */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] text-[#F7F3E9]/60 mb-1 flex items-center gap-0.5">
              <Skull size={11} className="text-red-400" /> Gefahr (1-5)
            </label>
            <input 
              type="number" 
              min={1} 
              max={5} 
              value={dangerLevel}
              onChange={(e) => setDangerLevel(parseInt(e.target.value) || 1)}
              className="w-full px-2 py-1 text-xs bg-[#0D1B2A] border border-white/10 rounded text-[#F7F3E9]/90 outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#F7F3E9]/60 mb-1 flex items-center gap-0.5">
              <Users size={11} className="text-sky-400" /> Bevölkerung
            </label>
            <input 
              type="number" 
              min={0} 
              value={population}
              onChange={(e) => setPopulation(parseInt(e.target.value) || 0)}
              className="w-full px-2 py-1 text-xs bg-[#0D1B2A] border border-white/10 rounded text-[#F7F3E9]/90 outline-none"
            />
          </div>
        </div>

        {/* Resources scattering */}
        <div className="space-y-2">
          <label className="block text-[11px] text-[#F7F3E9]/60 flex items-center gap-0.5">
            <Coins size={12} className="text-[#D4AF37]" /> Rohstoffe & Vorkommen
          </label>
          <div className="flex flex-wrap gap-1.5">
            {RESOURCES.map(r => {
              const active = selectedResources.includes(r);
              return (
                <button
                  key={r}
                  onClick={() => toggleResource(r)}
                  className={`px-2.5 py-1 text-[10px] font-mono rounded cursor-pointer transition border ${active ? 'bg-[#D4AF37]/20 text-[#D4AF37] border-[#D4AF37]/30' : 'bg-white/5 text-[#F7F3E9]/60 border-white/5 hover:bg-white/10'}`}
                >
                  {r.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-[11px] text-[#F7F3E9]/60 mb-1 flex items-center gap-0.5">
            <FileText size={12} className="text-slate-300" /> Abenteuer-Notizen
          </label>
          <textarea
            value={customNotes}
            onChange={(e) => setCustomNotes(e.target.value)}
            placeholder="Schreibe Notizen für deine Kampagne (NPCs, Beute, Gerüchte)..."
            className="w-full h-20 p-2 text-xs bg-[#0D1B2A] border border-white/10 rounded text-[#F7F3E9]/90 outline-none focus:border-[#D4AF37]/40 resize-none font-sans"
          />
        </div>

        {/* AI Generator Integration */}
        <div className="pt-4 border-t border-white/10 space-y-2">
          <div className="flex items-center gap-1">
            <Sparkles size={14} className="text-[#D4AF37] animate-pulse" />
            <h5 className="text-[11px] font-mono tracking-wider text-[#D4AF37] uppercase font-serif italic text-xs">HexForge AI-Assistent</h5>
          </div>
          <p className="text-[10px] text-[#F7F3E9]/60 leading-relaxed">Generiere augenblicklich epische Rollenspiel-Lore oder eine schwere Quest für dieses Feld via Gemini KI.</p>
          
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={() => onGenerateAiLore(selectedHex)}
              disabled={aiLoading}
              className="px-2 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-[#F7F3E9]/90 border border-white/10 text-xs font-semibold flex items-center justify-center gap-1 transition disabled:opacity-40 cursor-pointer"
            >
              <Sparkles size={12} className="text-[#D4AF37]" /> Lore Generieren
            </button>
            <button
              onClick={() => onGenerateAiQuest(selectedHex)}
              disabled={aiLoading || !hasSettlement}
              className="px-2 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-[#F7F3E9]/90 border border-white/10 text-xs font-semibold flex items-center justify-center gap-1 transition disabled:opacity-40 cursor-pointer"
              title={!hasSettlement ? 'Benötigt eine Siedlung auf diesem Feld' : ''}
            >
              <FileText size={12} className="text-sky-400" /> Quest Generieren
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
