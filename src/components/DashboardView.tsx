/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { MapData, Hex, BrushSettings, PaintToolType, BiomeType, ElevationType, SettlementType, MapSettings } from '../types';
import HexMap from './HexMap';
import HexEditorPanel from './HexEditorPanel';
import { 
  Paintbrush, MapPin, Sparkles, Download, ArrowUpRight, 
  Trash2, ShieldAlert, CheckCircle2, ChevronRight, HelpCircle 
} from 'lucide-react';

interface DashboardViewProps {
  mapData: MapData;
  onUpdateMap: (updater: (prev: MapData) => MapData) => void;
  onOpenGenerator: () => void;
  onGenerateAiLore: (hex: Hex) => Promise<void>;
  onGenerateAiQuest: (hex: Hex) => Promise<void>;
  aiLoading: boolean;
  selectedHex: Hex | null;
  onSelectHex: (hex: Hex | null) => void;
}

const BIOMES: { value: BiomeType; label: string; color: string }[] = [
  { value: 'polar', label: 'Eiswüste', color: '#F1F5F9' },
  { value: 'tundra', label: 'Tundra', color: '#CBD5E1' },
  { value: 'temperate_forest', label: 'Gemäßigter Wald', color: '#3A5F43' },
  { value: 'plains', label: 'Grasland', color: '#88A070' },
  { value: 'mediterranean', label: 'Hügelland', color: '#A9BA9D' },
  { value: 'desert', label: 'Wüste', color: '#E9C46A' },
  { value: 'savanna', label: 'Savanne', color: '#DDA15E' },
  { value: 'rainforest', label: 'Regenwald', color: '#1E4620' },
  { value: 'swamp', label: 'Sumpf', color: '#4F5D2F' },
  { value: 'volcanic', label: 'Vulkanland', color: '#2C3539' },
  { value: 'magical', label: 'Magischer Wald', color: '#3F37C9' },
  { value: 'ocean', label: 'Tiefsee', color: '#1B4965' },
  { value: 'coast', color: '#62B6CB', label: 'Flachwasser' }
];

const SETTLEMENTS: { value: SettlementType; label: string }[] = [
  { value: 'village', label: 'Cottage / Dorf' },
  { value: 'town', label: 'Handelsstadt' },
  { value: 'capital', label: 'Hauptstadt' },
  { value: 'castle', label: 'Ritterburg' },
  { value: 'dungeon', label: 'Verlies / Höhle' },
  { value: 'magic_zone', label: 'Arkaner Altar' },
  { value: 'ruin', label: 'Trümmer / Ruine' },
  { value: 'monster_lair', label: 'Kriegslager' }
];

