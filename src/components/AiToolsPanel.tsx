/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { MapData, Kingdom, BiomeType } from '../types';
import { generateWorldName } from '../utils/generators';
import { Sparkles, Users, History, HelpCircle, RefreshCw, Copy, Check, ShieldAlert } from 'lucide-react';

interface AiToolsPanelProps {
  mapData: MapData;
  onUpdateMap: (updater: (prev: MapData) => MapData) => void;
  worldName: string;
}

export default function AiToolsPanel({ mapData, onUpdateMap, worldName }: AiToolsPanelProps) {
  const [activeTab, setActiveTab] = useState<'names' | 'npc' | 'history' | 'quest'>('names');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Copied clipboard states
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Name Generator state
  const [nameTheme, setNameTheme] = useState<string>('elvish');
  const [generatedNames, setGeneratedNames] = useState<string[]>([]);

  // NPC Generator state
  const [npcRole, setNpcRole] = useState<string>('Einsiedler');
  const [npcBiome, setNpcBiome] = useState<BiomeType>('temperate_forest');
  const [generatedNpc, setGeneratedNpc] = useState<string>('');

  // World History state
  const [generatedHistory, setGeneratedHistory] = useState<string>('');

  // General Quest Board state
  const [questObjective, setQuestObjective] = useState<string>('Rettung');
  const [generatedQuest, setGeneratedQuest] = useState<string>('');

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 1800);
  };

  // 1. Generate Fantasy Names
  const handleGenerateNames = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      // Direct offline procedural or online API call
      const names: string[] = [];
      for (let i = 0; i < 5; i++) {
        const seed = nameTheme + '_' + Math.random().toString(36).substring(2, 7);
        let name = generateWorldName(seed);
        if (nameTheme === 'dwarven') {
          name = 'Karak-' + name;
        } else if (nameTheme === 'volcanic') {
          name = name + 'gar';
        } else if (nameTheme === 'oceanic') {
          name = name + 'garth';
        } else if (nameTheme === 'elvish') {
          name = name + 'el';
        } else if (nameTheme === 'shadow') {
          name = 'Mor-' + name;
        }
        names.push(name);
      }
      setGeneratedNames(names);
    } catch (err: any) {
      setErrorMsg(err.message || 'Name Generation failed.');
    } finally {
      setLoading(false);
    }
  };

  // 2. Generate RPG NPC
  const handleGenerateNpc = async () => {
    setLoading(true);
    setErrorMsg(null);
    setGeneratedNpc('');
    try {
      const res = await fetch('/api/generate/npc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationName: worldName,
          role: npcRole,
          biome: npcBiome
        })
      });
      const data = await res.json();
      if (res.ok) {
        setGeneratedNpc(data.npc);
      } else {
        throw new Error(data.error || 'Server error.');
      }
    } catch (err: any) {
      // Fallback offline generator
      const name = generateWorldName('npc_' + Math.random());
      setGeneratedNpc(
        `[FALLBACK GENERATOR]\n` +
        `Name: ${name} der ${npcRole}\n` +
        `Rolle: ${npcRole} in den ${npcBiome}-Ländern\n` +
        `Aussehen: Trägt zerschlissene Expeditionskleidung und einen breiten Lederhut.\n` +
        `Eigenart: Antwortet auf jede Frage mit einer kurzen Gegenfrage und pfeift leise Melodien.\n` +
        `Geheimnis: Besitzt ein Medaillon mit dem eingravierten Wappen eines feindlichen Königreiches.`
      );
    } finally {
      setLoading(false);
    }
  };

  // 3. Generate World History Chronicles
  const handleGenerateHistory = async () => {
    setLoading(true);
    setErrorMsg(null);
    setGeneratedHistory('');
    try {
      const res = await fetch('/api/generate/world-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          worldName,
          fantasyLevel: 'Epic Fantasy',
          kingdoms: mapData.kingdoms
        })
      });
      const data = await res.json();
      if (res.ok) {
        setGeneratedHistory(data.history);
      } else {
        throw new Error(data.error);
      }
    } catch (err: any) {
      // Offline fallback history template
      const kingdomList = mapData.kingdoms.map(k => k.name).join(', ') || 'freier Völker';
      setGeneratedHistory(
        `Chronik der Schöpfung von ${worldName || 'HexForge'}:\n\n` +
        `Im Anbeginn der Zeiten, als das kosmische Feuer abkühlte, formte die Hexenschmiede die steinernen Kontinente. ` +
        `Heute breitet sich das Land unter dem wachsamen Auge seiner Herrscher aus. ` +
        `Zwischen dichten Wäldern, bedrohlichen Bergpässen und unberechenbaren Ozeanen haben die Reiche von **${kingdomList}** ` +
        `ihre Herrschaftsansprüche erhoben. Ein Zeitalter des Konflikts und des Entdeckermutes ist angebrochen. ` +
        `Werden die Königreiche in Harmonie florieren oder in den Gluten des Krieges versinken?`
      );
    } finally {
      setLoading(false);
    }
  };

  // 4. Generate Adventure Quest
  const handleGenerateQuest = async () => {
    setLoading(true);
    setErrorMsg(null);
    setGeneratedQuest('');
    try {
      // Create a mock hex structure to simulate
      const mockHex = {
        col: Math.floor(Math.random() * mapData.cols),
        row: Math.floor(Math.random() * mapData.rows),
        biome: 'magical',
        elevation: 'hills',
        dangerLevel: 4,
        settlement: { name: 'Verborgener Altar', type: 'magic_zone' }
      };

      const res = await fetch('/api/generate/quest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cell: mockHex,
          worldName
        })
      });
      const data = await res.json();
      if (res.ok) {
        setGeneratedQuest(data.quest);
      } else {
        throw new Error(data.error);
      }
    } catch (err: any) {
      setGeneratedQuest(
        `Abenteuerhaken: Das Flüstern der schwebenden Runen\n\n` +
        `Aufhänger: Ein besorgter Druide berichtet von leuchtenden Sigillen, die unweit der Siedlungen in der Luft flimmern.\n` +
        `Aufgabe: Suche die magische Zone auf, entziffere die Inschriften auf den steinernen Stelen und banne das unkontrollierte Portal.\n` +
        `Belohnung: Ein uralter Stab des Frostes und 800 Silbermünzen.`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#0D1B2A]/40 border-r border-white/10 text-[#F7F3E9]/90 overflow-y-auto backdrop-blur-sm">
      {/* Header */}
      <div className="p-4 border-b border-white/10 bg-black/15">
        <div className="flex items-center gap-2">
          <Sparkles className="text-[#D4AF37] animate-pulse" size={18} />
          <div>
            <h3 className="font-display font-medium text-[#D4AF37] text-sm font-serif italic">HexForge AI-Schreibstube</h3>
            <p className="text-[10px] font-mono text-[#F7F3E9]/50">Generiere epische Spielleiter-Ressourcen</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/10 bg-black/10">
        {(['names', 'npc', 'history', 'quest'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => {
              setActiveTab(tab);
              setErrorMsg(null);
            }}
            className={`flex-1 py-2.5 text-xs font-mono border-b-2 transition capitalize cursor-pointer ${activeTab === tab ? 'text-[#D4AF37] border-[#D4AF37] bg-white/5 font-semibold' : 'text-[#F7F3E9]/50 border-transparent hover:text-[#F7F3E9] hover:bg-white/5'}`}
          >
            {tab === 'names' ? 'Namen' : tab === 'npc' ? 'Charaktere' : tab === 'history' ? 'Geschichte' : 'Quests'}
          </button>
        ))}
      </div>

      {/* Tab Contents */}
      <div className="flex-1 p-4 space-y-4">
        {errorMsg && (
          <div className="p-2.5 rounded bg-red-500/10 border border-red-500/20 flex gap-2 items-center text-xs text-red-300">
            <ShieldAlert size={14} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Tab 1: Names */}
        {activeTab === 'names' && (
          <div className="space-y-4">
            <p className="text-xs text-[#F7F3E9]/60 leading-relaxed">Wähle ein kulturelles Fantasy-Thema, um klangvolle Namen für Welten, Reiche oder Regionen zu erschaffen.</p>
            
            <div className="space-y-2">
              <label className="block text-[11px] text-[#F7F3E9]/60 font-mono">Fraktionsthema / Kultur</label>
              <select
                value={nameTheme}
                onChange={(e) => setNameTheme(e.target.value)}
                className="w-full px-2 py-1.5 text-xs bg-[#0D1B2A] border border-white/10 rounded text-[#F7F3E9]/90 focus:border-[#D4AF37]/40 outline-none cursor-pointer"
              >
                <option value="elvish">Hochelbisch (Weich & Klingend)</option>
                <option value="dwarven">Dwarven (Karak, Hart & Steinig)</option>
                <option value="norse">Nordisch (Rau & Frostig)</option>
                <option value="volcanic">Vulkanisch (Heiß & Bedrohlich)</option>
                <option value="oceanic">Ozeanisch (Gischt & Wellen)</option>
                <option value="shadow">Schattenlande (Mor, Düster)</option>
              </select>
            </div>

            <button
              onClick={handleGenerateNames}
              disabled={loading}
              className="w-full py-2 rounded-lg bg-[#D4AF37] hover:brightness-110 text-[#0D1B2A] font-bold text-xs tracking-wider transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              Namen Schmieden
            </button>

            {generatedNames.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-white/10">
                <span className="text-[10px] font-mono text-[#D4AF37]/80 tracking-wider uppercase block mb-1">Ergebnisse:</span>
                {generatedNames.map((name, idx) => (
                  <div key={idx} className="flex justify-between items-center p-2 rounded bg-black/20 border border-white/10 text-xs font-mono">
                    <span className="text-[#F7F3E9]/95">{name}</span>
                    <button 
                      onClick={() => handleCopy(name)}
                      className="p-1 rounded hover:bg-white/5 text-[#F7F3E9]/50 hover:text-[#D4AF37] transition cursor-pointer"
                      title="Kopieren"
                    >
                      {copiedText === name ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: NPC */}
        {activeTab === 'npc' && (
          <div className="space-y-4">
            <p className="text-xs text-[#F7F3E9]/60 leading-relaxed">Erschaffe einen vollwertigen D&D-NPC passend zum ausgewählten Biom der Karte.</p>
            
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-[#F7F3E9]/60 font-mono mb-1">Rolle / Berufung</label>
                <select
                  value={npcRole}
                  onChange={(e) => setNpcRole(e.target.value)}
                  className="w-full px-2 py-1 text-xs bg-[#0D1B2A] border border-white/10 rounded text-[#F7F3E9]/90 outline-none cursor-pointer"
                >
                  <option value="Einsiedler">Einsiedler</option>
                  <option value="Schmied">Schmied</option>
                  <option value="Söldner">Söldner</option>
                  <option value="Wirt">Wirt</option>
                  <option value="Waldläufer">Waldläufer</option>
                  <option value="Erzmagier">Erzmagier</option>
                  <option value="Dieb">Meisterdieb</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-[#F7F3E9]/60 font-mono mb-1">Biom-Heimat</label>
                <select
                  value={npcBiome}
                  onChange={(e) => setNpcBiome(e.target.value as BiomeType)}
                  className="w-full px-2 py-1 text-xs bg-[#0D1B2A] border border-white/10 rounded text-[#F7F3E9]/90 outline-none cursor-pointer"
                >
                  <option value="temperate_forest">Dichte Wälder</option>
                  <option value="desert">Sengende Wüste</option>
                  <option value="polar">Eisberge</option>
                  <option value="swamp">Morastiger Sumpf</option>
                  <option value="magical">Zauberland</option>
                </select>
              </div>
            </div>

            <button
              onClick={handleGenerateNpc}
              disabled={loading}
              className="w-full py-2 rounded-lg bg-[#D4AF37] hover:brightness-110 text-[#0D1B2A] font-bold text-xs tracking-wider transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Users size={13} className={loading ? 'animate-spin' : ''} />
              Charakter Erwürfeln
            </button>

            {generatedNpc && (
              <div className="p-3 rounded bg-black/25 border border-white/10 text-xs leading-relaxed space-y-1 text-[#F7F3E9]/80 font-sans relative">
                <button 
                  onClick={() => handleCopy(generatedNpc)}
                  className="absolute top-2 right-2 p-1 rounded hover:bg-white/5 text-[#F7F3E9]/50 hover:text-[#D4AF37] transition cursor-pointer"
                  title="Kopieren"
                >
                  {copiedText === generatedNpc ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                </button>
                <h5 className="font-mono text-[10px] text-[#D4AF37] uppercase tracking-wider mb-2">Charakterblatt:</h5>
                <pre className="whitespace-pre-wrap font-sans text-[#F7F3E9]/90 leading-relaxed text-xs">{generatedNpc}</pre>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Chronicles / History */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            <p className="text-xs text-[#F7F3E9]/60 leading-relaxed">Generiert eine epische Entstehungsgeschichte für **{worldName}**, basierend auf den herrschenden Königreichen.</p>
            
            <button
              onClick={handleGenerateHistory}
              disabled={loading}
              className="w-full py-2 rounded-lg bg-[#D4AF37] hover:brightness-110 text-[#0D1B2A] font-bold text-xs tracking-wider transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <History size={13} className={loading ? 'animate-spin' : ''} />
              Weltchronik Schreiben
            </button>

            {generatedHistory && (
              <div className="p-3 rounded bg-black/25 border border-white/10 text-xs leading-relaxed text-[#F7F3E9]/80 font-sans relative">
                <button 
                  onClick={() => handleCopy(generatedHistory)}
                  className="absolute top-2 right-2 p-1 rounded hover:bg-white/5 text-[#F7F3E9]/50 hover:text-[#D4AF37] transition cursor-pointer"
                  title="Kopieren"
                >
                  {copiedText === generatedHistory ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                </button>
                <h5 className="font-mono text-[10px] text-[#D4AF37] uppercase tracking-wider mb-2">Die Schöpfungssaga:</h5>
                <p className="text-[#F7F3E9]/90 text-xs leading-relaxed whitespace-pre-line">{generatedHistory}</p>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Quest Board */}
        {activeTab === 'quest' && (
          <div className="space-y-4">
            <p className="text-xs text-[#F7F3E9]/60 leading-relaxed">Schreibe spannende Quests und Abenteuerhaken, die du deinen D&D-Spielern sofort präsentieren kannst.</p>
            
            <div className="space-y-1.5">
              <label className="block text-[10px] text-[#F7F3E9]/60 font-mono">Abenteuerschwerpunkt</label>
              <select
                value={questObjective}
                onChange={(e) => setQuestObjective(e.target.value)}
                className="w-full px-2 py-1.5 text-xs bg-[#0D1B2A] border border-white/10 rounded text-[#F7F3E9]/90 outline-none cursor-pointer"
              >
                <option value="Rettung">Rettungsmission (Entführung, Geiseln)</option>
                <option value="Monster">Monsterjagd (Drachennest, Riesenbande)</option>
                <option value="Relikt">Reliktschatz (Verlorener Kelch, Runen)</option>
                <option value="Infiltration">Infiltration (Schmugglerhafen, Attentat)</option>
              </select>
            </div>

            <button
              onClick={handleGenerateQuest}
              disabled={loading}
              className="w-full py-2 rounded-lg bg-[#D4AF37] hover:brightness-110 text-[#0D1B2A] font-bold text-xs tracking-wider transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Sparkles size={13} className={loading ? 'animate-spin' : ''} />
              Quest Aushängen
            </button>

            {generatedQuest && (
              <div className="p-3 rounded bg-black/25 border border-white/10 text-xs leading-relaxed text-[#F7F3E9]/80 font-sans relative">
                <button 
                  onClick={() => handleCopy(generatedQuest)}
                  className="absolute top-2 right-2 p-1 rounded hover:bg-white/5 text-[#F7F3E9]/50 hover:text-[#D4AF37] transition cursor-pointer"
                  title="Kopieren"
                >
                  {copiedText === generatedQuest ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                </button>
                <h5 className="font-mono text-[10px] text-[#D4AF37] uppercase tracking-wider mb-2">Abenteuerhaken:</h5>
                <p className="text-[#F7F3E9]/90 text-xs leading-relaxed whitespace-pre-line">{generatedQuest}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
