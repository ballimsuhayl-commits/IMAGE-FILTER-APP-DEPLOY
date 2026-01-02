'use client';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Upload, Download, Settings, Image as ImageIcon, Grid3X3, Type, AlignLeft, 
  Palette, Minus, X, Square, Triangle, Circle, Waves, Hexagon, Network, 
  Binary, BoxSelect, Diamond, Grid as GridIcon, CircleDot, Heart, Star, Sparkles, 
  Terminal, ChevronLeft, ChevronRight, CheckCircle2, Copy, AlertCircle, 
  Eye, ClipboardCopy, WholeWord, AlignCenter, AlignJustify, AlignRight, 
  Cpu, PenTool, Printer, FileCode, RefreshCw, Shirt, Scissors, PaintBucket, 
  Lock, Target, User, Layout, Flower, Languages, Pipette
} from 'lucide-react';

// --- TYPES & INTERFACES ---

interface PaletteInfo {
  name: string;
  colors: string[];
}

interface FontPairing {
  id: string;
  name: string;
  font1: string;
  font2: string;
  style: 'stacked' | 'offset' | 'big_small';
  weight1: string;
  weight2: string;
}

interface GridConfig {
  gridSize: number;
  contrast: number;
  brightness: number;
  styleMode: string;
  colorMode: 'mono' | 'color';
  palette: string;
  inkColor: string;
  backgroundColor: string;
  customText: string;
  organicJitter: number;
  flowEnabled: boolean;
  ditherEnabled: boolean;
  invert: boolean;
}

interface TypeConfig {
  mode: 'headline' | 'paragraph';
  text1: string;
  text2: string;
  paragraphText: string;
  pairing: string;
  align: 'left' | 'center' | 'right' | 'justify';
  scale: number;
  lineHeight: number;
  contrast: number;
  brightness: number;
  backgroundColor: string;
}

interface GlyphParams {
  x: number;
  y: number;
  size: number;
  density: number;
  rotation: number;
  color: string;
  mode: string;
  config: GridConfig;
  textChar: string;
}

// --- CONSTANTS ---