export default function DashboardView({
  mapData,
  onUpdateMap,
  onOpenGenerator,
  onGenerateAiLore,
  onGenerateAiQuest,
  aiLoading,
  selectedHex,
  onSelectHex
}: DashboardViewProps) {
  // Brush config state
  const [activeTab, setActiveTab] = useState<'paint' | 'inspect'>('paint');
  const [tool, setTool] = useState<PaintToolType>('select');
  const [radius, setRadius] = useState<number>(1);
  const [selectedBiome, setSelectedBiome] = useState<BiomeType>('temperate_forest');
  const [selectedElevation, setSelectedElevation] = useState<ElevationType>('flat');
  const [selectedKingdomId, setSelectedKingdomId] = useState<string | null>(null);
  const [selectedSettlementType, setSelectedSettlementType] = useState<SettlementType>('village');
  const [selectedSettlementName, setSelectedSettlementName] = useState<string>('');

  // Notification feedback
  const [notification, setNotification] = useState<string | null>(null);

  // Sync tab with clicked hex: Auto-open inspector if hex clicked!
  useEffect(() => {
    if (selectedHex) {
      setActiveTab('inspect');
    }
  }, [selectedHex]);

  const showFeedback = (text: string) => {
    setNotification(text);
    setTimeout(() => setNotification(null), 3000);
  };

  // 1. Export as JSON map data structure (backup & loadable)
  const exportAsJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(mapData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${mapData.name.toLowerCase().replace(/\s+/g, '_')}_map_save.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showFeedback('JSON Schöpfungsdaten erfolgreich heruntergeladen!');
  };

  // 2. Export as Foundry VTT format (formatted with dimensions, grid, cell notes)
  const exportAsFoundryVtt = () => {
    const vttData = {
      name: mapData.name,
      width: mapData.cols * 150,
      height: mapData.rows * 130,
      grid: 150,
      gridType: 2, // Hexagonal odd-r column
      scene: {
        journal: mapData.name + ' Chroniken',
        notes: Object.values(mapData.hexes)
          .filter(h => h.settlement || h.customNotes)
          .map(h => ({
            label: h.settlement?.name || `Koordinaten ${h.col},${h.row}`,
            text: h.customNotes || `${h.settlement?.type} im Biom ${h.biome}.`,
            x: h.col * 150 + 75,
            y: h.row * 130 + 65
          }))
      },
      hexes: Object.values(mapData.hexes).map(h => ({
        col: h.col,
        row: h.row,
        biome: h.biome,
        elevation: h.elevation,
        dangerLevel: h.dangerLevel,
        hasSettlement: !!h.settlement,
        settlementName: h.settlement?.name || ''
      }))
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(vttData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${mapData.name.toLowerCase().replace(/\s+/g, '_')}_foundryvtt.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showFeedback('Foundry VTT Gitter-Szenario exportiert!');
  };

  // 3. Export as RPG Campaign Lore Outline PDF/Text file
  const exportAsLoreTxt = () => {
    let text = `========================================================\n`;
    text += `       CHRONIKEN & WELTENBÜCHER VON ${mapData.name.toUpperCase()}\n`;
    text += `========================================================\n\n`;
    text += `Seed: ${mapData.seed}\n`;
    text += `Dimensionen: ${mapData.cols} Spalten x ${mapData.rows} Zeilen\n`;
    text += `Klassifizierung: ${mapData.fantasyLevel.toUpperCase()}\n\n`;
    text += `--------------------------------------------------------\n`;
    text += `1. KÖNIGREICHE & FRAKTIONEN\n`;
    text += `--------------------------------------------------------\n`;
    mapData.kingdoms.forEach((k, idx) => {
      text += `[#${idx+1}] ${k.name}\n`;
      text += `    Regent: ${k.ruler}\n`;
      text += `    Wappen: ${k.crest}\n`;
      text += `    Einfluss: ${k.factions?.join(', ') || 'Keiner'}\n`;
      text += `    Hintergrund: ${k.lore}\n\n`;
    });
    text += `--------------------------------------------------------\n`;
    text += `2. ENTDECKTE SEHENSWÜRDIGKEITEN & CAMPAIGN MAP\n`;
    text += `--------------------------------------------------------\n`;
    Object.values(mapData.hexes)
      .filter(h => h.settlement)
      .forEach(h => {
        text += `• ${h.settlement?.name} (${h.settlement?.type.toUpperCase()})\n`;
        text += `    Lage: Spalte ${h.col}, Zeile ${h.row} (${h.biome.toUpperCase()})\n`;
        text += `    Gefahrenstufe: ${h.dangerLevel}/5 | Bevölkerung: ${h.population}\n`;
        if (h.customNotes) {
          text += `    Spielleiter-Notizen: ${h.customNotes}\n`;
        }
        text += `\n`;
      });

    const dataStr = 'data:text/plain;charset=utf-8,' + encodeURIComponent(text);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${mapData.name.toLowerCase().replace(/\s+/g, '_')}_campaign_lore.txt`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showFeedback('Spielleiter Kampagnenbuch heruntergeladen!');
  };

  // Bundle active brush settings
  const brushSettings: BrushSettings = {
    tool,
    radius,
    selectedBiome,
    selectedElevation,
    selectedKingdomId,
    selectedSettlementType,
    selectedSettlementName,
    rectSelection: false
  };

  // Handle single cell manual save in EditorPanel
  const handleUpdateHex = (updatedHex: Hex) => {
    onUpdateMap((prev) => {
      const nextHexes = { ...prev.hexes, [updatedHex.id]: updatedHex };
      return {
        ...prev,
        hexes: nextHexes,
        updatedAt: new Date().toISOString()
      };
    });
    onSelectHex(updatedHex);
    showFeedback(`Hex-Feld ${updatedHex.col},${updatedHex.row} aktualisiert!`);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a121d] text-[#F7F3E9] overflow-hidden relative font-sans">
      
      {/* Top Bar Dashboard Controller */}
      <div className="h-16 border-b border-white/10 bg-[#0D1B2A]/85 backdrop-blur-md px-5 flex items-center justify-between shrink-0 z-10">
        <div className="flex items-center gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#F7F3E9] font-display flex items-center gap-1.5">
              <span>{mapData.name}</span>
            </h2>
            <p className="text-[10px] font-mono text-[#F7F3E9]/50">Seed: <span className="text-[#D4AF37] font-bold">{mapData.seed}</span> • Gitter: {mapData.cols}x{mapData.rows} • Fantasy: <span className="text-[#D4AF37] font-medium capitalize">{mapData.fantasyLevel.replace('_', ' ')}</span></p>
          </div>
        </div>

        {/* Buttons / Export Hub */}
        <div className="flex items-center gap-2">
          {/* Export Toggles dropdown */}
          <div className="flex items-center p-1 rounded-lg bg-black/20 border border-white/10 backdrop-blur-sm">
            <button 
              onClick={exportAsJson}
              className="px-2 py-1.5 text-[10px] font-mono text-[#F7F3E9]/85 hover:text-[#D4AF37] rounded hover:bg-white/5 transition flex items-center gap-1 cursor-pointer"
            >
              <Download size={11} /> Save JSON
            </button>
            <button 
              onClick={exportAsFoundryVtt}
              className="px-2 py-1.5 text-[10px] font-mono text-[#F7F3E9]/85 hover:text-[#D4AF37] rounded hover:bg-white/5 transition flex items-center gap-1 cursor-pointer"
            >
              <ArrowUpRight size={11} /> FoundryVTT
            </button>
            <button 
              onClick={exportAsLoreTxt}
              className="px-2 py-1.5 text-[10px] font-mono text-[#F7F3E9]/85 hover:text-[#D4AF37] rounded hover:bg-white/5 transition flex items-center gap-1 cursor-pointer"
            >
              <Sparkles size={11} /> Campaign Lore
            </button>
          </div>

          <button
            onClick={onOpenGenerator}
            className="px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0D1B2A] text-xs font-bold tracking-wide transition-all hover:brightness-110 shadow-[0_0_15px_rgba(212,175,55,0.3)] cursor-pointer flex items-center gap-1.5"
          >
            <Sparkles size={12} /> Neu Generieren
          </button>
        </div>
      </div>

      {/* Floating alert notifications */}
      {notification && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-slate-900 border border-emerald-500/30 rounded-lg text-xs font-mono text-emerald-400 flex items-center gap-2 shadow-xl animate-fadeIn">
          <CheckCircle2 size={13} />
          <span>{notification}</span>
        </div>
      )}

      {/* Primary Workspace split: Map in center, Inspector / Paint Brushes on right */}
      <div className="flex-1 flex overflow-hidden">
        {/* Centered Map view */}
        <div className="flex-1 h-full p-4 relative">
          <HexMap
            mapData={mapData}
            brushSettings={brushSettings}
            selectedHex={selectedHex}
            onSelectHex={onSelectHex}
            onUpdateMap={onUpdateMap}
          />
        </div>

        {/* Right Tabbed Panel */}
        <div className="w-80 h-full border-l border-white/10 bg-[#1B263B]/60 backdrop-blur-2xl flex flex-col shrink-0">
          {/* Header tabs */}
          <div className="flex p-1 bg-black/20 m-4 rounded-lg shrink-0">
            <button
              onClick={() => setActiveTab('paint')}
              className={`flex-1 py-2 text-xs font-bold rounded-md transition flex items-center justify-center gap-1.5 cursor-pointer ${activeTab === 'paint' ? 'bg-white/10 text-[#F7F3E9] shadow-sm' : 'text-[#F7F3E9]/40 hover:text-[#F7F3E9]'}`}
            >
              <Paintbrush size={13} /> Malpinsel
            </button>
            <button
              onClick={() => setActiveTab('inspect')}
              className={`flex-1 py-2 text-xs font-bold rounded-md transition flex items-center justify-center gap-1.5 cursor-pointer ${activeTab === 'inspect' ? 'bg-white/10 text-[#F7F3E9] shadow-sm' : 'text-[#F7F3E9]/40 hover:text-[#F7F3E9]'}`}
            >
              <MapPin size={13} /> Inspektor
            </button>
          </div>

          {/* Tab 1: Paintbrush Panel */}
          {activeTab === 'paint' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              <div className="space-y-1">
                <h4 className="text-[#D4AF37] font-serif italic text-base">Aktivierte Werkzeug-Schmiede</h4>
                <p className="text-[10px] text-[#F7F3E9]/60 leading-relaxed">Nutze Pinsel, um die physische Landschaft deines Kontinents direkt zu gestalten.</p>
              </div>

              {/* Tool selector matrix */}
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'select', label: 'Hex-Inspektor', desc: 'Feld anklicken' },
                  { id: 'brush_biome', label: 'Biome Malen', desc: 'Gelände anpassen' },
                  { id: 'brush_elevation', label: 'Höhenstufen', desc: 'Berge & Hügel' },
                  { id: 'brush_road', label: 'Straßennetz', desc: 'Verbindungswege' },
                  { id: 'brush_river', label: 'Wasserläufe', desc: 'Flüsse fließen lassen' },
                  { id: 'brush_settlement', label: 'RPG Siedlungen', desc: 'Dörfer & Festungen' },
                  { id: 'brush_fog_reveal', label: 'Feld aufdecken', desc: 'Nebel entfernen' },
                  { id: 'delete_feature', label: 'Abreißen (Eraser)', desc: 'Siedlungen löschen' }
                ].map(item => {
                  const active = tool === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setTool(item.id as PaintToolType)}
                      className={`p-2 rounded text-left border text-xs transition cursor-pointer flex flex-col justify-between h-[52px] ${active ? 'border-[#D4AF37] bg-[#D4AF37]/10 text-[#D4AF37]' : 'border-white/5 bg-black/20 text-[#F7F3E9]/60 hover:border-white/10 hover:bg-black/30'}`}
                    >
                      <span className="font-semibold text-[11px] line-clamp-1">{item.label}</span>
                      <span className="text-[9px] opacity-60 block leading-tight line-clamp-1">{item.desc}</span>
                    </button>
                  );
                })}
              </div>

              {/* Suboptions based on tool */}
              <div className="pt-4 border-t border-white/10 space-y-4">
                {/* Brush size slider */}
                {tool !== 'select' && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-mono text-[#F7F3E9]/60">
                      <span>Pinselgröße (Radius)</span>
                      <span className="text-[#D4AF37] font-bold">{radius} {radius === 1 ? 'Hex' : radius === 2 ? 'Kranz' : 'Großer Ring'}</span>
                    </div>
                    <div className="flex gap-2">
                      {[1, 2, 3].map(rad => (
                        <button
                          key={rad}
                          onClick={() => setRadius(rad)}
                          className={`flex-1 py-1.5 rounded text-xs font-mono transition border ${radius === rad ? 'bg-[#D4AF37]/10 border-[#D4AF37] text-[#D4AF37] font-bold' : 'bg-white/5 border-transparent text-[#F7F3E9]/60 hover:bg-white/10'}`}
                        >
                          R = {rad}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Suboptions: Terrain Swatches */}
                {tool === 'brush_biome' && (
                  <div className="space-y-2 animate-fadeIn">
                    <label className="block text-[11px] font-mono text-[#F7F3E9]/60">Wähle Ziel-Biom</label>
                    <div className="grid grid-cols-2 gap-1.5 max-h-[140px] overflow-y-auto pr-1">
                      {BIOMES.map(b => (
                        <button
                          key={b.value}
                          onClick={() => setSelectedBiome(b.value)}
                          className={`p-1.5 rounded text-[10px] flex items-center gap-1.5 border transition cursor-pointer text-left ${selectedBiome === b.value ? 'border-[#D4AF37] bg-white/5 text-[#D4AF37]' : 'border-white/5 text-[#F7F3E9]/80 hover:bg-white/5'}`}
                        >
                          <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: b.color }} />
                          <span className="truncate">{b.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Suboptions: Elevation dropdown */}
                {tool === 'brush_elevation' && (
                  <div className="space-y-2 animate-fadeIn">
                    <label className="block text-[11px] font-mono text-[#F7F3E9]/60 font-semibold">Höhenlage (Elevation)</label>
                    <div className="space-y-1">
                      {([
                        { value: 'water', label: 'Tiefes Becken' },
                        { value: 'flat', label: 'Ebene / Tiefland' },
                        { value: 'hills', label: 'Hügelland' },
                        { value: 'mountain', label: 'Gebirgskette' },
                        { value: 'extreme', label: 'Klippen & Massive' }
                      ] as const).map(el => (
                        <button
                          key={el.value}
                          onClick={() => setSelectedElevation(el.value)}
                          className={`w-full py-1.5 px-3 rounded text-xs text-left border transition cursor-pointer ${selectedElevation === el.value ? 'border-[#D4AF37] bg-white/5 text-[#D4AF37]' : 'border-white/5 text-[#F7F3E9]/60 hover:bg-white/5'}`}
                        >
                          {el.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Suboptions: Settlement Placing */}
                {tool === 'brush_settlement' && (
                  <div className="space-y-3 animate-fadeIn">
                    <div>
                      <label className="block text-[11px] font-mono text-[#F7F3E9]/60 mb-1">Struktur-Typ</label>
                      <select
                        value={selectedSettlementType}
                        onChange={(e) => setSelectedSettlementType(e.target.value as SettlementType)}
                        className="w-full px-2 py-1.5 text-xs bg-[#0D1B2A] border border-white/10 rounded text-[#F7F3E9]/90 outline-none cursor-pointer"
                      >
                        {SETTLEMENTS.map(s => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono text-[#F7F3E9]/60 mb-1">Benennung (Zufall falls leer)</label>
                      <input
                        type="text"
                        value={selectedSettlementName}
                        onChange={(e) => setSelectedSettlementName(e.target.value)}
                        placeholder="Z.B. Winterfell, Zwergenmine..."
                        className="w-full px-2 py-1.5 text-xs bg-[#0D1B2A] border border-white/10 rounded text-[#F7F3E9]/90 outline-none focus:border-[#D4AF37]/40"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Selected Hex inspector panel */}
          {activeTab === 'inspect' && (
            <div className="flex-1 flex flex-col overflow-hidden">
              {selectedHex ? (
                <HexEditorPanel
                  selectedHex={selectedHex}
                  mapData={mapData}
                  onUpdateHex={handleUpdateHex}
                  onGenerateAiLore={onGenerateAiLore}
                  onGenerateAiQuest={onGenerateAiQuest}
                  aiLoading={aiLoading}
                />
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-[#F7F3E9]/40 space-y-3">
                  <div className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center text-[#F7F3E9]/30">
                    <MapPin size={20} />
                  </div>
                  <div>
                    <h5 className="text-xs font-semibold text-[#F7F3E9]/60">Kein Hex-Feld ausgewählt</h5>
                    <p className="text-[10px] text-[#F7F3E9]/40 mt-1 max-w-xs leading-relaxed">
                      Klicke ein Hex-Feld auf der Karte an, oder wähle oben links das "Hex-Inspektor" Werkzeug, um die Eigenschaften (Siedlung, Population, Abenteuerhaken, AI-Lore) händisch zu inspizieren und zu editieren.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
