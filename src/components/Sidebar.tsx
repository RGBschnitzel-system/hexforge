/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  Compass, LayoutDashboard, Map, Sparkles, FolderKanban, 
  Download, Settings, User, LogOut 
} from 'lucide-react';

interface SidebarProps {
  currentView: 'landing' | 'dashboard' | 'ai_tools' | 'projects' | 'settings';
  onChangeView: (view: 'landing' | 'dashboard' | 'ai_tools' | 'projects' | 'settings') => void;
  userEmail?: string;
  onLogout?: () => void;
  worldName?: string;
}

export default function Sidebar({ 
  currentView, 
  onChangeView, 
  userEmail = 'max.sander2008123@gmail.com',
  onLogout,
  worldName
}: SidebarProps) {
  
  const navItems = [
    { id: 'dashboard', label: 'Welt-Editor', icon: Map },
    { id: 'ai_tools', label: 'AI Schreibstube', icon: Sparkles },
    { id: 'projects', label: 'Projekte', icon: FolderKanban },
    { id: 'settings', label: 'Einstellungen', icon: Settings },
  ] as const;

  return (
    <div className="w-64 h-full bg-[#0D1B2A] border-r border-white/10 flex flex-col justify-between text-[#F7F3E9]/90">
      {/* Top Brand Logo */}
      <div className="p-5 border-b border-white/10 flex items-center gap-3">
        <Compass className="text-[#D4AF37] animate-spin-slow" size={24} />
        <div>
          <h1 className="font-display font-bold text-lg tracking-wider text-[#D4AF37] leading-none">HexForge</h1>
          <span className="text-[9px] font-mono tracking-widest text-[#F7F3E9]/40 uppercase font-bold">Map Studio v1.4</span>
        </div>
      </div>

      {/* Middle Navigation */}
      <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        <div className="px-3 mb-2">
          <span className="text-[10px] font-mono tracking-widest text-[#F7F3E9]/40 uppercase font-bold">Navigation</span>
        </div>
        
        {/* Landing/Home Button */}
        <button
          onClick={() => onChangeView('landing')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition cursor-pointer ${currentView === 'landing' ? 'bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/30 border-l-4 border-l-[#D4AF37]' : 'text-[#F7F3E9]/60 hover:text-[#F7F3E9] hover:bg-white/5'}`}
        >
          <LayoutDashboard size={16} />
          <span>Hauptseite</span>
        </button>

        {navItems.map(item => {
          const Icon = item.icon;
          const active = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onChangeView(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition cursor-pointer ${active ? 'bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/30 border-l-4 border-l-[#D4AF37] shadow-[0_0_15px_rgba(212,175,55,0.1)]' : 'text-[#F7F3E9]/60 hover:text-[#F7F3E9] hover:bg-white/5'}`}
            >
              <Icon size={16} />
              <span>{item.label}</span>
            </button>
          );
        })}

        {worldName && (
          <div className="px-3 pt-6 pb-2 border-t border-white/5 mt-4">
            <span className="text-[9px] font-mono tracking-widest text-[#F7F3E9]/40 uppercase font-bold">Aktuelle Welt</span>
            <div className="mt-1.5 px-3 py-2 rounded bg-[#1B263B]/40 border border-white/10 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-medium text-[#F7F3E9]/80 font-display truncate">{worldName}</span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Profile / Account */}
      <div className="p-4 border-t border-white/10 bg-[#0D1B2A]/90 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#1B263B] border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37] font-bold font-mono text-xs">
            MS
          </div>
          <div className="overflow-hidden">
            <h4 className="text-xs font-semibold text-[#F7F3E9] truncate">{userEmail.split('@')[0]}</h4>
            <p className="text-[9px] font-mono text-[#F7F3E9]/40 truncate">{userEmail}</p>
          </div>
        </div>

        {onLogout && (
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-1.5 px-3 rounded bg-white/5 hover:bg-red-500/10 hover:text-red-400 border border-white/10 text-[10px] font-semibold tracking-wider text-[#F7F3E9]/60 transition cursor-pointer"
          >
            <LogOut size={12} />
            Abmelden / Zurück
          </button>
        )}
      </div>
    </div>
  );
}