const PALETTES: Record<string, PaletteInfo> = {
  'standard': { name: 'Standard (Ink/Paper)', colors: [] },
  'gameboy': { name: 'Gameboy', colors: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'] },
  'cyberpunk': { name: 'Cyberpunk', colors: ['#0b0c15', '#2b2d42', '#d90429', '#ef233c', '#00f5d4'] },
  'blueprint': { name: 'Blueprint', colors: ['#003566', '#00509d', '#fdc500', '#ffd60a'] },
  'heatmap': { name: 'Heatmap', colors: ['#000000', '#800000', '#ff0000', '#ffff00', '#ffffff'] },
  'cmyk': { name: 'Print (CMYK)', colors: ['#000000', '#00ffff', '#ff00ff', '#ffff00'] },
  'bw_high': { name: 'High Contrast B&W', colors: ['#000000', '#ffffff'] },
};

const FONT_PAIRINGS: FontPairing[] = [
  { id: 'modern_bold', name: 'Ultra Modern', font1: 'Anton', font2: 'Inter', style: 'stacked', weight1: '900', weight2: '400' },
  { id: 'editorial', name: 'Editorial', font1: 'Playfair Display', font2: 'Lato', style: 'offset', weight1: '900', weight2: '300' },
  { id: 'impactful', name: 'Impactful', font1: 'Oswald', font2: 'Montserrat', style: 'big_small', weight1: '700', weight2: '500' },
  { id: 'retro', name: 'Retro Poster', font1: 'Abril Fatface', font2: 'Inter', style: 'stacked', weight1: '400', weight2: '400' },
];

const STYLE_CATEGORIES = {
  'Classic & Structural': [
    { id: 'crouwel', label: 'Crouwel Classic', icon: Grid3X3 },
    { id: 'text', label: 'Custom Text', icon: AlignLeft },
    { id: 'ascii', label: 'ASCII', icon: Type },
    { id: 'arabic', label: 'Arabic Grid', icon: Languages },
  ],
  'Sketch & Artistic': [
    { id: 'stipple', label: 'Stippling', icon: CircleDot },
    { id: 'crosshatch', label: 'Crosshatch', icon: PenTool },
    { id: 'voronoi', label: 'Shattered', icon: Triangle },
  ],
  'Retro Tech': [
    { id: 'circuit', label: 'Circuit Board', icon: Cpu },
    { id: 'binary', label: 'Binary Rain', icon: Binary },
    { id: 'truchet-c', label: 'Truchet Curves', icon: Waves },
  ],
  'Shapes & Geometry': [
    { id: 'hex', label: 'Hexagon', icon: Hexagon },
    { id: 'diamond', label: 'Diamond', icon: Diamond },
    { id: 'circles', label: 'Halftone Dots', icon: Circle },
    { id: 'triangles', label: 'Polygons', icon: Triangle },
    { id: 'rings', label: 'Target Rings', icon: CircleDot },
  ],
  'Lines & Weaves': [
    { id: 'waves', label: 'Banknote Waves', icon: Waves },
    { id: 'basket', label: 'Basket Weave', icon: GridIcon },
    { id: 'x-stitch', label: 'Cross Stitch', icon: X },
  ],
  'Retro & Fun': [
    { id: 'lego', label: 'Plastic Brick', icon: Square },
    { id: 'maze', label: 'Truchet Maze', icon: Network },
    { id: 'heart', label: 'Hearts', icon: Heart },
    { id: 'star', label: 'Stars', icon: Star },
  ]
};

// --- UTILITIES ---

const rgbToHex = (r: number, g: number, b: number): string => 
  "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);

const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = words[0];
  for (let i = 1; i < words.length; i++) {
    const word = words[i];
    const width = ctx.measureText(currentLine + " " + word).width;
    if (width < maxWidth) {
      currentLine += " " + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  lines.push(currentLine);
  return lines;
};

// ==========================================
// COMPONENT: NOVEL CHARACTER CREATOR
// ==========================================

interface NovelCharCreatorProps {
  sourceImage: string | null;
}

const NovelCharCreator: React.FC<NovelCharCreatorProps> = ({ sourceImage }) => {
  const [workflowMode, setWorkflowMode] = useState<'face-graft' | 'wig-app'>('face-graft');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hairRef, setHairRef] = useState<string | null>(null);

  const generateAI = async (prompt: string, images: (string | null)[]) => {
  setIsLoading(true);
  setError(null);
  try {
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, images }),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({} as any));
      throw new Error(err?.error || `AI Generation Failed (${response.status})`);
    }
    const data = await response.json();
    if (data?.url) setGeneratedImage(data.url);
    else throw new Error('No image returned');
  } catch (e: any) {
    setError(e?.message || 'AI Generation Failed');
  } finally {
    setIsLoading(false);
  }
};

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
      const r = new FileReader();
      r.onload = (ev) => setHairRef(ev.target?.result as string);
      r.readAsDataURL(f);
    }
  };

  return (
    <div className="flex-1 grid grid-cols-12 gap-0 bg-neutral-900 h-full overflow-hidden">
      <div className="col-span-3 border-r border-neutral-800 p-6 space-y-6 overflow-y-auto bg-neutral-900 custom-scrollbar">
        <h2 className="text-xs font-bold text-orange-500 uppercase tracking-widest">Character Lab</h2>
        <div className="space-y-4">
          <div className="flex bg-neutral-950 p-1 rounded-lg">
            <button onClick={() => setWorkflowMode('face-graft')} className={`flex-1 py-1.5 text-[10px] font-bold rounded ${workflowMode === 'face-graft' ? 'bg-neutral-800 text-white' : 'text-neutral-500'}`}>Face Graft</button>
            <button onClick={() => setWorkflowMode('wig-app')} className={`flex-1 py-1.5 text-[10px] font-bold rounded ${workflowMode === 'wig-app' ? 'bg-neutral-800 text-white' : 'text-neutral-500'}`}>Wig App</button>
          </div>
          
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-neutral-500 uppercase">Hair Reference</label>
            <input type="file" onChange={handleFileChange} className="w-full text-xs text-neutral-400 file:bg-neutral-800 file:border-none file:text-white file:rounded file:px-2 file:py-1" />
          </div>

          <button 
            disabled={isLoading || !sourceImage}
            onClick={() => generateAI(`Apply ${workflowMode} logic using these images. Target: identity preservation.`, [sourceImage, hairRef])}
            className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-3 rounded-lg text-xs shadow-lg transition-all disabled:opacity-50"
          >
            {isLoading ? 'Processing...' : 'Run Lab Generation'}
          </button>
        </div>
        {error && <div className="p-3 bg-red-900/20 border border-red-500/50 rounded text-red-400 text-[10px]">{error}</div>}
      </div>

      <div className="col-span-9 bg-neutral-950 flex items-center justify-center p-12 relative overflow-hidden">
        {generatedImage ? (
          <img src={generatedImage} alt="AI Result" className="max-h-full max-w-full rounded shadow-2xl border border-neutral-800 animate-in fade-in zoom-in duration-500" />
        ) : (
          <div className="text-neutral-700 flex flex-col items-center">
            <Sparkles size={48} className="mb-4 opacity-20" />
            <p className="text-xs font-bold uppercase tracking-widest">AI Character Laboratory</p>
          </div>
        )}
      </div>
    </div>
  );
};

