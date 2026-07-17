/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { 
  Hex, MapData, PaintToolType, BiomeType, ElevationType, 
  SettlementType, BrushSettings 
} from '../types';
import { 
  getHexNeighbors, getHexDistance 
} from '../utils/mapGenerator';
import { 
  Undo2, Redo2, Grid, Eye, EyeOff, Compass, ZoomIn, ZoomOut, Maximize2, Download, Info, FileSpreadsheet, FileJson, Image as ImageIcon 
} from 'lucide-react';

const BIOMES_TRANSLATIONS: { [key in BiomeType]: string } = {
  polar: 'Eiswüste',
  tundra: 'Tundra',
  temperate_forest: 'Waldland',
  plains: 'Ebene / Grasland',
  mediterranean: 'Hügelland',
  desert: 'Wüste',
  savanna: 'Savanne',
  rainforest: 'Regenwald',
  swamp: 'Sumpfland',
  volcanic: 'Vulkanland',
  magical: 'Arkaner Hain',
  ocean: 'Tiefsee',
  coast: 'Flachwasser'
};

interface HexMapProps {
  mapData: MapData;
  brushSettings: BrushSettings;
  selectedHex: Hex | null;
  onSelectHex: (hex: Hex | null) => void;
  onUpdateMap: (updater: (prev: MapData) => MapData) => void;
}

