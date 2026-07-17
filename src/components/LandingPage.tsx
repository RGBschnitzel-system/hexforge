/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { 
  Compass, Sparkles, Map, Database, Shield, Swords, 
  Download, ArrowRight, Star, Heart, Check 
} from 'lucide-react';

interface LandingPageProps {
  onCreateWorld: () => void;
  onExploreDemo: () => void;
}

export default function LandingPage({ onCreateWorld, onExploreDemo }: LandingPageProps) {
  // Animation state for floating decorative hexes
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const features = [
    { title: 'AI World Generation', desc: 'Smarte Welten-Synthese. Erschaffe Kontinente, Kulturen und Biome via Deep-Learning-Verfahren.', icon: Sparkles },
    { title: 'Infinite Maps', desc: 'Keine Grenzen. Generiere, zoome und schwenke nahtlos über riesige Kontinente.', icon: Map },
    { title: 'Hex Editing', desc: 'Präzise Malwerkzeuge. Passe jedes Feld (Biome, Höhen, Ressourcen, Straßen) händisch an.', icon: Database },
    { title: 'Climate Simulation', desc: 'Prozedurale Ökologie. Windströme, Breitengrad-Temperaturen und Wolkenfelder simulieren.', icon: Compass },
    { title: 'Export for VTT', desc: 'Spieltisch-Kompatibel. Exporte für Roll20, Foundry VTT, PDFs und hochauflösende PNGs.', icon: Download },
    { title: 'Kingdom Generator', desc: 'Politische Fraktionen. Voronoi-basierte Reichsgrenzen mit Burgen, Herrschern und Lore.', icon: Swords },
  ];

  const pricing = [
    { name: 'Squire', price: '0', period: 'Immer frei', desc: 'Perfekt für einzelne Kampagnen und Abenteurer.', benefits: ['Bis zu 2 Weltkarten gleichzeitig', 'Größen bis Medium (60x45)', 'Standard RPG Malwerkzeuge', 'Lokal Speichern (localStorage)', 'PNG Bild-Export'], active: false },
    { name: 'Knight', price: '9', period: 'pro Monat', desc: 'Für engagierte Spielleiter und Weltenbauer.', benefits: ['Unbegrenzte Maps im Cloud-Speicher', 'Größen bis Huge (100x75)', 'Voller Zugriff auf AI-Schreibstube', 'Proceduraler Straßen- & Fluss-Generator', 'Foundry VTT & JSON Export'], active: true },
    { name: 'Overlord', price: '19', period: 'pro Monat', desc: 'Die ultimative Kreativschmiede für Romanautoren.', benefits: ['Maps bis zu 1000x1000 Hexagonen', 'Unbegrenzte AI-Generierungen (Gemini)', 'Multiplayer-Karten-Editor (Co-op)', 'Eigene Biome & Custom Marker', 'Vektorgrafik SVG & PDF Export'], active: false },
  ];

  return (
    <div className="min-h-screen bg-[#0D1B2A] text-[#F7F3E9] font-sans overflow-x-hidden selection:bg-[#D4AF37] selection:text-[#0D1B2A]">
      {/* Navigation Header */}
      <header className="fixed top-0 left-0 right-0 z-40 bg-[#0D1B2A]/85 border-b border-[#D4AF37]/15 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Compass className="text-[#D4AF37] animate-spin-slow" size={24} />
            <span className="font-display font-bold text-xl tracking-wider text-[#D4AF37]">HexForge</span>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={onExploreDemo}
              className="text-xs font-semibold tracking-wider hover:text-[#D4AF37] transition cursor-pointer"
            >
              Demo ansehen
            </button>
            <button 
              onClick={onCreateWorld}
              className="px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0D1B2A] text-xs font-bold tracking-wide transition transform hover:scale-105 gold-glow cursor-pointer"
            >
              Welt erschaffen
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 md:py-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-center gap-12">
          {/* Hero Left */}
          <div className="flex-1 space-y-6 text-center lg:text-left z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37]/35 text-[#D4AF37] text-[10px] font-mono tracking-widest uppercase">
              <Sparkles size={12} />
              Next-Gen RPG Weltenbau
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold tracking-tight text-[#F7F3E9] leading-none">
              Forge entire <br className="hidden sm:block" />
              <span className="text-[#D4AF37]">worlds.</span>
            </h1>
            
            <p className="text-sm sm:text-base text-slate-400 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              Generate beautiful hex-based RPG worlds in seconds. Erschaffe prozedural atemberaubende RPG-Weltkarten, Herrschaftsgebiete und Quests mit künstlicher Intelligenz.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start pt-2">
              <button 
                onClick={onCreateWorld}
                className="px-6 py-3 rounded-lg bg-[#D4AF37] text-[#0D1B2A] font-bold text-xs tracking-wider uppercase transition flex items-center justify-center gap-2 hover:scale-105 gold-glow cursor-pointer"
              >
                <span>Weltschmied Starten</span>
                <ArrowRight size={14} />
              </button>
              <button 
                onClick={onExploreDemo}
                className="px-6 py-3 rounded-lg bg-[#1B263B] hover:bg-[#1B263B]/80 text-[#F7F3E9] border border-[#D4AF37]/15 font-bold text-xs tracking-wider uppercase transition cursor-pointer"
              >
                Demo laden
              </button>
            </div>
          </div>

          {/* Hero Right: Animated Hex Grid Showcase */}
          <div className="flex-1 w-full flex justify-center items-center z-10">
            <div className="relative w-[340px] h-[300px] sm:w-[450px] sm:h-[380px] bg-[#1B263B]/40 backdrop-blur-md rounded-2xl border border-[#D4AF37]/15 p-4 overflow-hidden shadow-2xl flex items-center justify-center">
              {/* Parallax Floating Hexes Grid */}
              <div 
                className="grid grid-cols-5 gap-3 w-full h-full justify-items-center items-center transition-transform duration-100 ease-out"
                style={{ transform: `translateY(${scrollY * -0.05}px) rotate(3deg)` }}
              >
                {[
                  { b: '#3A5F43', l: 'Wald' },
                  { b: '#E9C46A', l: 'Wüste' },
                  { b: '#480CA8', l: 'Magisch' },
                  { b: '#1B4965', l: 'Ozean' },
                  { b: '#88A070', l: 'Ebene' },
                  { b: '#2C3539', l: 'Vulkan' },
                  { b: '#62B6CB', l: 'Küste' },
                  { b: '#F1F5F9', l: 'Eis' },
                  { b: '#CBD5E1', l: 'Tundra' },
                  { b: '#3A5F43', l: 'Wald' },
                ].map((hex, i) => (
                  <div
                    key={i}
                    className="w-16 h-14 sm:w-20 sm:h-18 flex flex-col justify-center items-center relative transition transform hover:scale-110 duration-500 hover:z-20 cursor-default"
                    style={{
                      clipPath: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)',
                      backgroundColor: hex.b,
                      border: '1px solid rgba(212, 175, 55, 0.25)',
                      animation: `bounce ${3 + (i % 3)}s infinite ease-in-out`
                    }}
                  >
                    <div className="absolute inset-0 bg-black/10 hover:bg-transparent transition" />
                    <span className="text-[8px] sm:text-[10px] font-mono font-bold tracking-tight text-white drop-shadow-md z-10 capitalize">{hex.l}</span>
                  </div>
                ))}
              </div>

              {/* Fog glass cover overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D1B2A] via-transparent to-transparent pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Decorative background blurs */}
        <div className="absolute top-1/4 left-10 w-96 h-96 rounded-full bg-[#284B3F]/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-10 w-96 h-96 rounded-full bg-[#D4AF37]/5 blur-3xl pointer-events-none" />
      </section>

      {/* Features Grid */}
      <section className="py-20 bg-[#1B263B]/20 border-y border-[#D4AF37]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
            <span className="text-[10px] font-mono text-[#D4AF37] tracking-widest uppercase">Möglichkeiten</span>
            <h2 className="text-3xl sm:text-4xl font-display font-bold">Die ultimative RPG-Kreativschmiede</h2>
            <p className="text-xs sm:text-sm text-slate-400">Vergiss statische Bilddateien. HexForge simuliert Geographie, Politik und Lore deiner Welt dynamisch und voll editierbar.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div key={idx} className="p-6 rounded-xl bg-[#1B263B]/50 border border-[#D4AF37]/10 hover:border-[#D4AF37]/35 transition duration-350 space-y-4">
                  <div className="w-10 h-10 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/25 flex items-center justify-center text-[#D4AF37]">
                    <Icon size={20} />
                  </div>
                  <h3 className="font-display font-semibold text-[#F7F3E9] text-base">{feat.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-[#0D1B2A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
            <span className="text-[10px] font-mono text-[#D4AF37] tracking-widest uppercase">Kundenstimmen</span>
            <h2 className="text-3xl font-display font-bold">Geschmiedet von Spielleitern, für Spielleiter</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { name: 'Geralt of Rivia', role: 'D&D Spielleiter seit 8 Jahren', quote: 'HexForge hat die Art, wie ich Kampagnen vorbereite, revolutioniert. Die AI-Quest-Generierung spart mir wöchentlich Stunden an Schreibarbeit.' },
              { name: 'Sarah Elenor', role: 'Fantasy-Romanautorin', quote: 'Ich nutze HexForge, um die Geographie meiner Romane abzubilden. Die Klimasimulationen sorgen dafür, dass meine Landschaften logisch zusammenpassen.' },
              { name: 'Thorgar Ironbeard', role: 'World Anvil Enthusiast', quote: 'Endlich ein Tool, das so flexibel wie Figma ist, aber die Seele von Herr der Ringe besitzt. Der Foundry VTT-Export ist makellos!' }
            ].map((test, idx) => (
              <div key={idx} className="p-6 rounded-xl bg-[#1B263B]/40 border border-white/10 space-y-4 flex flex-col justify-between backdrop-blur-md">
                <div className="flex gap-1 text-[#D4AF37]">
                  {[...Array(5)].map((_, i) => <Star key={i} size={12} fill="currentColor" />)}
                </div>
                <p className="text-xs text-[#F7F3E9]/80 italic leading-relaxed">"{test.quote}"</p>
                <div className="pt-4 border-t border-white/5 flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-[#1B263B] border border-[#D4AF37]/30 flex items-center justify-center font-bold font-mono text-[#D4AF37] text-[10px]">
                    {test.name[0]}
                  </div>
                  <div>
                    <h5 className="font-semibold text-xs text-[#F7F3E9]">{test.name}</h5>
                    <span className="text-[9px] font-mono text-[#F7F3E9]/40">{test.role}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 bg-[#1B263B]/20 border-t border-[#D4AF37]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
            <span className="text-[10px] font-mono text-[#D4AF37] tracking-widest uppercase">Preistabelle</span>
            <h2 className="text-3xl font-display font-bold">Wähle deine Waffenschmiede</h2>
            <p className="text-xs text-[#F7F3E9]/60">Beginne kostenlos oder schalte die volle Macht künstlicher Intelligenz frei.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {pricing.map((tier, idx) => (
              <div 
                key={idx} 
                className={`p-8 rounded-2xl flex flex-col justify-between relative transition backdrop-blur-md ${tier.active ? 'bg-[#1B263B]/65 border-2 border-[#D4AF37] shadow-xl gold-glow' : 'bg-[#1B263B]/20 border border-white/10'}`}
              >
                {tier.active && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#D4AF37] text-[#0D1B2A] text-[9px] font-bold uppercase tracking-widest">
                    Beliebtestes
                  </span>
                )}
                
                <div className="space-y-4">
                  <div>
                    <h3 className="font-display font-bold text-lg text-[#F7F3E9]">{tier.name}</h3>
                    <p className="text-[10px] text-[#F7F3E9]/40 mt-0.5">{tier.desc}</p>
                  </div>
                  
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-display font-bold text-[#D4AF37]">{tier.price}€</span>
                    <span className="text-[10px] text-[#F7F3E9]/40 font-mono">{tier.period}</span>
                  </div>

                  <ul className="space-y-2 pt-4 border-t border-white/5">
                    {tier.benefits.map((ben, bIdx) => (
                      <li key={bIdx} className="flex items-start gap-2 text-[11px] text-[#F7F3E9]/80">
                        <Check size={12} className="text-[#D4AF37] shrink-0 mt-0.5" />
                        <span>{ben}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-6">
                  <button 
                    onClick={onCreateWorld}
                    className={`w-full py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer ${tier.active ? 'bg-[#D4AF37] text-[#0D1B2A] hover:bg-[#D4AF37]/90 gold-glow' : 'bg-[#1B263B] text-[#F7F3E9] border border-white/10 hover:bg-[#1B263B]/80'}`}
                  >
                    {tier.price === '0' ? 'Kostenlos starten' : 'Abonnieren'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0a121d] py-12 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-[#F7F3E9]/40 font-mono">
          <div className="flex items-center gap-2">
            <Compass className="text-[#D4AF37]" size={16} />
            <span className="font-display font-semibold text-[#F7F3E9]/60">HexForge © 2026</span>
          </div>
          <div className="flex gap-4">
            <span className="hover:text-slate-300 transition cursor-default">Datenschutz</span>
            <span className="hover:text-slate-300 transition cursor-default">Impressum</span>
            <span className="hover:text-slate-300 transition cursor-default">Support</span>
          </div>
          <div className="flex items-center gap-1 text-[10px]">
            <span>Crafted with</span>
            <Heart size={10} className="text-red-500 fill-current" />
            <span>for Gamemasters</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