// ==========================================
// MAIN APPLICATION: THE GRID PORTRAIT
// ==========================================

const App: React.FC = () => {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'char' | 'type'>('grid');

  const [gridConfig, setGridConfig] = useState<GridConfig>({
    gridSize: 10,
    contrast: 1.2,
    brightness: 0.1,
    styleMode: 'crouwel',
    colorMode: 'mono',
    palette: 'standard',
    inkColor: '#111827',
    backgroundColor: '#f3f4f6',
    customText: 'DESIGN',
    organicJitter: 0,
    flowEnabled: false,
    ditherEnabled: false,
    invert: false
  });

  const [typeConfig, setTypeConfig] = useState<TypeConfig>({
    mode: 'headline',
    text1: 'FUTURE',
    text2: 'VISION',
    paragraphText: 'THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG. DESIGN IS NOT JUST WHAT IT LOOKS LIKE. DESIGN IS HOW IT WORKS. TYPOGRAPHY IS THE VOICE OF CONTENT.',
    pairing: 'modern_bold',
    align: 'justify',
    scale: 1.0,
    lineHeight: 1.1,
    contrast: 1.2,
    brightness: 1.0,
    backgroundColor: '#000000'
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hiddenCanvasRef = useRef<HTMLCanvasElement>(null);

  const extractSmartPalette = (img: HTMLImageElement) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = 50; canvas.height = 50;
    ctx.drawImage(img, 0, 0, 50, 50);
    const data = ctx.getImageData(0, 0, 50, 50).data;
    
    let minLum = 255, maxLum = 0;
    let dark: [number, number, number] = [0, 0, 0], light: [number, number, number] = [255, 255, 255];

    for (let i = 0; i < data.length; i += 40) { 
      const r = data[i], g = data[i+1], b = data[i+2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lum < minLum) { minLum = lum; dark = [r, g, b]; }
      if (lum > maxLum) { maxLum = lum; light = [r, g, b]; }
    }
    
    setGridConfig(prev => ({ 
      ...prev, 
      inkColor: rgbToHex(dark[0], dark[1], dark[2]), 
      backgroundColor: rgbToHex(light[0], light[1], light[2]) 
    }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          setImage(img);
          extractSmartPalette(img);
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const drawGlyph = (ctx: CanvasRenderingContext2D, params: GlyphParams) => {
    const { x, y, size, density, rotation, color, mode, textChar } = params;
    if (density < 0.01 && !['circuit', 'stipple', 'truchet-c', 'maze'].includes(mode)) return;
    
    const center = size / 2;
    ctx.save();
    ctx.translate(x + center, y + center);
    if (rotation) ctx.rotate(rotation);
    ctx.translate(-center, -center);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = size * 0.1;
    ctx.lineCap = 'round';

    switch (mode) {
      case 'crouwel':
        if (density < 0.4) ctx.fillRect(center-1, center-1, 2, 2);
        else if (density < 0.8) {
          ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(size,size); ctx.moveTo(size,0); ctx.lineTo(0,size);
          ctx.lineWidth = size * 0.2 * density; ctx.stroke();
        } else ctx.fillRect(0,0,size,size);
        break;
      case 'stipple':
        const dots = Math.floor(density * 12);
        for(let i=0; i<dots; i++) {
          ctx.beginPath(); 
          ctx.arc(Math.random()*size, Math.random()*size, size*0.08, 0, Math.PI*2); 
          ctx.fill();
        }
        break;
      case 'circuit':
        ctx.lineWidth = size * 0.15;
        ctx.beginPath();
        if (density > 0.5) { ctx.moveTo(center, 0); ctx.lineTo(center, size); }
        else { ctx.moveTo(0, center); ctx.lineTo(size, center); }
        ctx.stroke();
        if (density > 0.7) { 
          ctx.beginPath(); ctx.arc(center, center, size*0.2, 0, Math.PI*2); ctx.fill(); 
          ctx.fillStyle = gridConfig.backgroundColor;
          ctx.beginPath(); ctx.arc(center, center, size*0.08, 0, Math.PI*2); ctx.fill();
        }
        break;
      case 'crosshatch':
        ctx.lineWidth = Math.max(0.5, size * 0.1 * density);
        ctx.beginPath(); ctx.moveTo(0, size); ctx.lineTo(size, 0); ctx.stroke();
        if (density > 0.4) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(size, size); ctx.stroke(); }
        if (density > 0.7) { ctx.beginPath(); ctx.moveTo(center, 0); ctx.lineTo(center, size); ctx.stroke(); }
        break;
      case 'circles':
        ctx.beginPath(); ctx.arc(center, center, (size/2)*density, 0, Math.PI*2); ctx.fill();
        break;
      case 'hex':
        const r = (size/2)*density;
        ctx.beginPath();
        for(let i=0; i<6; i++) {
          const angle = (i * Math.PI) / 3;
          ctx.lineTo(center + r * Math.cos(angle), center + r * Math.sin(angle));
        }
        ctx.closePath(); ctx.fill();
        break;
      case 'diamond':
        const s = size * density;
        ctx.beginPath();
        ctx.moveTo(center, center - s/2);
        ctx.lineTo(center + s/2, center);
        ctx.lineTo(center, center + s/2);
        ctx.lineTo(center - s/2, center);
        ctx.closePath(); ctx.fill();
        break;
      case 'triangles':
        const ts = size * density;
        ctx.beginPath();
        ctx.moveTo(center, center - ts/2);
        ctx.lineTo(center + ts/2, center + ts/2);
        ctx.lineTo(center - ts/2, center + ts/2);
        ctx.closePath(); ctx.fill();
        break;
      case 'rings':
        ctx.beginPath(); ctx.arc(center, center, (size/2)*density, 0, Math.PI*2); ctx.stroke();
        if (density > 0.6) { ctx.beginPath(); ctx.arc(center, center, (size/4)*density, 0, Math.PI*2); ctx.stroke(); }
        break;
      case 'waves':
        ctx.beginPath();
        ctx.moveTo(0, center);
        ctx.bezierCurveTo(size*0.25, center - size*density, size*0.75, center + size*density, size, center);
        ctx.stroke();
        break;
      case 'basket':
        const isVert = (Math.floor(x/size) + Math.floor(y/size)) % 2 === 0;
        ctx.lineWidth = size * 0.2 * density;
        if (isVert) { ctx.moveTo(center, 0); ctx.lineTo(center, size); }
        else { ctx.moveTo(0, center); ctx.lineTo(size, center); }
        ctx.stroke();
        break;
      case 'x-stitch':
        const xlen = center * density;
        ctx.beginPath();
        ctx.moveTo(center - xlen, center - xlen); ctx.lineTo(center + xlen, center + xlen);
        ctx.moveTo(center + xlen, center - xlen); ctx.lineTo(center - xlen, center + xlen);
        ctx.stroke();
        break;
      case 'lego':
        ctx.fillRect(1, 1, size-2, size-2);
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath(); ctx.arc(center+1, center+1, size*0.3, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(center, center, size*0.3, 0, Math.PI*2); ctx.fill();
        break;
      case 'maze':
        const mazeSeed = Math.sin(x*123.4 + y*456.7);
        ctx.lineWidth = size * 0.2 * density;
        if (mazeSeed > 0) { ctx.moveTo(0, 0); ctx.lineTo(size, size); }
        else { ctx.moveTo(size, 0); ctx.lineTo(0, size); }
        ctx.stroke();
        break;
      case 'truchet-c':
        const tSeed = Math.sin(x*99.9 + y*88.8);
        ctx.lineWidth = size * 0.2 * density;
        if (tSeed > 0) {
          ctx.beginPath(); ctx.arc(0, 0, center, 0, Math.PI/2); ctx.stroke();
          ctx.beginPath(); ctx.arc(size, size, center, Math.PI, 1.5*Math.PI); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(size, 0, center, Math.PI/2, Math.PI); ctx.stroke();
          ctx.beginPath(); ctx.arc(0, size, center, 1.5*Math.PI, 0); ctx.stroke();
        }
        break;
      case 'heart':
        const hs = size * density * 0.5;
        ctx.beginPath();
        ctx.moveTo(center, center + hs*0.5);
        ctx.bezierCurveTo(center-hs, center-hs, center-hs*1.5, center, center, center+hs);
        ctx.bezierCurveTo(center+hs*1.5, center, center+hs, center-hs, center, center+hs*0.5);
        ctx.fill();
        break;
      case 'star':
        const scount = 5;
        const sOuter = center * density;
        const sInner = sOuter * 0.4;
        ctx.beginPath();
        for(let i=0; i<scount*2; i++) {
          const sr = i%2 === 0 ? sOuter : sInner;
          const sa = (i * Math.PI) / scount;
          ctx.lineTo(center + sr * Math.cos(sa), center + sr * Math.sin(sa));
        }
        ctx.closePath(); ctx.fill();
        break;
      case 'binary':
        const bChar = density > 0.5 ? '1' : '0';
        ctx.font = `bold ${size}px monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(bChar, center, center);
        break;
      case 'voronoi':
        const vPoints = 4;
        ctx.beginPath();
        for(let i=0; i<vPoints; i++) {
          const va = (i * Math.PI * 2) / vPoints + density;
          const vr = center * density * (0.5 + Math.sin(i*x)*0.2);
          ctx.lineTo(center + vr * Math.cos(va), center + vr * Math.sin(va));
        }
        ctx.closePath(); ctx.fill();
        break;
      case 'text':
        ctx.font = `bold ${size*density*1.5}px Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(textChar, center, center);
        break;
      case 'ascii':
        const chars = '@%#*+=-:. ';
        const char = chars[Math.floor(density * (chars.length-1))];
        ctx.font = `${size}px monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(char, center, center);
        break;
      case 'arabic':
        const aChars = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
        const aChar = aChars[Math.floor(density * (aChars.length-1))];
        ctx.font = `bold ${size}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(aChar, center, center);
        break;
      default:
        ctx.fillRect(center - (size*density)/2, center - (size*density)/2, size*density, size*density);
    }
    ctx.restore();
  };

  const renderCanvas = useCallback((ctx: CanvasRenderingContext2D, width: number, height: number) => {
    if (!image) return;

    if (viewMode === 'type') {
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.fillStyle = '#000000';
      const cx = width / 2, cy = height / 2;
      
      if (typeConfig.mode === 'headline') {
        const pair = FONT_PAIRINGS.find(p => p.id === typeConfig.pairing) || FONT_PAIRINGS[0];
        const base = Math.min(width, height) * 0.4 * typeConfig.scale;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `900 ${base}px ${pair.font1}`;
        ctx.fillText(typeConfig.text1.toUpperCase(), cx, cy - base*0.4);
        ctx.font = `400 ${base*0.4}px ${pair.font2}`;
        ctx.fillText(typeConfig.text2.toUpperCase(), cx, cy + base*0.3);
      } else {
        const fontSize = Math.min(width, height) * 0.08 * typeConfig.scale;
        ctx.font = `900 ${fontSize}px Anton, sans-serif`;
        ctx.textBaseline = 'top';
        const lines = wrapText(ctx, typeConfig.paragraphText.toUpperCase(), width * 0.9);
        const blockH = lines.length * fontSize * typeConfig.lineHeight;
        lines.forEach((line, i) => {
          const y = (height - blockH)/2 + (i * fontSize * typeConfig.lineHeight);
          if (typeConfig.align === 'justify') {
             const metrics = ctx.measureText(line);
             const scaleX = (width * 0.9) / metrics.width;
             ctx.save(); ctx.translate(width*0.05, y); ctx.scale(scaleX, 1); ctx.fillText(line, 0, 0); ctx.restore();
          } else {
             ctx.textAlign = typeConfig.align;
             const x = typeConfig.align === 'center' ? cx : typeConfig.align === 'left' ? width*0.05 : width*0.95;
             ctx.fillText(line, x, y);
          }
        });
      }

      ctx.globalCompositeOperation = 'source-in';
      ctx.filter = `contrast(${typeConfig.contrast}) brightness(${typeConfig.brightness})`;
      ctx.drawImage(image, 0, 0, width, height);
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = typeConfig.backgroundColor;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    } else {
      ctx.fillStyle = gridConfig.backgroundColor;
      ctx.fillRect(0, 0, width, height);
      
      const hidden = hiddenCanvasRef.current;
      if (!hidden) return;
      const hCtx = hidden.getContext('2d', { willReadFrequently: true });
      if (!hCtx) return;

      hidden.width = 100; hidden.height = 100;
      hCtx.drawImage(image, 0, 0, 100, 100);
      const data = hCtx.getImageData(0, 0, 100, 100).data;
      
      const cellW = width / 100;
      const cellH = height / 100;

      for (let y = 0; y < 100; y++) {
        for (let x = 0; x < 100; x++) {
          const idx = (y * 100 + x) * 4;
          const lum = (0.299 * data[idx] + 0.587 * data[idx+1] + 0.114 * data[idx+2]) / 255;
          let density = 1.0 - lum;
          if (gridConfig.invert) density = 1.0 - density;
          
          const color = gridConfig.colorMode === 'color' ? `rgb(${data[idx]},${data[idx+1]},${data[idx+2]})` : gridConfig.inkColor;
          
          drawGlyph(ctx, {
            x: x * cellW, y: y * cellH, size: cellW, 
            density, color, mode: gridConfig.styleMode, config: gridConfig,
            rotation: 0,
            textChar: gridConfig.customText[ (x + y*100) % gridConfig.customText.length ]
          });
        }
      }
    }
  }, [image, viewMode, gridConfig, typeConfig]);

  useEffect(() => {
    if (image && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = 800; canvas.height = 800 * (image.height / image.width);
      renderCanvas(ctx, canvas.width, canvas.height);
    }
  }, [image, viewMode, gridConfig, typeConfig, renderCanvas]);

  const downloadCanvas = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `grid-portrait-${Date.now()}.png`;
    link.href = canvasRef.current.toDataURL();
    link.click();
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 font-sans flex flex-col">
      <header className="border-b border-neutral-800 h-16 px-6 flex items-center justify-between bg-neutral-900 shadow-md z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center font-black shadow-inner">G</div>
          <h1 className="font-bold tracking-tight text-lg">The Grid Portrait</h1>
        </div>
        <div className="flex bg-neutral-950 p-1 rounded-xl border border-neutral-800">
          <button onClick={() => setViewMode('grid')} className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase transition-all duration-200 ${viewMode === 'grid' ? 'bg-neutral-800 text-white shadow-sm' : 'text-neutral-500 hover:text-neutral-300'}`}>Grid Studio</button>
          <button onClick={() => setViewMode('char')} className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase transition-all duration-200 ${viewMode === 'char' ? 'bg-orange-600 text-white shadow-sm' : 'text-neutral-500 hover:text-neutral-300'}`}>Char Lab</button>
          <button onClick={() => setViewMode('type')} className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase transition-all duration-200 ${viewMode === 'type' ? 'bg-purple-600 text-white shadow-sm' : 'text-neutral-500 hover:text-neutral-300'}`}>Typo Mask</button>
        </div>
      </header>

      {viewMode === 'char' ? (
        <NovelCharCreator sourceImage={image?.src || null} />
      ) : (
        <main className="flex-1 grid grid-cols-12 gap-0 overflow-hidden">
          {/* Controls Panel */}
          <div className="col-span-3 border-r border-neutral-800 p-6 space-y-6 overflow-y-auto bg-neutral-900 custom-scrollbar shadow-xl">
            <div onClick={() => document.getElementById('file-upload')?.click()} className="group h-32 border-2 border-dashed border-neutral-700 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-orange-500 hover:bg-neutral-800/50 transition-all duration-300 relative overflow-hidden">
              {image && <img src={image.src} className="absolute inset-0 w-full h-full object-cover opacity-20 group-hover:opacity-10 transition-opacity" alt="Preview" />}
              <Upload size={24} className="text-neutral-500 mb-1 group-hover:text-orange-500 transition-colors" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Source Image</span>
              <input id="file-upload" type="file" className="hidden" onChange={handleImageUpload} accept="image/*" />
            </div>

            {viewMode === 'grid' ? (
              <div className="space-y-6 animate-in slide-in-from-left-4 duration-300">
                <div className="space-y-3">
                  <label className="text-[10px] font-bold text-neutral-500 uppercase flex items-center gap-2 tracking-widest">
                    <Palette size={12} className="text-orange-500" /> Color Balance
                    {image && (
                      <button onClick={() => extractSmartPalette(image)} className="ml-auto text-orange-500 hover:text-orange-400 transition-colors" title="Auto-Extract from Image">
                        <Pipette size={14} />
                      </button>
                    )}
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <span className="text-[8px] uppercase text-neutral-600 font-bold">Ink</span>
                      <input type="color" value={gridConfig.inkColor} onChange={e => setGridConfig({...gridConfig, inkColor: e.target.value})} className="w-full h-10 bg-transparent border border-neutral-700 rounded-lg cursor-pointer overflow-hidden" />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[8px] uppercase text-neutral-600 font-bold">Paper</span>
                      <input type="color" value={gridConfig.backgroundColor} onChange={e => setGridConfig({...gridConfig, backgroundColor: e.target.value})} className="w-full h-10 bg-transparent border border-neutral-700 rounded-lg cursor-pointer overflow-hidden" />
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">Visual Styles</label>
                  <div className="grid grid-cols-2 gap-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                    {Object.values(STYLE_CATEGORIES).flat().map(s => (
                      <button 
                        key={s.id} 
                        onClick={() => setGridConfig({...gridConfig, styleMode: s.id})}
                        className={`group p-3 rounded-xl border text-[10px] font-bold flex flex-col items-center gap-2 transition-all duration-200 ${gridConfig.styleMode === s.id ? 'bg-orange-600 border-orange-500 text-white shadow-lg' : 'bg-neutral-800/50 border-neutral-800 text-neutral-500 hover:border-neutral-700 hover:text-neutral-300'}`}
                      >
                        <s.icon size={16} className={gridConfig.styleMode === s.id ? 'text-white' : 'text-neutral-400 group-hover:text-neutral-200'} />
                        <span className="truncate w-full text-center">{s.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-neutral-800">
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px] font-bold text-neutral-500 uppercase tracking-tighter"><span>Grid Resolution</span><span>{gridConfig.gridSize}px</span></div>
                    <input type="range" min="4" max="40" value={gridConfig.gridSize} onChange={e => setGridConfig({...gridConfig, gridSize: parseInt(e.target.value)})} className="w-full accent-orange-500 h-1.5 bg-neutral-800 rounded-lg appearance-none cursor-pointer" />
                  </div>
                  <label className="flex items-center gap-3 text-[10px] font-bold text-neutral-500 uppercase cursor-pointer select-none">
                    <input type="checkbox" checked={gridConfig.invert} onChange={e => setGridConfig({...gridConfig, invert: e.target.checked})} className="w-4 h-4 rounded border-neutral-700 accent-orange-500 bg-neutral-800" />
                    Invert Density
                  </label>
                </div>
              </div>
            ) : (
              <div className="space-y-6 animate-in slide-in-from-left-4 duration-300">
                <div className="flex bg-neutral-950 p-1 rounded-xl border border-neutral-800">
                  <button onClick={() => setTypeConfig({...typeConfig, mode: 'headline'})} className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg transition-all duration-200 ${typeConfig.mode === 'headline' ? 'bg-purple-600 text-white shadow-sm' : 'text-neutral-500'}`}>Headlines</button>
                  <button onClick={() => setTypeConfig({...typeConfig, mode: 'paragraph'})} className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg transition-all duration-200 ${typeConfig.mode === 'paragraph' ? 'bg-purple-600 text-white shadow-sm' : 'text-neutral-500'}`}>Paragraph</button>
                </div>

                <div className="space-y-4">
                  {typeConfig.mode === 'headline' ? (
                    <>
                      <div className="space-y-1">
                        <span className="text-[10px] uppercase text-neutral-600 font-bold tracking-widest">Main Headline</span>
                        <input type="text" value={typeConfig.text1} onChange={e => setTypeConfig({...typeConfig, text1: e.target.value})} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs font-black uppercase text-white focus:border-purple-500 outline-none" />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] uppercase text-neutral-600 font-bold tracking-widest">Sub Headline</span>
                        <input type="text" value={typeConfig.text2} onChange={e => setTypeConfig({...typeConfig, text2: e.target.value})} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs text-neutral-400 focus:border-purple-500 outline-none" />
                      </div>
                    </>
                  ) : (
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase text-neutral-600 font-bold tracking-widest">Body Text</span>
                      <textarea value={typeConfig.paragraphText} onChange={e => setTypeConfig({...typeConfig, paragraphText: e.target.value})} rows={8} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-xs resize-none text-white focus:border-purple-500 outline-none custom-scrollbar" />
                    </div>
                  )}

                  <div className="flex bg-neutral-950 p-1 rounded-xl border border-neutral-800 gap-1">
                    {(['left', 'center', 'right', 'justify'] as const).map((align) => (
                      <button key={align} onClick={() => setTypeConfig({...typeConfig, align})} className={`flex-1 p-2 rounded-lg transition-all duration-200 ${typeConfig.align === align ? 'bg-neutral-800 text-purple-400 shadow-sm' : 'text-neutral-600 hover:text-neutral-400'}`}>
                        {align === 'left' && <AlignLeft size={16}/>}
                        {align === 'center' && <AlignCenter size={16}/>}
                        {align === 'right' && <AlignRight size={16}/>}
                        {align === 'justify' && <AlignJustify size={16}/>}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
            
            <div className="pt-6 border-t border-neutral-800 space-y-3">
              <button onClick={downloadCanvas} disabled={!image} className="w-full py-2.5 bg-neutral-800 hover:bg-neutral-700 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all duration-200 shadow-lg disabled:opacity-50">
                <Download size={14} /> Download Image
              </button>
              <button onClick={() => window.print()} className="w-full py-2.5 bg-neutral-100 hover:bg-white text-neutral-900 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all duration-200 shadow-lg">
                <Printer size={14} /> Print Canvas
              </button>
            </div>
          </div>

          {/* Canvas Display Panel */}
          <div className="col-span-9 bg-neutral-950 p-12 flex items-center justify-center overflow-hidden relative">
            <canvas ref={hiddenCanvasRef} className="hidden" />
            <div className="relative group transition-transform duration-500 hover:scale-[1.01]">
              <canvas 
                ref={canvasRef} 
                className={`max-w-full max-h-[85vh] shadow-[0_0_100px_rgba(0,0,0,0.8)] border border-neutral-800 rounded-sm bg-neutral-900 transition-opacity duration-700 ease-in-out ${!image ? 'opacity-0' : 'opacity-100'}`} 
              />
              {!image && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-neutral-800 border-2 border-dashed border-neutral-900 rounded-2xl w-[500px] h-[500px] bg-neutral-900/50 backdrop-blur-sm animate-pulse">
                  <ImageIcon size={80} className="mb-4 opacity-5" />
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-10">Awaiting Visual Input</p>
                </div>
              )}
            </div>
          </div>
        </main>
      )}
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #0a0a0a; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #262626; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #404040; }
        
        @media print {
          header, .col-span-3 { display: none !important; }
          .col-span-9 { width: 100% !important; height: 100% !important; padding: 0 !important; background: white !important; }
          canvas { box-shadow: none !important; border: none !important; margin: 0 auto !important; }
        }

        input[type='range']::-webkit-slider-thumb {
          -webkit-appearance: none;
          height: 16px;
          width: 16px;
          border-radius: 50%;
          background: #f97316;
          cursor: pointer;
          margin-top: -6px;
          box-shadow: 0 0 10px rgba(0,0,0,0.5);
        }
        
        input[type='range']::-webkit-slider-runnable-track {
          width: 100%;
          height: 4px;
          cursor: pointer;
          background: #262626;
          border-radius: 2px;
        }
      `}</style>
    </div>
  );
};

export default App;