export default function HexMap({ 
  mapData, 
  brushSettings, 
  selectedHex, 
  onSelectHex, 
  onUpdateMap 
}: HexMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Viewport/Camera State
  const [panX, setPanX] = useState(50);
  const [panY, setPanY] = useState(50);
  const [zoom, setZoom] = useState(0.8);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const cameraStart = useRef({ x: 0, y: 0 });

  // Display toggles
  const [showGrid, setShowGrid] = useState(true);
  const [showCoordinates, setShowCoordinates] = useState(false);
  const [showFogOfWar, setShowFogOfWar] = useState(false);
  const [layerMode, setLayerMode] = useState<'all' | 'biomes' | 'elevation' | 'political'>('all');
  
  // Enhanced Viewer States
  const [renderTheme, setRenderTheme] = useState<'classic' | 'parchment' | 'hologram' | 'monochrome'>('classic');
  const [showLegend, setShowLegend] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  // Interactive mouse state
  const [hoveredHex, setHoveredHex] = useState<Hex | null>(null);
  const [isPainting, setIsPainting] = useState(false);

  // Undo / Redo history stacks
  const [history, setHistory] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  // Base sizing config
  const hexSize = 24; // base hex radius
  const hexWidth = Math.sqrt(3) * hexSize;
  const hexHeight = 2 * hexSize;

  // Push mapState to history for undo
  const saveToHistory = useCallback((currentMap: MapData) => {
    const serialized = JSON.stringify(currentMap);
    setHistory(prev => {
      // Keep last 30 actions
      const next = [...prev, serialized];
      if (next.length > 30) next.shift();
      return next;
    });
    setRedoStack([]); // Clear redo
  }, []);

  const handleUndo = () => {
    if (history.length === 0) return;
    const previousStateStr = history[history.length - 1];
    const newHistory = history.slice(0, -1);
    
    // Save current state to redo
    setRedoStack(prev => [...prev, JSON.stringify(mapData)]);
    setHistory(newHistory);
    
    const parsed = JSON.parse(previousStateStr) as MapData;
    onUpdateMap(() => parsed);
    if (selectedHex) {
      onSelectHex(parsed.hexes[selectedHex.id] || null);
    }
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextStateStr = redoStack[redoStack.length - 1];
    const newRedo = redoStack.slice(0, -1);
    
    setHistory(prev => [...prev, JSON.stringify(mapData)]);
    setRedoStack(newRedo);
    
    const parsed = JSON.parse(nextStateStr) as MapData;
    onUpdateMap(() => parsed);
    if (selectedHex) {
      onSelectHex(parsed.hexes[selectedHex.id] || null);
    }
  };

  // Convert screen coordinates (mx, my) to column and row with spatial bounding
  const getHexAtScreenCoords = useCallback((mx: number, my: number): Hex | null => {
    const approxRow = Math.round((my - panY) / (hexHeight * 0.75 * zoom));
    const approxCol = Math.round((mx - panX) / (hexWidth * zoom) - (approxRow & 1) * 0.5);

    let closestHex: Hex | null = null;
    let minDist = Infinity;

    // Check approx cell and nearby neighbors
    for (let r = approxRow - 2; r <= approxRow + 2; r++) {
      for (let c = approxCol - 2; c <= approxCol + 2; c++) {
        const key = `${c},${r}`;
        const hex = mapData.hexes[key];
        if (hex) {
          const cx = hexWidth * (hex.col + (hex.row & 1) / 2);
          const cy = hexHeight * 0.75 * hex.row;

          const sx = cx * zoom + panX;
          const sy = cy * zoom + panY;

          const dist = Math.hypot(mx - sx, my - sy);
          if (dist < hexWidth * 0.55 * zoom && dist < minDist) {
            minDist = dist;
            closestHex = hex;
          }
        }
      }
    }

    return closestHex;
  }, [mapData, panX, panY, zoom, hexHeight, hexWidth]);

  // Recenter / fit map to view
  const handleRecenter = useCallback(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    
    const mapW = mapData.cols * hexWidth;
    const mapH = mapData.rows * hexHeight * 0.75;
    
    const scaleX = (canvas.width * 0.8) / mapW;
    const scaleY = (canvas.height * 0.8) / mapH;
    const nextZoom = Math.max(0.2, Math.min(1.5, Math.min(scaleX, scaleY)));
    
    setZoom(nextZoom);
    setPanX((canvas.width - mapW * nextZoom) / 2);
    setPanY((canvas.height - mapH * nextZoom) / 2);
  }, [mapData, hexWidth, hexHeight]);

  useEffect(() => {
    // Initial center fit
    handleRecenter();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapData.cols, mapData.rows]);

  // Handle Resize of canvas parent container with ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;

    const handleResize = () => {
      if (!canvasRef.current || !containerRef.current) return;
      const canvas = canvasRef.current;
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      window.requestAnimationFrame(handleResize);
    });

    resizeObserver.observe(container);
    handleResize(); // trigger initially

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // Biome coloring helper
  const getBiomeColor = (biome: BiomeType, mode: string, hasKingdom: boolean, kColor?: string): string => {
    if (mode === 'political' || (mode === 'all' && hasKingdom && kColor)) {
      if (renderTheme === 'monochrome') return '#1C1917';
      return kColor || '#CBD5E1';
    }

    if (renderTheme === 'parchment') {
      const parchmentColors: { [key in BiomeType]: string } = {
        polar: '#F5F2EB',
        tundra: '#DDD5C7',
        temperate_forest: '#C9D3C0',
        plains: '#E2DAC5',
        mediterranean: '#D0C5B0',
        desert: '#EADCB9',
        savanna: '#EADCB9',
        rainforest: '#B8C5B0',
        swamp: '#C2C8B8',
        volcanic: '#D2C4B9',
        magical: '#DECBE4',
        ocean: '#9BB2A7', // aged olive/slate water
        coast: '#B5C4B0'
      };
      if (mode === 'elevation') {
        return '#8D6E63'; // rich leather brown
      }
      return parchmentColors[biome] || '#EFE5C9';
    }

    if (renderTheme === 'hologram') {
      const hologramColors: { [key in BiomeType]: string } = {
        polar: 'rgba(255, 255, 255, 0.08)',
        tundra: 'rgba(165, 180, 252, 0.1)',
        temperate_forest: 'rgba(52, 211, 153, 0.1)',
        plains: 'rgba(110, 231, 183, 0.05)',
        mediterranean: 'rgba(139, 92, 246, 0.08)',
        desert: 'rgba(245, 158, 11, 0.08)',
        savanna: 'rgba(245, 158, 11, 0.08)',
        rainforest: 'rgba(16, 185, 129, 0.12)',
        swamp: 'rgba(5, 150, 105, 0.08)',
        volcanic: 'rgba(239, 68, 68, 0.12)',
        magical: 'rgba(167, 139, 250, 0.15)',
        ocean: '#020C1B',
        coast: '#04203D'
      };
      if (mode === 'elevation') {
        return '#0F172A';
      }
      return hologramColors[biome] || '#020617';
    }

    if (renderTheme === 'monochrome') {
      const monochromeColors: { [key in BiomeType]: string } = {
        polar: '#FFFFFF',
        tundra: '#F3F4F6',
        temperate_forest: '#E5E7EB',
        plains: '#FAFAFA',
        mediterranean: '#EBEBEB',
        desert: '#FAFAFA',
        savanna: '#FAFAFA',
        rainforest: '#D1D5DB',
        swamp: '#E5E7EB',
        volcanic: '#CCCCCC',
        magical: '#F3F4F6',
        ocean: '#E2E8F0',
        coast: '#EDF2F7'
      };
      if (mode === 'elevation') {
        return '#E5E7EB';
      }
      return monochromeColors[biome] || '#FAF9F6';
    }

    // Default Classic Biomes
    const biomes: { [key in BiomeType]: string } = {
      polar: '#F1F5F9',            // Ice cap (bright grey/white)
      tundra: '#CBD5E1',           // Sage tundra (muted bluish grey)
      temperate_forest: '#3A5F43',  // Dark leafy green
      plains: '#88A070',           // Soft yellow-green
      mediterranean: '#A9BA9D',     // Olive warm grey
      desert: '#E9C46A',           // Golden sand
      savanna: '#DDA15E',          // Muted orange-yellow
      rainforest: '#1E4620',       // Dark jungle green
      swamp: '#4F5D2F',            // Dark brown moss green
      volcanic: '#2C3539',         // Basalt grey
      magical: '#3F37C9',          // Electric arcane blue-purple
      ocean: '#1B4965',            // Rich ocean blue
      coast: '#62B6CB'             // Coastal sand aqua
    };

    if (mode === 'elevation') {
      return '#334155'; // unified ground in elevation-shading mode
    }

    return biomes[biome] || '#888888';
  };

  // Render loop
  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear background depending on theme
    if (renderTheme === 'parchment') {
      ctx.fillStyle = '#DFD3C3';
    } else if (renderTheme === 'hologram') {
      ctx.fillStyle = '#02050E';
    } else if (renderTheme === 'monochrome') {
      ctx.fillStyle = '#FAF9F6';
    } else {
      ctx.fillStyle = '#070F15'; // Classic Space/RPG background dark
    }
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const cols = mapData.cols;
    const rows = mapData.rows;

    // Viewport Culling calculations: Determine bounds of visible cells in screen space
    const padding = Math.max(150, hexWidth * zoom * 1.5); // dynamic margin based on zoom and hex size
    const minVisX = -padding;
    const maxVisX = canvas.width + padding;
    const minVisY = -padding;
    const maxVisY = canvas.height + padding;

    // Highly Optimized: Direct O(1) bound calculations for visible rows and columns
    const rowStep = hexHeight * 0.75 * zoom;
    const minR = Math.max(0, Math.floor((minVisY - panY) / rowStep) - 1);
    const maxR = Math.min(rows - 1, Math.ceil((maxVisY - panY) / rowStep) + 1);

    const colStep = hexWidth * zoom;
    const minC = Math.max(0, Math.floor((minVisX - panX) / colStep) - 2);
    const maxC = Math.min(cols - 1, Math.ceil((maxVisX - panX) / colStep) + 2);

    // Render Hexes (Only iterating over visible portion for buttery-smooth performance)
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const key = `${c},${r}`;
        const hex = mapData.hexes[key];
        if (!hex) continue;

        // Center calculation
        const cx = hexWidth * (hex.col + (hex.row & 1) / 2);
        const cy = hexHeight * 0.75 * hex.row;

        // Apply camera zoom & pan
        const sx = cx * zoom + panX;
        const sy = cy * zoom + panY;

        // Culling Check using screen space bounds
        if (sx < minVisX || sx > maxVisX || sy < minVisY || sy > maxVisY) {
          continue;
        }

        const currentHexSize = hexSize * zoom;

        // Fog of War masking
        const isDiscovered = !showFogOfWar || hex.discovered;

        // Begin hexagon drawing
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const angle_rad = (Math.PI / 180) * (60 * i - 30);
          ctx.lineTo(sx + currentHexSize * Math.cos(angle_rad), sy + currentHexSize * Math.sin(angle_rad));
        }
        ctx.closePath();

        if (isDiscovered) {
          // Find kingdom details
          const kingdom = mapData.kingdoms.find(k => k.id === hex.kingdomId);
          ctx.fillStyle = getBiomeColor(hex.biome, layerMode, !!hex.kingdomId, kingdom?.color);
          ctx.fill();

          // Render Elevation Details (Mountains, hills)
          if (layerMode === 'elevation' || layerMode === 'all') {
            const hVal = hex.elevationValue;
            
            // Draw custom isometric mountain peaks
            if (hex.elevation === 'mountain' || hex.elevation === 'extreme') {
              const peakH = hex.elevation === 'extreme' ? currentHexSize * 0.9 : currentHexSize * 0.6;
              const baseW = currentHexSize * 0.85;

              // Mountain Shading adapt to render style
              let mountainLight = hex.biome === 'polar' ? '#E2E8F0' : '#475569';
              let mountainDark = hex.biome === 'polar' ? '#94A3B8' : '#1E293B';
              let capColor = '#FFFFFF';

              if (renderTheme === 'parchment') {
                mountainLight = '#D7CCC8';
                mountainDark = '#5C4033';
                capColor = '#F5F2EB';
              } else if (renderTheme === 'hologram') {
                mountainLight = 'rgba(167, 139, 250, 0.4)';
                mountainDark = '#00F5FF';
                capColor = '#EC4899';
              } else if (renderTheme === 'monochrome') {
                mountainLight = '#ECECEC';
                mountainDark = '#1C1917';
                capColor = '#FFFFFF';
              }

              ctx.fillStyle = mountainLight;
              ctx.beginPath();
              ctx.moveTo(sx, sy - peakH);
              ctx.lineTo(sx - baseW * 0.5, sy + peakH * 0.2);
              ctx.lineTo(sx, sy + peakH * 0.3);
              ctx.closePath();
              ctx.fill();

              ctx.fillStyle = mountainDark;
              ctx.beginPath();
              ctx.moveTo(sx, sy - peakH);
              ctx.lineTo(sx + baseW * 0.5, sy + peakH * 0.2);
              ctx.lineTo(sx, sy + peakH * 0.3);
              ctx.closePath();
              ctx.fill();

              // Snowy cap for extreme peaks
              if (hex.elevation === 'extreme') {
                ctx.fillStyle = capColor;
                ctx.beginPath();
                ctx.moveTo(sx, sy - peakH);
                ctx.lineTo(sx - baseW * 0.15, sy - peakH * 0.6);
                ctx.lineTo(sx + baseW * 0.15, sy - peakH * 0.6);
                ctx.closePath();
                ctx.fill();
              }
            } 
            // Draw soft round hill humps
            else if (hex.elevation === 'hills') {
              let hillFill = 'rgba(15, 23, 42, 0.25)';
              let hillStroke = 'rgba(255, 255, 255, 0.15)';

              if (renderTheme === 'parchment') {
                hillFill = 'rgba(141, 110, 99, 0.15)';
                hillStroke = '#5C4033';
              } else if (renderTheme === 'hologram') {
                hillFill = 'rgba(6, 182, 212, 0.1)';
                hillStroke = '#00F5FF';
              } else if (renderTheme === 'monochrome') {
                hillFill = 'transparent';
                hillStroke = '#1C1917';
              }

              ctx.fillStyle = hillFill;
              ctx.strokeStyle = hillStroke;
              ctx.lineWidth = Math.max(1, 1.5 * zoom);

              ctx.beginPath();
              ctx.arc(sx - currentHexSize * 0.25, sy + currentHexSize * 0.15, currentHexSize * 0.3, Math.PI, 0);
              ctx.fill();
              ctx.stroke();

              ctx.beginPath();
              ctx.arc(sx + currentHexSize * 0.15, sy + currentHexSize * 0.25, currentHexSize * 0.25, Math.PI, 0);
              ctx.fill();
              ctx.stroke();
            }
          }

          // Render Forest Overlay: Small green tree stamps
          if (layerMode === 'all' && (hex.biome === 'temperate_forest' || hex.biome === 'rainforest')) {
            let treeLeaf = hex.biome === 'rainforest' ? '#14532D' : '#166534';
            let treeTrunk = '#78350F';

            if (renderTheme === 'parchment') {
              treeLeaf = '#8F9B81';
              treeTrunk = '#5C4033';
            } else if (renderTheme === 'hologram') {
              treeLeaf = 'rgba(16, 185, 129, 0.6)';
              treeTrunk = '#00F5FF';
            } else if (renderTheme === 'monochrome') {
              treeLeaf = '#E5E7EB';
              treeTrunk = '#1C1917';
            }

            ctx.fillStyle = treeLeaf;
            const drawTree = (tx: number, ty: number, ts: number) => {
              ctx.beginPath();
              ctx.moveTo(tx, ty - ts);
              ctx.lineTo(tx - ts * 0.5, ty + ts * 0.5);
              ctx.lineTo(tx + ts * 0.5, ty + ts * 0.5);
              ctx.closePath();
              ctx.fill();
              
              if (renderTheme !== 'hologram') {
                ctx.strokeStyle = renderTheme === 'parchment' || renderTheme === 'monochrome' ? '#1C1917' : 'rgba(0,0,0,0.15)';
                ctx.lineWidth = Math.max(0.5, 0.8 * zoom);
                ctx.stroke();
              }

              // Trunk
              ctx.fillStyle = treeTrunk;
              ctx.fillRect(tx - ts * 0.1, ty + ts * 0.5, ts * 0.2, ts * 0.3);
              ctx.fillStyle = treeLeaf;
            };

            const tSize = currentHexSize * 0.22;
            drawTree(sx, sy - currentHexSize * 0.1, tSize);
            drawTree(sx - currentHexSize * 0.3, sy + currentHexSize * 0.2, tSize);
            drawTree(sx + currentHexSize * 0.3, sy + currentHexSize * 0.2, tSize);
          }

          // Lava veins for Volcanic biome
          if (layerMode === 'all' && hex.biome === 'volcanic') {
            ctx.strokeStyle = renderTheme === 'hologram' ? '#FF007F' : renderTheme === 'parchment' || renderTheme === 'monochrome' ? '#1C1917' : '#EF4444';
            ctx.lineWidth = Math.max(1, 2 * zoom);
            ctx.beginPath();
            ctx.moveTo(sx - currentHexSize * 0.3, sy + currentHexSize * 0.2);
            ctx.lineTo(sx + currentHexSize * 0.3, sy - currentHexSize * 0.2);
            ctx.stroke();
            
            // tiny ash smoke cloud
            ctx.fillStyle = renderTheme === 'parchment' ? '#8D6E63' : renderTheme === 'hologram' ? 'rgba(236, 72, 153, 0.3)' : '#4B5563';
            ctx.beginPath();
            ctx.arc(sx - currentHexSize * 0.05, sy - currentHexSize * 0.4, currentHexSize * 0.12, 0, Math.PI * 2);
            ctx.fill();
          }

          // Arcane swirls for Magical biome
          if (layerMode === 'all' && hex.biome === 'magical') {
            ctx.strokeStyle = renderTheme === 'hologram' ? '#F43F5E' : renderTheme === 'parchment' || renderTheme === 'monochrome' ? '#5C4033' : '#A78BFA';
            ctx.lineWidth = Math.max(1, 1.5 * zoom);
            ctx.beginPath();
            ctx.arc(sx, sy, currentHexSize * 0.3, 0, Math.PI * 1.5);
            ctx.stroke();
          }

          // Rivers drawing (flowing downhill line)
          if (hex.river && layerMode === 'all') {
            let riverColor = '#38BDF8';
            if (renderTheme === 'parchment') riverColor = '#4E342E';
            else if (renderTheme === 'hologram') riverColor = '#00F5FF';
            else if (renderTheme === 'monochrome') riverColor = '#1C1917';

            ctx.strokeStyle = riverColor;
            ctx.lineWidth = Math.max(2, 3.5 * zoom);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sx - currentHexSize * 0.3, sy + currentHexSize * 0.3);
            ctx.lineTo(sx + currentHexSize * 0.3, sy - currentHexSize * 0.3);
            ctx.stroke();
          }

          // Roads drawing (dashed line connecting centers)
          if (hex.road && layerMode === 'all') {
            let roadColor = '#F1F5F9';
            if (renderTheme === 'parchment') roadColor = '#8D6E63';
            else if (renderTheme === 'hologram') roadColor = '#EC4899';
            else if (renderTheme === 'monochrome') roadColor = '#78716C';

            ctx.strokeStyle = roadColor;
            ctx.lineWidth = Math.max(1, 1.8 * zoom);
            ctx.setLineDash([Math.max(2, 4 * zoom), Math.max(2, 3 * zoom)]);
            ctx.beginPath();
            ctx.moveTo(sx - currentHexSize * 0.4, sy);
            ctx.lineTo(sx + currentHexSize * 0.4, sy);
            ctx.stroke();
            ctx.setLineDash([]); // clear dash
          }

          // Draw custom markers for settlements
          if (hex.settlement && layerMode === 'all') {
            const set = hex.settlement;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            // Resolve themed colors for settlements
            let capitalFill = '#D4AF37';
            let townFill = '#E2E8F0';
            let villageFill = '#E5E7EB';
            let castleFill = '#64748B';
            let roofColor = '#B23A48';

            if (renderTheme === 'parchment') {
              capitalFill = '#8B4513';
              townFill = '#DDD5C7';
              villageFill = '#EFEBE9';
              castleFill = '#5D4037';
              roofColor = '#A1887F';
            } else if (renderTheme === 'hologram') {
              capitalFill = '#EC4899';
              townFill = '#00F5FF';
              villageFill = '#10B981';
              castleFill = '#F59E0B';
              roofColor = '#3B82F6';
            } else if (renderTheme === 'monochrome') {
              capitalFill = '#FFFFFF';
              townFill = '#F3F4F6';
              villageFill = '#FFFFFF';
              castleFill = '#E5E7EB';
              roofColor = '#1C1917';
            }

            // Draw settlement base
            if (set.type === 'capital') {
              ctx.fillStyle = capitalFill;
              ctx.beginPath();
              ctx.rect(sx - currentHexSize * 0.35, sy - currentHexSize * 0.35, currentHexSize * 0.7, currentHexSize * 0.5);
              ctx.fill();
              
              if (renderTheme === 'parchment' || renderTheme === 'monochrome') {
                ctx.strokeStyle = '#1C1917';
                ctx.lineWidth = Math.max(1, 1 * zoom);
                ctx.stroke();
              }

              // Crown spikes
              ctx.beginPath();
              ctx.moveTo(sx - currentHexSize * 0.35, sy - currentHexSize * 0.35);
              ctx.lineTo(sx - currentHexSize * 0.35, sy - currentHexSize * 0.5);
              ctx.lineTo(sx - currentHexSize * 0.12, sy - currentHexSize * 0.35);
              ctx.lineTo(sx, sy - currentHexSize * 0.55);
              ctx.lineTo(sx + currentHexSize * 0.12, sy - currentHexSize * 0.35);
              ctx.lineTo(sx + currentHexSize * 0.35, sy - currentHexSize * 0.5);
              ctx.lineTo(sx + currentHexSize * 0.35, sy - currentHexSize * 0.35);
              ctx.closePath();
              ctx.fill();

              if (renderTheme === 'parchment' || renderTheme === 'monochrome') {
                ctx.stroke();
              }
            } else if (set.type === 'town') {
              ctx.fillStyle = townFill;
              // Draw cottage rows
              const drawHouse = (hx: number, hy: number, hs: number) => {
                ctx.fillRect(hx - hs * 0.5, hy, hs, hs);
                ctx.beginPath();
                ctx.moveTo(hx - hs * 0.6, hy);
                ctx.lineTo(hx, hy - hs * 0.6);
                ctx.lineTo(hx + hs * 0.6, hy);
                ctx.fillStyle = roofColor;
                ctx.fill();
                
                if (renderTheme === 'parchment' || renderTheme === 'monochrome') {
                  ctx.strokeStyle = '#1C1917';
                  ctx.lineWidth = Math.max(0.5, 0.7 * zoom);
                  ctx.stroke();
                }
                ctx.fillStyle = townFill;
              };
              drawHouse(sx, sy - currentHexSize * 0.15, currentHexSize * 0.2);
              drawHouse(sx - currentHexSize * 0.25, sy + currentHexSize * 0.15, currentHexSize * 0.15);
              drawHouse(sx + currentHexSize * 0.25, sy + currentHexSize * 0.15, currentHexSize * 0.15);
            } else if (set.type === 'village') {
              ctx.fillStyle = villageFill;
              ctx.fillRect(sx - currentHexSize * 0.15, sy, currentHexSize * 0.3, currentHexSize * 0.25);
              
              if (renderTheme === 'parchment' || renderTheme === 'monochrome') {
                ctx.strokeStyle = '#1C1917';
                ctx.lineWidth = Math.max(0.5, 0.7 * zoom);
                ctx.strokeRect(sx - currentHexSize * 0.15, sy, currentHexSize * 0.3, currentHexSize * 0.25);
              }

              ctx.beginPath();
              ctx.moveTo(sx - currentHexSize * 0.22, sy);
              ctx.lineTo(sx, sy - currentHexSize * 0.22);
              ctx.lineTo(sx + currentHexSize * 0.22, sy);
              ctx.closePath();
              ctx.fillStyle = roofColor;
              ctx.fill();

              if (renderTheme === 'parchment' || renderTheme === 'monochrome') {
                ctx.strokeStyle = '#1C1917';
                ctx.lineWidth = Math.max(0.5, 0.7 * zoom);
                ctx.stroke();
              }
            } else if (set.type === 'castle') {
              // Draw stone keep tower
              ctx.fillStyle = castleFill;
              ctx.fillRect(sx - currentHexSize * 0.15, sy - currentHexSize * 0.3, currentHexSize * 0.3, currentHexSize * 0.55);
              
              if (renderTheme === 'parchment' || renderTheme === 'monochrome') {
                ctx.strokeStyle = '#1C1917';
                ctx.lineWidth = Math.max(1, 1 * zoom);
                ctx.strokeRect(sx - currentHexSize * 0.15, sy - currentHexSize * 0.3, currentHexSize * 0.3, currentHexSize * 0.55);
              }

              // Battlements
              ctx.fillStyle = renderTheme === 'monochrome' ? '#FFFFFF' : '#334155';
              ctx.fillRect(sx - currentHexSize * 0.18, sy - currentHexSize * 0.38, currentHexSize * 0.36, currentHexSize * 0.1);
              
              if (renderTheme === 'parchment' || renderTheme === 'monochrome') {
                ctx.strokeStyle = '#1C1917';
                ctx.strokeRect(sx - currentHexSize * 0.18, sy - currentHexSize * 0.38, currentHexSize * 0.36, currentHexSize * 0.1);
              }

              // shield icon overlay
              ctx.fillStyle = roofColor;
              ctx.beginPath();
              ctx.arc(sx, sy, currentHexSize * 0.1, 0, Math.PI, false);
              ctx.fill();
            } else if (set.type === 'dungeon') {
              // Spiked portal
              ctx.strokeStyle = renderTheme === 'hologram' ? '#FF007F' : renderTheme === 'monochrome' ? '#1C1917' : '#EF4444';
              ctx.lineWidth = Math.max(1.5, 2 * zoom);
              ctx.beginPath();
              ctx.arc(sx, sy, currentHexSize * 0.25, 0, Math.PI, true);
              ctx.stroke();
              
              ctx.fillStyle = renderTheme === 'hologram' ? '#FF007F' : renderTheme === 'monochrome' ? '#1C1917' : '#EF4444';
              ctx.beginPath();
              ctx.moveTo(sx, sy + currentHexSize * 0.25);
              ctx.lineTo(sx - currentHexSize * 0.1, sy);
              ctx.lineTo(sx + currentHexSize * 0.1, sy);
              ctx.closePath();
              ctx.fill();
            } else if (set.type === 'magic_zone') {
              // Glowing sphere
              const radGlow = ctx.createRadialGradient(sx, sy, 2, sx, sy, currentHexSize * 0.45);
              radGlow.addColorStop(0, '#FFFFFF');
              radGlow.addColorStop(0.3, renderTheme === 'hologram' ? '#00F5FF' : renderTheme === 'parchment' ? '#D7CCC8' : '#A78BFA');
              radGlow.addColorStop(1, 'rgba(167, 139, 250, 0)');
              ctx.fillStyle = radGlow;
              ctx.beginPath();
              ctx.arc(sx, sy, currentHexSize * 0.45, 0, Math.PI * 2);
              ctx.fill();
            } else if (set.type === 'ruin') {
              // Collapsed stone pillars
              ctx.fillStyle = renderTheme === 'monochrome' ? '#CCCCCC' : '#94A3B8';
              ctx.fillRect(sx - currentHexSize * 0.2, sy + currentHexSize * 0.15, currentHexSize * 0.4, currentHexSize * 0.1);
              
              if (renderTheme === 'parchment' || renderTheme === 'monochrome') {
                ctx.strokeStyle = '#1C1917';
                ctx.lineWidth = 0.8;
                ctx.strokeRect(sx - currentHexSize * 0.2, sy + currentHexSize * 0.15, currentHexSize * 0.4, currentHexSize * 0.1);
              }

              // Standing column
              ctx.translate(sx - currentHexSize * 0.1, sy - currentHexSize * 0.1);
              ctx.rotate(0.25);
              ctx.fillStyle = renderTheme === 'monochrome' ? '#E5E7EB' : '#64748B';
              ctx.fillRect(-currentHexSize * 0.05, -currentHexSize * 0.2, currentHexSize * 0.1, currentHexSize * 0.4);
              
              if (renderTheme === 'parchment' || renderTheme === 'monochrome') {
                ctx.strokeStyle = '#1C1917';
                ctx.strokeRect(-currentHexSize * 0.05, -currentHexSize * 0.2, currentHexSize * 0.1, currentHexSize * 0.4);
              }

              ctx.rotate(-0.25);
              ctx.translate(-(sx - currentHexSize * 0.1), -(sy - currentHexSize * 0.1));
            } else if (set.type === 'monster_lair') {
              ctx.strokeStyle = renderTheme === 'monochrome' ? '#1C1917' : '#B45309';
              ctx.lineWidth = Math.max(1, 2 * zoom);
              ctx.beginPath();
              ctx.moveTo(sx - currentHexSize * 0.25, sy + currentHexSize * 0.25);
              ctx.lineTo(sx, sy - currentHexSize * 0.2);
              ctx.lineTo(sx + currentHexSize * 0.25, sy + currentHexSize * 0.25);
              ctx.stroke();

              ctx.beginPath();
              ctx.arc(sx, sy + currentHexSize * 0.1, currentHexSize * 0.1, 0, Math.PI * 2);
              ctx.fillStyle = renderTheme === 'monochrome' ? '#1C1917' : '#78350F';
              ctx.fill();
            }

            // Settlement Names text rendering with theme adaptations
            if (zoom >= 0.5) {
              let textLabelColor = '#F7F3E9';
              let textShadowColor = '#000000';

              if (renderTheme === 'parchment') {
                textLabelColor = '#3E2723';
                textShadowColor = '#FFFFFF';
              } else if (renderTheme === 'hologram') {
                textLabelColor = '#00F5FF';
                textShadowColor = 'rgba(0, 245, 255, 0.5)';
              } else if (renderTheme === 'monochrome') {
                textLabelColor = '#1C1917';
                textShadowColor = '#FFFFFF';
              }

              ctx.fillStyle = textLabelColor;
              ctx.font = `bold ${Math.max(8, 10 * zoom)}px 'Space Grotesk', sans-serif`;
              ctx.shadowColor = textShadowColor;
              ctx.shadowBlur = renderTheme === 'hologram' ? 8 : 4;
              ctx.fillText(set.name, sx, sy + currentHexSize * 0.58);
              ctx.shadowBlur = 0; // reset shadow
            }
          }

          // Render border overlays for Political Mode
          if (layerMode === 'political' && hex.kingdomId) {
            const neighbors = getHexNeighbors(hex.col, hex.row, cols, rows);
            ctx.strokeStyle = '#D4AF37'; // royal borders
            ctx.lineWidth = Math.max(1.5, 2.5 * zoom);

            for (let i = 0; i < 6; i++) {
              const dirOffset = getNeighborIndexInDirection(i);
              const nc = hex.col + dirOffset.dc;
              const nr = hex.row + dirOffset.dr;
              const nHex = mapData.hexes[`${nc},${nr}`];
              
              // Draw a thick line on edge if neighboring tile belongs to a different owner
              if (!nHex || nHex.kingdomId !== hex.kingdomId) {
                const angle1 = (Math.PI / 180) * (60 * i - 30);
                const angle2 = (Math.PI / 180) * (60 * (i + 1) - 30);
                ctx.beginPath();
                ctx.moveTo(sx + currentHexSize * Math.cos(angle1), sy + currentHexSize * Math.sin(angle1));
                ctx.lineTo(sx + currentHexSize * Math.cos(angle2), sy + currentHexSize * Math.sin(angle2));
                ctx.stroke();
              }
            }
          }
        } else {
          // Unexplored Fog of War drawing
          let fowFill = '#111827';
          let fowLineColor = 'rgba(255, 255, 255, 0.04)';
          if (renderTheme === 'parchment') {
            fowFill = '#5D4037';
            fowLineColor = 'rgba(255, 255, 255, 0.15)';
          } else if (renderTheme === 'hologram') {
            fowFill = '#030712';
            fowLineColor = 'rgba(6, 182, 212, 0.08)';
          } else if (renderTheme === 'monochrome') {
            fowFill = '#E7E5E4';
            fowLineColor = 'rgba(0, 0, 0, 0.1)';
          }

          ctx.fillStyle = fowFill; // Dark shroud
          ctx.fill();

          // draw sketchy diagonal lines
          ctx.strokeStyle = fowLineColor;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx - currentHexSize * 0.4, sy - currentHexSize * 0.4);
          ctx.lineTo(sx + currentHexSize * 0.4, sy + currentHexSize * 0.4);
          ctx.stroke();
        }

        // Render Hex Grid Borders
        if (showGrid) {
          let gridColor = 'rgba(255, 255, 255, 0.08)';
          let selectedColor = 'rgba(212, 175, 55, 0.85)';

          if (renderTheme === 'parchment') {
            gridColor = 'rgba(101, 67, 33, 0.12)';
            selectedColor = 'rgba(139, 69, 19, 0.85)';
          } else if (renderTheme === 'hologram') {
            gridColor = 'rgba(6, 182, 212, 0.14)';
            selectedColor = '#EC4899';
          } else if (renderTheme === 'monochrome') {
            gridColor = 'rgba(0, 0, 0, 0.06)';
            selectedColor = '#1C1917';
          }

          ctx.strokeStyle = selectedHex?.id === hex.id ? selectedColor : gridColor;
          ctx.lineWidth = selectedHex?.id === hex.id ? Math.max(1.5, 2.5 * zoom) : 1;
          
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const angle_rad = (Math.PI / 180) * (60 * i - 30);
            ctx.lineTo(sx + currentHexSize * Math.cos(angle_rad), sy + currentHexSize * Math.sin(angle_rad));
          }
          ctx.closePath();
          ctx.stroke();
        }

        // Render coordinates text if checked
        if (showCoordinates && zoom > 0.6) {
          let coordsColor = isDiscovered ? 'rgba(255, 255, 255, 0.35)' : 'rgba(255, 255, 255, 0.1)';
          if (renderTheme === 'parchment') {
            coordsColor = isDiscovered ? 'rgba(92, 64, 51, 0.4)' : 'rgba(92, 64, 51, 0.15)';
          } else if (renderTheme === 'hologram') {
            coordsColor = isDiscovered ? 'rgba(0, 245, 255, 0.4)' : 'rgba(0, 245, 255, 0.15)';
          } else if (renderTheme === 'monochrome') {
            coordsColor = isDiscovered ? 'rgba(0, 0, 0, 0.4)' : 'rgba(0, 0, 0, 0.1)';
          }

          ctx.fillStyle = coordsColor;
          ctx.font = `${Math.max(6, 8 * zoom)}px 'JetBrains Mono', monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${hex.col},${hex.row}`, sx, sy - (hex.settlement ? currentHexSize * 0.5 : 0));
        }
      }
    }

    // Secondary layer drawing: draw the brush preview circle when hovering
    if (hoveredHex && brushSettings.tool !== 'select' && brushSettings.tool !== 'pan') {
      const cx = hexWidth * (hoveredHex.col + (hoveredHex.row & 1) / 2);
      const cy = hexHeight * 0.75 * hoveredHex.row;
      const sx = cx * zoom + panX;
      const sy = cy * zoom + panY;
      
      const rSize = hexSize * zoom * (brushSettings.radius === 2 ? 2.5 : (brushSettings.radius === 3 ? 4.2 : 1.25));

      ctx.strokeStyle = 'rgba(214, 175, 55, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(sx, sy, rSize, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw active rectangle selection box if in progress (Not implemented fully for simplicity, brush bounds are preferred)

  }, [
    mapData, zoom, panX, panY, showGrid, showCoordinates, 
    showFogOfWar, layerMode, selectedHex, hoveredHex, brushSettings, hexHeight, hexWidth, renderTheme
  ]);

  // Helper direction map
  const getNeighborIndexInDirection = (i: number) => {
    // Standard pointy hex neighbors directions
    const dirsOdd = [
      { dc: 1, dr: 0 },   // E
      { dc: 1, dr: 1 },   // SE
      { dc: 0, dr: 1 },   // SW
      { dc: -1, dr: 0 },  // W
      { dc: 0, dr: -1 },  // NW
      { dc: 1, dr: -1 }   // NE
    ];
    return dirsOdd[i];
  };

  // Canvas Mouse interaction handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button === 1 || brushSettings.tool === 'pan' || e.shiftKey) {
      // Middle click, Pan Tool or Shift Drag -> Pan Camera
      setIsDragging(true);
      dragStart.current = { x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY };
      cameraStart.current = { x: panX, y: panY };
    } else {
      // Click selection or Painting
      const rect = e.currentTarget.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      
      const clicked = getHexAtScreenCoords(mx, my);
      
      if (brushSettings.tool === 'select') {
        onSelectHex(clicked);
      } else {
        // Painting mode activated
        setIsPainting(true);
        saveToHistory(mapData); // Save undo anchor
        if (clicked) {
          applyPaintBrush(clicked);
        }
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (isDragging) {
      const dx = mx - dragStart.current.x;
      const dy = my - dragStart.current.y;
      setPanX(cameraStart.current.x + dx);
      setPanY(cameraStart.current.y + dy);
    } else {
      const hex = getHexAtScreenCoords(mx, my);
      if (hex?.id !== hoveredHex?.id) {
        setHoveredHex(hex);
      }

      if (isPainting && hex) {
        applyPaintBrush(hex);
      }
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setIsPainting(false);
  };

  // Wheel Zoom Centering
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const zoomIntensity = 0.08;
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const zoomFactor = e.deltaY < 0 ? (1 + zoomIntensity) : (1 - zoomIntensity);
    const nextZoom = Math.min(3.0, Math.max(0.18, zoom * zoomFactor));

    const newPanX = mouseX - (mouseX - panX) * (nextZoom / zoom);
    const newPanY = mouseY - (mouseY - panY) * (nextZoom / zoom);

    setZoom(nextZoom);
    setPanX(newPanX);
    setPanY(newPanY);
  };

  // Core Painting Brush logic
  const applyPaintBrush = (centerHex: Hex) => {
    // Get all hexes in brush radius
    const affectedHexIds: string[] = [centerHex.id];

    if (brushSettings.radius > 1) {
      // Find neighbors within distance
      Object.values(mapData.hexes).forEach(h => {
        const dist = getHexDistance(centerHex.q, centerHex.r, h.q, h.r);
        if (dist < brushSettings.radius) {
          affectedHexIds.push(h.id);
        }
      });
    }

    onUpdateMap((prevMap) => {
      const nextHexes = { ...prevMap.hexes };

      affectedHexIds.forEach(id => {
        const target = nextHexes[id];
        if (!target) return;

        // Apply edits depending on brush settings
        switch (brushSettings.tool) {
          case 'brush_biome':
            target.biome = brushSettings.selectedBiome;
            // update elevation logic to align with biomes
            if (brushSettings.selectedBiome === 'ocean' || brushSettings.selectedBiome === 'coast') {
              target.elevation = 'water';
            } else if (target.elevation === 'water') {
              target.elevation = 'flat';
            }
            break;
          case 'brush_elevation':
            target.elevation = brushSettings.selectedElevation;
            if (brushSettings.selectedElevation === 'water') {
              target.biome = 'coast';
            } else if (target.biome === 'ocean' || target.biome === 'coast') {
              target.biome = 'plains';
            }
            break;
          case 'brush_kingdom':
            target.kingdomId = brushSettings.selectedKingdomId;
            break;
          case 'brush_road':
            target.road = true;
            break;
          case 'brush_river':
            target.river = true;
            break;
          case 'brush_settlement':
            target.settlement = {
              type: brushSettings.selectedSettlementType,
              name: brushSettings.selectedSettlementName || `${brushSettings.selectedSettlementType.toUpperCase()}-${target.col},${target.row}`
            };
            target.dangerLevel = 1;
            break;
          case 'brush_fog_reveal':
            target.discovered = true;
            break;
          case 'brush_fog_hide':
            target.discovered = false;
            break;
          case 'delete_feature':
            target.settlement = null;
            target.road = false;
            target.river = false;
            target.resources = [];
            target.customNotes = '';
            break;
        }
      });

      return {
        ...prevMap,
        hexes: nextHexes,
        updatedAt: new Date().toISOString()
      };
    });
  };

  // Zoom slider helper
  const handleZoomIn = () => {
    setZoom(prev => Math.min(3.0, prev + 0.15));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(0.18, prev - 0.15));
  };

  const exportToCSV = () => {
    const headers = [
      'Hex_ID',
      'Spalte_X',
      'Zeile_Y',
      'Axial_Q',
      'Axial_R',
      'Biom_Typ',
      'Hoehenstufe',
      'Hoehenstufe_Wert',
      'Temperatur',
      'Temperatur_Wert',
      'Niederschlag',
      'Niederschlag_Wert',
      'Bevoelkerung',
      'Gefahrenstufe',
      'Koenigreich_ID',
      'Koenigreich_Name',
      'Siedlungstyp',
      'Siedlungsname',
      'Strasse',
      'Fluss',
      'Entdeckt',
      'Ressourcen',
      'Eigene_Notizen'
    ];
    
    const escapeCSV = (val: string | number | boolean | undefined | null): string => {
      if (val === undefined || val === null) return '""';
      const str = String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };

    const rows = Object.values(mapData.hexes).map(hex => {
      const kingdom = mapData.kingdoms.find(k => k.id === hex.kingdomId);
      const kingdomName = kingdom ? kingdom.name : 'Keines';
      const resList = hex.resources.join(';');
      
      return [
        escapeCSV(hex.id),
        hex.col,
        hex.row,
        hex.q,
        hex.r,
        escapeCSV(hex.biome),
        escapeCSV(hex.elevation),
        hex.elevationValue.toFixed(4),
        escapeCSV(hex.temperature),
        hex.temperatureValue.toFixed(4),
        escapeCSV(hex.rainfall),
        hex.rainfallValue.toFixed(4),
        hex.population,
        hex.dangerLevel,
        escapeCSV(hex.kingdomId || 'none'),
        escapeCSV(kingdomName),
        escapeCSV(hex.settlement?.type || 'Keine'),
        escapeCSV(hex.settlement?.name || ''),
        escapeCSV(hex.road ? 'Ja' : 'Nein'),
        escapeCSV(hex.river ? 'Ja' : 'Nein'),
        escapeCSV(hex.discovered ? 'Ja' : 'Nein'),
        escapeCSV(resList),
        escapeCSV(hex.customNotes || '')
      ];
    });
    
    const csvContent = "\uFEFF" + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${mapData.name.replace(/\s+/g, '_')}_daten.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShowExportModal(false);
  };

  const exportToJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(mapData, null, 2));
    const link = document.createElement('a');
    link.setAttribute('href', dataStr);
    link.setAttribute('download', `${mapData.name.replace(/\s+/g, '_')}_hexforge.json`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShowExportModal(false);
  };

  const exportToPNG = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `${mapData.name.replace(/\s+/g, '_')}_karte.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
    setShowExportModal(false);
  };

  return (
    <div className="relative w-full h-full flex flex-col bg-[#0D1B2A]/45 border border-white/10 rounded-xl overflow-hidden shadow-2xl backdrop-blur-sm">
      {/* Top Map Toolbar */}
      <div className="absolute top-4 left-4 z-10 flex flex-wrap gap-2 items-center p-2 rounded-lg bg-[#0D1B2A]/90 border border-white/10 shadow-lg backdrop-blur-md">
        {/* Undo/Redo */}
        <button 
          onClick={handleUndo} 
          disabled={history.length === 0}
          className="p-1.5 rounded bg-[#1B263B] text-[#F7F3E9]/80 hover:text-[#D4AF37] hover:bg-[#1B263B]/80 disabled:opacity-30 disabled:hover:text-[#F7F3E9]/80 transition cursor-pointer"
          title="Rückgängig (Ctrl+Z)"
        >
          <Undo2 size={16} />
        </button>
        <button 
          onClick={handleRedo} 
          disabled={redoStack.length === 0}
          className="p-1.5 rounded bg-[#1B263B] text-[#F7F3E9]/80 hover:text-[#D4AF37] hover:bg-[#1B263B]/80 disabled:opacity-30 disabled:hover:text-[#F7F3E9]/80 transition cursor-pointer"
          title="Wiederholen (Ctrl+Y)"
        >
          <Redo2 size={16} />
        </button>

        <div className="w-px h-6 bg-white/10 mx-1" />

        {/* Layer Select */}
        <span className="text-[10px] font-mono text-[#D4AF37] tracking-widest uppercase ml-1">Ebene:</span>
        <select 
          value={layerMode} 
          onChange={(e: any) => setLayerMode(e.target.value)}
          className="px-2 py-1 text-xs bg-[#0D1B2A] text-[#F7F3E9]/90 border border-white/10 rounded hover:border-[#D4AF37]/40 outline-none cursor-pointer transition"
        >
          <option value="all">Standard RPG</option>
          <option value="biomes">Nur Biome</option>
          <option value="elevation">Höhenstufen</option>
          <option value="political">Politisch (Machtbereiche)</option>
        </select>

        <div className="w-px h-6 bg-white/10 mx-1" />

        {/* Toggles */}
        <button 
          onClick={() => setShowGrid(!showGrid)} 
          className={`p-1.5 rounded transition cursor-pointer ${showGrid ? 'bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/30' : 'bg-[#1B263B] text-[#F7F3E9]/65 border border-transparent hover:bg-[#1B263B]/80'}`}
          title="Gitter an/aus"
        >
          <Grid size={16} />
        </button>
        <button 
          onClick={() => setShowCoordinates(!showCoordinates)} 
          className={`p-1.5 rounded transition cursor-pointer ${showCoordinates ? 'bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/30' : 'bg-[#1B263B] text-[#F7F3E9]/65 border border-transparent hover:bg-[#1B263B]/80'}`}
          title="Koordinaten einblenden"
        >
          <span className="text-[10px] font-bold font-mono px-0.5">X,Y</span>
        </button>
        <button 
          onClick={() => setShowFogOfWar(!showFogOfWar)} 
          className={`p-1.5 rounded transition cursor-pointer ${showFogOfWar ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30' : 'bg-[#1B263B] text-[#F7F3E9]/65 border border-transparent hover:bg-[#1B263B]/80'}`}
          title="Nebel des Krieges (Fog of War)"
        >
          {showFogOfWar ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>

        <div className="w-px h-6 bg-white/10 mx-1" />

        {/* Theme select */}
        <span className="text-[10px] font-mono text-[#D4AF37] tracking-widest uppercase ml-1">Stil:</span>
        <select 
          value={renderTheme} 
          onChange={(e: any) => setRenderTheme(e.target.value)}
          className="px-2 py-1 text-xs bg-[#0D1B2A] text-[#F7F3E9]/90 border border-white/10 rounded hover:border-[#D4AF37]/40 outline-none cursor-pointer transition"
        >
          <option value="classic">Klassisch RPG</option>
          <option value="parchment">Pergament (Antik)</option>
          <option value="hologram">Hologramm (Neon)</option>
          <option value="monochrome">Monochrom (Entwurf)</option>
        </select>

        <div className="w-px h-6 bg-white/10 mx-1" />

        {/* Legend Button */}
        <button 
          onClick={() => setShowLegend(!showLegend)} 
          className={`p-1.5 rounded transition cursor-pointer ${showLegend ? 'bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40' : 'bg-[#1B263B] text-[#F7F3E9]/80 border border-transparent hover:text-[#D4AF37]'}`}
          title="Legende einblenden"
        >
          <Info size={16} />
        </button>

        <div className="w-px h-6 bg-white/10 mx-1" />

        {/* Export Button */}
        <button 
          onClick={() => {
            setShowExportModal(!showExportModal);
            setShowLegend(false);
          }} 
          className={`p-1.5 rounded transition cursor-pointer ${showExportModal ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' : 'bg-[#1B263B] text-[#F7F3E9]/80 border border-transparent hover:text-emerald-400'}`}
          title="Karte & Daten exportieren"
        >
          <Download size={16} />
        </button>

        <div className="w-px h-6 bg-white/10 mx-1" />

        {/* Recenter & Zoom */}
        <button 
          onClick={handleRecenter} 
          className="p-1.5 rounded bg-[#1B263B] text-[#F7F3E9]/80 hover:text-[#D4AF37] hover:bg-[#1B263B]/80 transition cursor-pointer"
          title="Karte einpassen"
        >
          <Maximize2 size={16} />
        </button>
        <button 
          onClick={handleZoomOut} 
          className="p-1.5 rounded bg-[#1B263B] text-[#F7F3E9]/80 hover:text-[#D4AF37] hover:bg-[#1B263B]/80 transition cursor-pointer"
          title="Herauszoomen"
        >
          <ZoomOut size={16} />
        </button>
        <span className="text-xs font-mono text-[#F7F3E9]/60 px-1 w-10 text-center">{Math.round(zoom * 100)}%</span>
        <button 
          onClick={handleZoomIn} 
          className="p-1.5 rounded bg-[#1B263B] text-[#F7F3E9]/80 hover:text-[#D4AF37] hover:bg-[#1B263B]/80 transition cursor-pointer"
          title="Hineinzoomen"
        >
          <ZoomIn size={16} />
        </button>
      </div>

      {/* Main Canvas Area */}
      <div 
        ref={containerRef} 
        className="w-full h-full cursor-grab active:cursor-grabbing overflow-hidden"
      >
        <canvas 
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          className="w-full h-full block"
        />
      </div>

      {/* Slide-out Legend panel */}
      {showLegend && (
        <div className="absolute top-18 left-4 z-10 w-72 max-h-[70%] overflow-y-auto p-4 rounded-xl bg-[#0D1B2A]/95 border border-[#D4AF37]/35 shadow-2xl backdrop-blur-lg text-[#F7F3E9] animate-fade-in">
          <div className="flex justify-between items-center mb-3 pb-2 border-b border-white/10">
            <h3 className="text-xs font-mono font-bold text-[#D4AF37] uppercase tracking-wider">Kartensymbole & Legende</h3>
            <button 
              onClick={() => setShowLegend(false)}
              className="text-xs text-white/55 hover:text-white transition cursor-pointer"
            >
              Schließen
            </button>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <h4 className="font-bold text-[#D4AF37] mb-1.5 text-[11px] uppercase tracking-wide">Siedlungen & Wahrzeichen</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-5 h-4 bg-[#D4AF37] rounded-sm relative flex items-center justify-center font-mono text-[8px] text-[#070F15] font-bold">★</div>
                  <div>
                    <span className="font-medium text-white">Reichshauptstadt (Capital)</span>
                    <p className="text-[10px] text-white/60">Königssitz und administratives Zentrum.</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-5 h-4 bg-slate-300 rounded-sm border border-slate-700 flex items-center justify-center font-mono text-[9px] text-[#070F15]">⌂</div>
                  <div>
                    <span className="font-medium text-white">Stadt (Town)</span>
                    <p className="text-[10px] text-white/60">Größere Siedlung mit Mauern und Markt.</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-5 h-4 bg-stone-400 rounded-sm flex items-center justify-center font-mono text-[9px] text-[#070F15]">▫</div>
                  <div>
                    <span className="font-medium text-white">Dorf (Village)</span>
                    <p className="text-[10px] text-white/60">Kleine landwirtschaftliche Gemeinschaft.</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-5 h-4 bg-[#64748B] rounded-sm flex items-center justify-center font-mono text-[9px] text-white">♜</div>
                  <div>
                    <span className="font-medium text-white">Festung & Burg (Castle)</span>
                    <p className="text-[10px] text-white/60">Strategischer Verteidigungsposten.</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-5 h-4 bg-rose-950 border border-rose-500 rounded-sm flex items-center justify-center font-mono text-[9px] text-rose-400">💀</div>
                  <div>
                    <span className="font-medium text-white">Verlies (Dungeon)</span>
                    <p className="text-[10px] text-white/60">Gefährliche Ruine oder Unterreich-Portal.</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-5 h-4 bg-purple-900 rounded-sm flex items-center justify-center font-mono text-[9px] text-purple-200">✨</div>
                  <div>
                    <span className="font-medium text-white">Arkane Zone (Magic Zone)</span>
                    <p className="text-[10px] text-white/60">Magischer Nexus oder Zauberer-Turm.</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="w-5 h-4 bg-amber-900 rounded-sm flex items-center justify-center font-mono text-[9px] text-amber-200">⛺</div>
                  <div>
                    <span className="font-medium text-white">Monsterlager (Lair)</span>
                    <p className="text-[10px] text-white/60">Lager von Wilden, Orks oder Drachenhorten.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-white/5 pt-3">
              <h4 className="font-bold text-[#D4AF37] mb-1.5 text-[11px] uppercase tracking-wide">Geländemerkmale</h4>
              <div className="space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-white/60">▲ Pyramide (Zweifarbig)</span>
                  <span className="text-white">Berggipfel / Kette</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">⌒ Bögen</span>
                  <span className="text-white">Hügelland</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">↟ Kleine Tannen</span>
                  <span className="text-white">Wälder & Dschungel</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">--- Gestrichelte Linien</span>
                  <span className="text-white">Reisestraße / Handelsweg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">~~~ Wellenlinien</span>
                  <span className="text-white">Flusslauf (Trinkwasser)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-out Export panel */}
      {showExportModal && (
        <div className="absolute top-18 left-4 z-10 w-80 p-4 rounded-xl bg-[#0D1B2A]/95 border border-emerald-500/35 shadow-2xl backdrop-blur-lg text-[#F7F3E9] animate-fade-in">
          <div className="flex justify-between items-center mb-3 pb-2 border-b border-white/10">
            <h3 className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider">Daten & Karte Exportieren</h3>
            <button 
              onClick={() => setShowExportModal(false)}
              className="text-xs text-white/55 hover:text-white transition cursor-pointer"
            >
              Schließen
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <p className="text-[11px] text-[#F7F3E9]/65 leading-relaxed mb-1">
              Sichere oder exportiere die generierten Weltkartendaten in verschiedene Dateiformate zur weiteren Bearbeitung, Spielleitung oder Lagerung.
            </p>

            {/* CSV Excel Option */}
            <button 
              onClick={exportToCSV}
              className="w-full flex items-start gap-3 p-2.5 rounded-lg bg-[#1B263B]/60 border border-white/10 hover:border-emerald-500/40 hover:bg-[#1B263B]/90 transition text-left cursor-pointer"
            >
              <div className="p-1.5 bg-emerald-500/15 rounded text-emerald-400 mt-0.5">
                <FileSpreadsheet size={16} />
              </div>
              <div className="flex-1">
                <div className="font-bold text-white text-xs">Excel / CSV Tabelle (.csv)</div>
                <div className="text-[10px] text-white/50 mt-0.5 leading-snug">Gitterzellen-Attribute, Biome, Königreiche, Bevölkerungszahlen & Ressourcen für Excel oder SQL Datenbanken.</div>
              </div>
            </button>

            {/* JSON Option */}
            <button 
              onClick={exportToJSON}
              className="w-full flex items-start gap-3 p-2.5 rounded-lg bg-[#1B263B]/60 border border-white/10 hover:border-emerald-500/40 hover:bg-[#1B263B]/90 transition text-left cursor-pointer"
            >
              <div className="p-1.5 bg-blue-500/15 rounded text-blue-400 mt-0.5">
                <FileJson size={16} />
              </div>
              <div className="flex-1">
                <div className="font-bold text-white text-xs">JSON Rohdaten (.json)</div>
                <div className="text-[10px] text-white/50 mt-0.5 leading-snug">Komplettes Daten-Backup der Karte. Perfekt für Entwickler oder zum Re-Importieren in kompatible Map-Tools.</div>
              </div>
            </button>

            {/* PNG Option */}
            <button 
              onClick={exportToPNG}
              className="w-full flex items-start gap-3 p-2.5 rounded-lg bg-[#1B263B]/60 border border-white/10 hover:border-emerald-500/40 hover:bg-[#1B263B]/90 transition text-left cursor-pointer"
            >
              <div className="p-1.5 bg-amber-500/15 rounded text-amber-400 mt-0.5">
                <ImageIcon size={16} />
              </div>
              <div className="flex-1">
                <div className="font-bold text-white text-xs">Bild-Export (.png)</div>
                <div className="text-[10px] text-white/50 mt-0.5 leading-snug">Speichert die aktuelle Kartengitter-Darstellung und das Design hochauflösend als PNG-Grafik ab.</div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Bottom Status Info Bar */}
      <div className="absolute bottom-4 left-4 z-10 flex gap-4 items-center px-3 py-1.5 rounded-lg bg-[#0D1B2A]/90 border border-white/10 text-[11px] font-mono text-[#F7F3E9]/60 shadow-md backdrop-blur-md">
        <div className="flex items-center gap-1">
          <Compass size={12} className="text-[#D4AF37] animate-spin-slow" />
          <span>Feld:</span>
          <span className="text-[#F7F3E9]/90">{hoveredHex ? `${hoveredHex.col}, ${hoveredHex.row}` : '--, --'}</span>
        </div>
        {hoveredHex && (
          <>
            <div className="w-px h-3 bg-white/10" />
            <div>
              <span>Biom:</span> <span className="text-emerald-400">{BIOMES_TRANSLATIONS[hoveredHex.biome] || hoveredHex.biome.toUpperCase()}</span>
            </div>
            <div className="w-px h-3 bg-white/10" />
            <div>
              <span>Höhe:</span> <span className="text-[#D4AF37]">{hoveredHex.elevation.toUpperCase()}</span>
            </div>
            {hoveredHex.settlement && (
              <>
                <div className="w-px h-3 bg-white/10" />
                <div>
                  <span>Siedlung:</span> <span className="text-[#D4AF37]/95 underline">{hoveredHex.settlement.name}</span>
                </div>
              </>
            )}
            {hoveredHex.kingdomId && (
              <>
                <div className="w-px h-3 bg-white/10" />
                <div>
                  <span>Königreich:</span> <span className="text-[#D4AF37]">{mapData.kingdoms.find(k => k.id === hoveredHex.kingdomId)?.name || 'Unbekannt'}</span>
                </div>
              </>
            )}
          </>
        )}
      </div>

      {/* Minimap in Bottom Right */}
      <div className="absolute bottom-4 right-4 z-10 w-28 h-20 bg-[#0D1B2A]/90 border border-white/10 rounded-lg overflow-hidden hidden md:block shadow-lg backdrop-blur-md opacity-85 hover:opacity-100 transition">
        {/* Render a miniature grid representing map cols/rows */}
        <div className="w-full h-full relative flex flex-wrap gap-[1px] p-1 justify-center items-center">
          <div className="text-[9px] font-mono text-[#F7F3E9]/45 absolute inset-0 flex items-center justify-center pointer-events-none select-none uppercase tracking-widest">
            Minimap
          </div>
          {/* Simple representative blocks for kingdoms */}
          {mapData.kingdoms.slice(0, 5).map((k, i) => (
            <div 
              key={i} 
              className="w-3 h-3 rounded-sm border border-slate-950" 
              style={{ backgroundColor: k.color }} 
              title={k.name}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
