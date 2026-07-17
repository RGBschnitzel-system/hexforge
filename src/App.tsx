/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { MapData, Hex, MapSettings, Kingdom } from './types';
import LandingPage from './components/LandingPage';
import DashboardView from './components/DashboardView';
import Sidebar from './components/Sidebar';
import AiToolsPanel from './components/AiToolsPanel';
import WorldGeneratorWizard from './components/WorldGeneratorWizard';
import { generateWorldMap } from './utils/mapGenerator';
import { generateWorldName } from './utils/generators';
import { Sparkles, X, FileText, Check, ShieldAlert } from 'lucide-react';

export default function App() {
  // Navigation / Frame views
  const [view, setView] = useState<'landing' | 'dashboard' | 'ai_tools' | 'projects' | 'settings'>('landing');
  const [isGenerating, setIsGenerating] = useState(false);

  // Map Data State
  const [mapData, setMapData] = useState<MapData | null>(null);
  const [selectedHex, setSelectedHex] = useState<Hex | null>(null);

  // AI & Writing States
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  
  // Custom Campaign Lore Modal overlays
  const [loreModalContent, setLoreModalContent] = useState<{ title: string; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  // Bootstrap a starting world so the app always has rich data on load
  useEffect(() => {
    const bootstrapMap = () => {
      const initialSettings: MapSettings = {
        name: 'Eldoria',
        seed: 'bootstrap_888',
        size: 'medium',
        customSize: { cols: 60, rows: 45 },
        waterPercentage: 35,
        elevation: 'mountain',
        mountainRegions: { north: true, south: false, east: false, west: false, random: true },
        climates: ['polar', 'tundra', 'temperate_forest', 'plains', 'mediterranean', 'desert', 'savanna', 'rainforest', 'swamp'],
        temperature: 'normal',
        rainfall: 'normal',
        forestDensity: 40,
        populationDensity: 'normal',
        kingdomCount: 5,
        fantasyLevel: 'high_fantasy',
        advanced: {
          volcanoCount: 2,
          canyonCount: 1,
          coastlineCurviness: 50,
          riverCount: 7,
          lakeCount: 4,
          swampPercentage: 15,
          islandChains: true,
          snowLevel: 75,
          resources: ['iron', 'gold', 'silver', 'coal', 'crystal', 'mana'],
          roadDensity: 50,
          dungeonCount: 4,
          ruinCount: 6,
          monsterCampCount: 8
        }
      };

      const generated = generateWorldMap(initialSettings);
      setMapData(generated);
    };

    bootstrapMap();
  }, []);

  // Update whole map state
  const handleUpdateMap = (updater: (prev: MapData) => MapData) => {
    setMapData(prev => {
      if (!prev) return null;
      return updater(prev);
    });
  };

  // Generate a brand new world from the wizard settings
  const handleGenerateWorld = (settings: MapSettings) => {
    setAiLoading(true);
    try {
      const generated = generateWorldMap(settings);
      setMapData(generated);
      setSelectedHex(null);
      setIsGenerating(false);
      setView('dashboard'); // take them straight to the editor
    } catch (err: any) {
      console.error(err);
    } finally {
      setAiLoading(false);
    }
  };

  // AI BACKSTORY LORE GENERATOR FOR A SINGLE CELL
  const handleGenerateAiLore = async (hex: Hex) => {
    if (!mapData) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const kingdom = mapData.kingdoms.find(k => k.id === hex.kingdomId);
      
      const response = await fetch('/api/generate/lore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          worldName: mapData.name,
          cell: hex,
          kingdomName: kingdom ? kingdom.name : 'Wildnis (Unbeansprucht)',
          ruler: kingdom ? kingdom.ruler : null
        })
      });

      const result = await response.json();
      if (response.ok) {
        // Save lore result in hex custom notes
        const updatedHex: Hex = {
          ...hex,
          customNotes: result.lore
        };
        handleUpdateHex(updatedHex);
        
        // Open beautiful overlays readout
        setLoreModalContent({
          title: `Saga von ${hex.settlement?.name || 'Feld ' + hex.col + ',' + hex.row}`,
          text: result.lore
        });
      } else {
        throw new Error(result.error || 'Server-API Fehler.');
      }
    } catch (err: any) {
      // Offline fallback writer
      const fallbackText = `An diesem abgelegenen Ort (${hex.col}, ${hex.row}) im Biome ${hex.biome.toUpperCase()} liegen die ungeschriebenen Legenden im Verborgenen.\n\n` +
        `Einst lagerten hier die Armeen des Altvordernreiches, geplagt von eisigen Winden und der stetigen Furcht vor den Schattenbestien. ` +
        `Heute suchen mutige Abenteurer in den felsigen Abhängen und tiefen Hainen nach magischen Vorkommen, während unbarmherzige Kreaturen das Grenzland unsicher machen.`;
      
      const updatedHex: Hex = {
        ...hex,
        customNotes: fallbackText
      };
      handleUpdateHex(updatedHex);
      
      setLoreModalContent({
        title: `Überlieferung von Feld ${hex.col},${hex.row} (Offline)`,
        text: fallbackText
      });
    } finally {
      setAiLoading(false);
    }
  };

  // AI QUEST ADVENTURE HOOK GENERATOR FOR A SINGLE CELL
  const handleGenerateAiQuest = async (hex: Hex) => {
    if (!mapData) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const response = await fetch('/api/generate/quest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cell: hex,
          worldName: mapData.name
        })
      });

      const result = await response.json();
      if (response.ok) {
        // Append quest to notes
        const existingNotes = hex.customNotes ? hex.customNotes + '\n\n' : '';
        const updatedHex: Hex = {
          ...hex,
          customNotes: existingNotes + `[QUEST HOOK]:\n` + result.quest
        };
        handleUpdateHex(updatedHex);

        setLoreModalContent({
          title: `D&D Abenteuer: ${hex.settlement?.name || 'Grenzlandhaken'}`,
          text: result.quest
        });
      } else {
        throw new Error(result.error);
      }
    } catch (err: any) {
      const fallbackQuest = `AUFTRAGSTAFEL: Die gefallenen Relikte\n` +
        `Aufgabe: Banditen haben ein uraltes Relikt aus dem Besitz des Tempels entwendet. Spüre die Diebe auf.\n` +
        `Schauplatz: Die Ruinen in der Nähe von ${hex.settlement?.name || 'Koordinaten ' + hex.col + ',' + hex.row}.\n` +
        `Belohnung: 500 Goldmünzen und der Segen des Erzdiakons.`;

      const existingNotes = hex.customNotes ? hex.customNotes + '\n\n' : '';
      const updatedHex: Hex = {
        ...hex,
        customNotes: existingNotes + fallbackQuest
      };
      handleUpdateHex(updatedHex);

      setLoreModalContent({
        title: `Quest: Reliktenjagd (Offline Fallback)`,
        text: fallbackQuest
      });
    } finally {
      setAiLoading(false);
    }
  };

  // Helper single tile value applier
  const handleUpdateHex = (updatedHex: Hex) => {
    setMapData(prev => {
      if (!prev) return null;
      return {
        ...prev,
        hexes: {
          ...prev.hexes,
          [updatedHex.id]: updatedHex
        }
      };
    });
    setSelectedHex(updatedHex);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex h-screen w-screen bg-[#0D1B2A] text-slate-100 overflow-hidden relative select-none">
      
      {/* 1. If user is on the Landing Page */}
      {view === 'landing' && !isGenerating && (
        <div className="w-full h-full overflow-y-auto">
          <LandingPage
            onCreateWorld={() => setIsGenerating(true)}
            onExploreDemo={() => {
              setView('dashboard');
            }}
          />
        </div>
      )}

      {/* 2. World Generator Wizard (Full Overlay Modal) */}
      {isGenerating && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
          <WorldGeneratorWizard
            onGenerate={handleGenerateWorld}
            onCancel={() => setIsGenerating(false)}
          />
        </div>
      )}

      {/* 3. Standard Editor Frame (Sidebar + Workspace layouts) */}
      {view !== 'landing' && !isGenerating && mapData && (
        <div className="w-full h-full flex overflow-hidden">
          {/* Main Left Sidebar Navigation */}
          <Sidebar
            currentView={view}
            onChangeView={(v) => setView(v)}
            worldName={mapData.name}
            onLogout={() => setView('landing')}
          />

          {/* Core dynamic body layout based on view state */}
          <div className="flex-1 h-full overflow-hidden flex flex-col">
            {view === 'dashboard' && (
              <DashboardView
                mapData={mapData}
                onUpdateMap={handleUpdateMap}
                onOpenGenerator={() => setIsGenerating(true)}
                onGenerateAiLore={handleGenerateAiLore}
                onGenerateAiQuest={handleGenerateAiQuest}
                aiLoading={aiLoading}
                selectedHex={selectedHex}
                onSelectHex={setSelectedHex}
              />
            )}

            {view === 'ai_tools' && (
              <div className="flex-1 flex overflow-hidden">
                <AiToolsPanel
                  mapData={mapData}
                  onUpdateMap={handleUpdateMap}
                  worldName={mapData.name}
                />
              </div>
            )}

            {view === 'projects' && (
              <div className="flex-1 p-8 space-y-6 overflow-y-auto max-w-4xl">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-[#D4AF37] tracking-wider uppercase">RPG Archive</span>
                  <h3 className="text-2xl font-display font-bold text-[#F7F3E9]">Deine Weltschmiede-Projekte</h3>
                  <p className="text-xs text-[#F7F3E9]/60">Hier findest du deine lokal persistierten oder prozedural vorgefertigten Kampagnenwelten.</p>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                  <div className="p-5 rounded-xl bg-[#1B263B]/60 border-2 border-[#D4AF37]/40 space-y-3 relative overflow-hidden backdrop-blur-md shadow-[0_0_20px_rgba(212,175,55,0.05)]">
                    <div className="absolute top-3 right-3 px-2 py-0.5 rounded bg-[#D4AF37]/20 text-[#D4AF37] text-[10px] font-mono border border-[#D4AF37]/30 uppercase tracking-widest font-bold">Aktiv</div>
                    <h4 className="font-display font-semibold text-base text-[#F7F3E9]">{mapData.name}</h4>
                    <p className="text-xs text-[#F7F3E9]/70">Seed: {mapData.seed} • Gitter: {mapData.cols}x{mapData.rows} • Letztes Update: Gerade eben.</p>
                    <button 
                      onClick={() => setView('dashboard')}
                      className="px-4 py-1.5 rounded bg-[#D4AF37] text-[#0D1B2A] text-xs font-bold transition-all hover:brightness-110 shadow-[0_0_15px_rgba(212,175,55,0.3)] cursor-pointer"
                    >
                      Projekt laden
                    </button>
                  </div>

                  <div className="p-5 rounded-xl bg-[#1B263B]/20 border border-white/5 space-y-3 opacity-50">
                    <h4 className="font-display font-semibold text-base text-[#F7F3E9]/70">Noria: Kontinent des Feuers</h4>
                    <p className="text-xs text-[#F7F3E9]/40">Seed: noria_999 • Gitter: 40x30 • Letztes Update: Vor 3 Tagen.</p>
                    <button 
                      disabled
                      className="px-3 py-1.5 rounded bg-white/5 text-[#F7F3E9]/30 text-xs font-semibold cursor-not-allowed"
                    >
                      In Cloud speichern
                    </button>
                  </div>
                </div>
              </div>
            )}

            {view === 'settings' && (
              <div className="flex-1 p-8 space-y-6 overflow-y-auto max-w-2xl">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-[#D4AF37] tracking-wider uppercase">Konfiguration</span>
                  <h3 className="text-2xl font-display font-bold text-[#F7F3E9]">Einstellungen & API</h3>
                </div>

                <div className="space-y-4 pt-4">
                  <div className="p-4 rounded-lg bg-[#1B263B]/60 border border-white/10 space-y-2 backdrop-blur-md">
                    <h4 className="text-xs font-bold text-[#F7F3E9]">Gemini KI-Modell</h4>
                    <p className="text-[11px] text-[#F7F3E9]/70 leading-relaxed font-sans">Der HexForge AI-Schreibstuben-Assistent nutzt das performante **Gemini 2.5 Flash** Modell des Google AI Studios zur Generierung von RPG-Backstories und D&D Quests.</p>
                    <div className="px-2 py-1.5 rounded bg-[#0D1B2A] font-mono text-xs text-emerald-400 border border-emerald-500/15 inline-block">
                      ● MODEL_ACTIVE: gemini-2.5-flash
                    </div>
                  </div>

                  <div className="p-4 rounded-lg bg-[#1B263B]/40 border border-white/10 space-y-2 backdrop-blur-md">
                    <h4 className="text-xs font-bold text-[#F7F3E9]">Automatische Speicherung (Autosave)</h4>
                    <p className="text-[11px] text-[#F7F3E9]/70">Alle Malpinselstriche und Notiz-Edits werden fortlaufend in Echtzeit im Arbeitsspeicher des Map Studios gesichert.</p>
                    <div className="text-[#F7F3E9]/70 text-xs flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      <span>Autosave aktiv (Lokale Session)</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. Beautiful Parchment Modal for AI-Generated Lore/Quest */}
      {loreModalContent && (
        <div className="fixed inset-0 z-50 bg-[#0D1B2A]/90 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-lg bg-[#FAF6EE] text-[#1E293B] rounded-2xl shadow-2xl border-4 border-[#D4AF37]/40 flex flex-col max-h-[85vh] relative overflow-hidden font-serif">
            {/* Elegant Royal Gold Top Bar */}
            <div className="bg-[#1B263B] text-[#F7F3E9] p-4 flex items-center justify-between font-sans">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-[#D4AF37] animate-pulse" />
                <h4 className="font-display font-bold text-sm tracking-wide text-[#D4AF37]">{loreModalContent.title}</h4>
              </div>
              <button
                onClick={() => setLoreModalContent(null)}
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-red-400 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable parchment body */}
            <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-4 leading-relaxed text-sm md:text-base border-b border-[#D4AF37]/20 select-text">
              {loreModalContent.text.split('\n\n').map((para, i) => (
                <p key={i} className="first-letter:text-2xl first-letter:font-bold first-letter:text-[#D4AF37]">
                  {para}
                </p>
              ))}
            </div>

            {/* Bottom actions */}
            <div className="bg-[#1B263B]/5 p-4 flex justify-between items-center font-sans shrink-0">
              <span className="text-[10px] font-mono text-slate-500">Kopiere diesen Text für dein RPG Abenteuerblatt.</span>
              <button
                onClick={() => copyToClipboard(loreModalContent.text)}
                className="px-4 py-2 rounded-lg bg-[#1B263B] text-white hover:bg-[#1B263B]/90 text-xs font-semibold tracking-wider uppercase transition flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check size={14} className="text-emerald-400" /> : <FileText size={14} />}
                <span>{copied ? 'Kopiert!' : 'Kopieren'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Decorative AI Loading overlay spinner */}
      {aiLoading && (
        <div className="fixed inset-0 z-50 bg-[#0D1B2A]/85 backdrop-blur-sm flex flex-col items-center justify-center space-y-4">
          <div className="w-12 h-12 rounded-full border-4 border-[#D4AF37]/20 border-t-[#D4AF37] animate-spin shadow-[0_0_15px_rgba(212,175,55,0.1)]" />
          <span className="font-mono text-xs text-[#D4AF37] tracking-widest uppercase animate-pulse font-bold">Schmiede Runen & Texte...</span>
        </div>
      )}
    </div>
  );
}
