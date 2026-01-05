
import React, { useState, useRef, useEffect } from 'react';
import { 
  Plus, 
  Trash, 
  Search, 
  Layout, 
  Users, 
  Sparkles, 
  Settings, 
  ChevronRight, 
  ChevronDown, 
  Save, 
  Download, 
  Square, 
  Palette, 
  MousePointer2, 
  BoxSelect, 
  ChevronUp, 
  Lock, 
  Unlock, 
  Layers,
  Type,
  Copy,
  ChevronLast,
  ChevronFirst,
  ArrowUp,
  ArrowDown,
  Printer,
  FileJson,
  FileImage,
  FileText
} from 'lucide-react';
import * as htmlToImage from 'html-to-image';
import { Seat as SeatType, Zone as ZoneType, ToolMode, ResizeHandle, PrintBoundary } from './types';
import { 
  GRID_SIZE, 
  DEFAULT_SEAT_WIDTH, 
  DEFAULT_SEAT_HEIGHT, 
  FURNITURE_ICONS 
} from './constants';
import Seat from './components/Seat';
import ZoneLayer from './components/ZoneLayer';
import { getAILayoutSuggestion } from './services/geminiService';

const App: React.FC = () => {
  const [seats, setSeats] = useState<SeatType[]>([]);
  const [zones, setZones] = useState<ZoneType[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<'seat' | 'zone' | null>(null);
  const [mode, setMode] = useState<ToolMode>(ToolMode.SELECT);
  const [aiInput, setAiInput] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [floorName, setFloorName] = useState('New Office Plan');
  const [printBoundary, setPrintBoundary] = useState<PrintBoundary | null>(null);
  
  const [zonesLocked, setZonesLocked] = useState(false);
  const [seatsLocked, setSeatsLocked] = useState(false);

  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string>(FURNITURE_ICONS[0].id);
  const [showInsertDropdown, setShowInsertDropdown] = useState(false);
  const [showExportDropdown, setShowExportDropdown] = useState(false);

  const [clipboard, setClipboard] = useState<{ type: 'seat' | 'zone', data: any } | null>(null);

  const [interactionState, setInteractionState] = useState<{
    type: 'drag' | 'resize' | null;
    handle: ResizeHandle | null;
    startPos: { x: number, y: number };
    initialRect: { x: number, y: number, w: number, h: number };
  }>({
    type: null,
    handle: null,
    startPos: { x: 0, y: 0 },
    initialRect: { x: 0, y: 0, w: 0, h: 0 }
  });

  const [drawingStart, setDrawingStart] = useState<{ x: number, y: number } | null>(null);
  const [currentPreview, setCurrentPreview] = useState<{ x: number, y: number, w: number, h: number } | null>(null);

  const canvasRef = useRef<HTMLDivElement>(null);
  const printRef = useRef<HTMLDivElement>(null);

  const getMaxZ = () => {
    const allZs = [...seats.map(s => s.zIndex), ...zones.map(z => z.zIndex), 10];
    return Math.max(...allZs);
  };

  const getMinZ = () => {
    const allZs = [...seats.map(s => s.zIndex), ...zones.map(z => z.zIndex), 10];
    return Math.min(...allZs);
  };

  useEffect(() => {
    const savedSeats = localStorage.getItem('office_seats');
    const savedZones = localStorage.getItem('office_zones');
    const savedBoundary = localStorage.getItem('office_print_boundary');
    if (savedSeats) setSeats(JSON.parse(savedSeats));
    if (savedZones) setZones(JSON.parse(savedZones));
    if (savedBoundary) setPrintBoundary(JSON.parse(savedBoundary));
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
        copySelection();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
        pasteClipboard();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        deleteItem();
      } else if (e.key === 'Escape') {
        setMode(ToolMode.SELECT);
        setDrawingStart(null);
        setCurrentPreview(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, selectedType, seats, zones, clipboard]);

  const copySelection = () => {
    if (!selectedId || !selectedType) return;
    const item = selectedType === 'seat' 
      ? seats.find(s => s.id === selectedId) 
      : zones.find(z => z.id === selectedId);
    
    if (item) {
      setClipboard({ type: selectedType, data: { ...item } });
    }
  };

  const pasteClipboard = () => {
    if (!clipboard) return;
    
    const newId = crypto.randomUUID();
    const offset = GRID_SIZE * 2;
    const newZ = getMaxZ() + 1;
    
    if (clipboard.type === 'seat') {
      if (seatsLocked) return;
      const newSeat: SeatType = {
        ...clipboard.data,
        id: newId,
        x: clipboard.data.x + offset,
        y: clipboard.data.y + offset,
        zIndex: newZ
      };
      setSeats(prev => [...prev, newSeat]);
      setSelectedId(newId);
      setSelectedType('seat');
    } else {
      if (zonesLocked) return;
      const newZone: ZoneType = {
        ...clipboard.data,
        id: newId,
        x: clipboard.data.x + offset,
        y: clipboard.data.y + offset,
        zIndex: newZ
      };
      setZones(prev => [...prev, newZone]);
      setSelectedId(newId);
      setSelectedType('zone');
    }
  };

  const saveLayout = () => {
    localStorage.setItem('office_seats', JSON.stringify(seats));
    localStorage.setItem('office_zones', JSON.stringify(zones));
    localStorage.setItem('office_print_boundary', JSON.stringify(printBoundary));
    alert("Blueprint saved to local storage!");
  };

  const exportJSON = () => {
    const data = {
      floorName,
      seats,
      zones,
      printBoundary,
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${floorName.replace(/\s+/g, '_')}.blueprint`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPNG = async () => {
    if (!printRef.current) return;
    
    const originalStyle = printRef.current.style.cssText;
    
    // If boundary exists, we need to temporarily clip or focus
    // Simple implementation: Capture the whole paper or use boundary if exists
    try {
      const dataUrl = await htmlToImage.toPng(printRef.current, {
        backgroundColor: '#ffffff',
        style: {
          transform: 'scale(1)',
          transformOrigin: 'top left'
        }
      });
      const link = document.createElement('a');
      link.download = `${floorName}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('PNG Export failed', err);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleMouseDownOnCanvas = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left + canvasRef.current.scrollLeft;
    const y = e.clientY - rect.top + canvasRef.current.scrollTop;
    const snapX = Math.round(x / GRID_SIZE) * GRID_SIZE;
    const snapY = Math.round(y / GRID_SIZE) * GRID_SIZE;

    if (mode === ToolMode.SELECT) {
      if (e.target === e.currentTarget || (e.target as HTMLElement).classList.contains('min-w-')) {
        setSelectedId(null);
        setSelectedType(null);
      }
    } else if (mode === ToolMode.ADD_ZONE && !zonesLocked) {
      setDrawingStart({ x: snapX, y: snapY });
      setCurrentPreview({ x: snapX, y: snapY, w: 0, h: 0 });
    } else if (mode === ToolMode.SET_PRINT_AREA) {
      setDrawingStart({ x: snapX, y: snapY });
      setCurrentPreview({ x: snapX, y: snapY, w: 0, h: 0 });
    }
  };

  const initiateInteraction = (id: string, type: 'seat' | 'zone', e: React.MouseEvent) => {
    if (mode !== ToolMode.SELECT) return;
    if (type === 'seat' && seatsLocked) return;
    if (type === 'zone' && zonesLocked) return;
    
    e.stopPropagation();
    let item = type === 'seat' ? seats.find(s => s.id === id) : zones.find(z => z.id === id);
    if (!item) return;

    let targetId = id;

    if (e.altKey) {
      const newId = crypto.randomUUID();
      const newItem = { ...item, id: newId, zIndex: getMaxZ() + 1 };
      if (type === 'seat') {
        setSeats(prev => [...prev, newItem as SeatType]);
      } else {
        setZones(prev => [...prev, newItem as ZoneType]);
      }
      targetId = newId;
      item = newItem;
    }

    setSelectedId(targetId);
    setSelectedType(type);

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left + canvasRef.current.scrollLeft;
    const y = e.clientY - rect.top + canvasRef.current.scrollTop;

    setInteractionState({
      type: 'drag',
      handle: null,
      startPos: { x, y },
      initialRect: { x: item.x, y: item.y, w: item.width, h: item.height }
    });
  };

  const initiateResize = (handle: ResizeHandle, e: React.MouseEvent) => {
    if (mode !== ToolMode.SELECT) return;
    if (selectedType === 'seat' && seatsLocked) return;
    if (selectedType === 'zone' && zonesLocked) return;

    e.stopPropagation();
    const item = selectedType === 'seat' 
      ? seats.find(s => s.id === selectedId) 
      : zones.find(z => z.id === selectedId);
    
    if (!item) return;

    setInteractionState({
      type: 'resize',
      handle,
      startPos: { x: e.clientX, y: e.clientY },
      initialRect: { x: item.x, y: item.y, w: item.width, h: item.height }
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left + canvasRef.current.scrollLeft;
    const y = e.clientY - rect.top + canvasRef.current.scrollTop;

    if (interactionState.type === 'drag' && selectedId) {
      const deltaX = x - interactionState.startPos.x;
      const deltaY = y - interactionState.startPos.y;
      const newX = Math.round((interactionState.initialRect.x + deltaX) / GRID_SIZE) * GRID_SIZE;
      const newY = Math.round((interactionState.initialRect.y + deltaY) / GRID_SIZE) * GRID_SIZE;
      
      if (selectedType === 'seat') {
        setSeats(prev => prev.map(s => s.id === selectedId ? { ...s, x: newX, y: newY } : s));
      } else {
        setZones(prev => prev.map(z => z.id === selectedId ? { ...z, x: newX, y: newY } : z));
      }
    } else if (interactionState.type === 'resize' && selectedId && interactionState.handle) {
      const deltaX = e.clientX - interactionState.startPos.x;
      const deltaY = e.clientY - interactionState.startPos.y;
      const h = interactionState.handle;
      const initial = interactionState.initialRect;

      let nextRect = { ...initial };

      if (h.includes('e')) nextRect.w = Math.max(GRID_SIZE, Math.round((initial.w + deltaX) / GRID_SIZE) * GRID_SIZE);
      if (h.includes('s')) nextRect.h = Math.max(GRID_SIZE, Math.round((initial.h + deltaY) / GRID_SIZE) * GRID_SIZE);
      if (h.includes('w')) {
        const snappedW = Math.max(GRID_SIZE, Math.round((initial.w - deltaX) / GRID_SIZE) * GRID_SIZE);
        const actualDelta = initial.w - snappedW;
        nextRect.w = snappedW;
        nextRect.x = initial.x + actualDelta;
      }
      if (h.includes('n')) {
        const snappedH = Math.max(GRID_SIZE, Math.round((initial.h - deltaY) / GRID_SIZE) * GRID_SIZE);
        const actualDelta = initial.h - snappedH;
        nextRect.h = snappedH;
        nextRect.y = initial.y + actualDelta;
      }

      if (selectedType === 'seat') {
        setSeats(prev => prev.map(s => s.id === selectedId ? { ...s, x: nextRect.x, y: nextRect.y, width: nextRect.w, height: nextRect.h } : s));
      } else {
        setZones(prev => prev.map(z => z.id === selectedId ? { ...z, x: nextRect.x, y: nextRect.y, width: nextRect.w, height: nextRect.h } : z));
      }
    } else if (drawingStart) {
      const w = Math.round((x - drawingStart.x) / GRID_SIZE) * GRID_SIZE;
      const h = Math.round((y - drawingStart.y) / GRID_SIZE) * GRID_SIZE;
      setCurrentPreview({
        x: w < 0 ? drawingStart.x + w : drawingStart.x,
        y: h < 0 ? drawingStart.y + h : drawingStart.y,
        w: Math.abs(w),
        h: Math.abs(h)
      });
    }
  };

  const handleMouseUp = () => {
    if (drawingStart && currentPreview && currentPreview.w >= GRID_SIZE && currentPreview.h >= GRID_SIZE) {
      if (mode === ToolMode.ADD_ZONE) {
        const newZone: ZoneType = {
          id: crypto.randomUUID(),
          x: currentPreview.x,
          y: currentPreview.y,
          width: currentPreview.w,
          height: currentPreview.h,
          name: 'Defined Area',
          color: '#3b82f6',
          fontSize: 10,
          zIndex: getMaxZ() + 1
        };
        setZones([...zones, newZone]);
        setSelectedId(newZone.id);
        setSelectedType('zone');
        setMode(ToolMode.SELECT);
      } else if (mode === ToolMode.SET_PRINT_AREA) {
        setPrintBoundary({
          x: currentPreview.x,
          y: currentPreview.y,
          width: currentPreview.w,
          height: currentPreview.h
        });
        setMode(ToolMode.SELECT);
      }
    }
    setInteractionState({ type: null, handle: null, startPos: { x: 0, y: 0 }, initialRect: { x: 0, y: 0, w: 0, h: 0 } });
    setDrawingStart(null);
    setCurrentPreview(null);
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (mode === ToolMode.ADD_SEAT && !seatsLocked) {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (rect) {
        const x = e.clientX - rect.left + canvasRef.current.scrollLeft;
        const y = e.clientY - rect.top + canvasRef.current.scrollTop;
        addSeat(x, y, selectedFurnitureId);
      }
    }
  };

  const addSeat = (x: number, y: number, furnitureId: string) => {
    const furniture = FURNITURE_ICONS.find(f => f.id === furnitureId) || FURNITURE_ICONS[0];
    const w = furniture.defaultW || DEFAULT_SEAT_WIDTH;
    const h = furniture.defaultH || DEFAULT_SEAT_HEIGHT;
    const snappedX = Math.round((x - w/2) / GRID_SIZE) * GRID_SIZE;
    const snappedY = Math.round((y - h/2) / GRID_SIZE) * GRID_SIZE;
    
    const newSeat: SeatType = {
      id: crypto.randomUUID(),
      x: snappedX,
      y: snappedY,
      width: w,
      height: h,
      occupant: furniture.label,
      department: 'Facilities',
      rotation: 0,
      icon: furnitureId,
      color: '#ffffff',
      fontSize: 9,
      zIndex: getMaxZ() + 1
    };
    setSeats([...seats, newSeat]);
    setSelectedId(newSeat.id);
    setSelectedType('seat');
    setMode(ToolMode.SELECT);
  };

  const updateItem = (updates: any) => {
    if (!selectedId) return;
    if (selectedType === 'seat') {
      if (seatsLocked) return;
      setSeats(seats.map(s => s.id === selectedId ? { ...s, ...updates } : s));
    } else {
      if (zonesLocked) return;
      setZones(zones.map(z => z.id === selectedId ? { ...z, ...updates } : z));
    }
  };

  const arrangeItem = (action: 'front' | 'back' | 'forward' | 'backward') => {
    if (!selectedId) return;
    const maxZ = getMaxZ();
    const minZ = getMinZ();
    
    const currentZ = selectedType === 'seat' 
      ? seats.find(s => s.id === selectedId)?.zIndex 
      : zones.find(z => z.id === selectedId)?.zIndex;
    
    if (currentZ === undefined) return;

    let nextZ = currentZ;
    switch(action) {
      case 'front': nextZ = maxZ + 1; break;
      case 'back': nextZ = minZ - 1; break;
      case 'forward': nextZ = currentZ + 1; break;
      case 'backward': nextZ = currentZ - 1; break;
    }

    updateItem({ zIndex: nextZ });
  };

  const deleteItem = (idToDelete?: string) => {
    const targetId = idToDelete || selectedId;
    if (!targetId) return;
    if (seats.find(s => s.id === targetId)) {
      if (seatsLocked) return;
      setSeats(prev => prev.filter(s => s.id !== targetId));
    } else {
      if (zonesLocked) return;
      setZones(prev => prev.filter(z => z.id !== targetId));
    }
    if (targetId === selectedId) {
      setSelectedId(null);
      setSelectedType(null);
    }
  };

  const selectedItem = selectedType === 'seat' ? seats.find(s => s.id === selectedId) : zones.find(z => z.id === selectedId);

  const handleAiAsk = async () => {
    if (!aiInput.trim()) return;
    setIsAiLoading(true);
    const result = await getAILayoutSuggestion(aiInput, seats.length);
    alert(result);
    setIsAiLoading(false);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 select-none text-slate-900">
      <aside className="w-80 bg-white border-r border-slate-200 flex flex-col shadow-sm z-20 no-print">
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-center gap-3 text-indigo-600 mb-1">
            <Layout size={26} strokeWidth={2.5} />
            <h1 className="text-xl font-bold tracking-tight">Blueprint PRO</h1>
          </div>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Office Space Designer</p>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar">
          <div>
            <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
              <Layers size={14} /> Layers
            </h3>
            <div className="space-y-2">
              <div className={`flex items-center justify-between p-3 rounded-xl border transition-all ${zonesLocked ? 'bg-slate-50 border-slate-200' : 'bg-white border-slate-200 hover:border-indigo-200'}`}>
                <div className="flex items-center gap-3">
                  <BoxSelect size={18} className={zonesLocked ? 'text-slate-400' : 'text-indigo-600'} />
                  <span className={`text-xs font-semibold ${zonesLocked ? 'text-slate-400' : 'text-slate-700'}`}>Architectural</span>
                </div>
                <button onClick={() => setZonesLocked(!zonesLocked)} className={`p-2 rounded-lg transition-colors ${zonesLocked ? 'bg-red-50 text-red-500' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                  {zonesLocked ? <Lock size={14} /> : <Unlock size={14} />}
                </button>
              </div>
              <div className={`flex items-center justify-between p-3 rounded-xl border transition-all ${seatsLocked ? 'bg-slate-50 border-slate-200' : 'bg-white border-slate-200 hover:border-emerald-200'}`}>
                <div className="flex items-center gap-3">
                  <Plus size={18} className={seatsLocked ? 'text-slate-400' : 'text-emerald-600'} />
                  <span className={`text-xs font-semibold ${seatsLocked ? 'text-slate-400' : 'text-slate-700'}`}>Furniture</span>
                </div>
                <button onClick={() => setSeatsLocked(!seatsLocked)} className={`p-2 rounded-lg transition-colors ${seatsLocked ? 'bg-red-50 text-red-500' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                  {seatsLocked ? <Lock size={14} /> : <Unlock size={14} />}
                </button>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">Tools</h3>
            <div className="space-y-2">
              <button onClick={() => setMode(ToolMode.SELECT)} className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all ${mode === ToolMode.SELECT ? 'bg-indigo-600 border-indigo-500 text-white shadow-md' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-200'}`}>
                <MousePointer2 size={18} />
                <span className="text-xs font-bold uppercase tracking-wide">Selection</span>
              </button>
              <button disabled={zonesLocked} onClick={() => setMode(ToolMode.ADD_ZONE)} className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all ${zonesLocked ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed' : mode === ToolMode.ADD_ZONE ? 'bg-indigo-600 border-indigo-500 text-white shadow-md' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-200'}`}>
                <BoxSelect size={18} />
                <span className="text-xs font-bold uppercase tracking-wide">Draw Area</span>
              </button>
              <div className="relative">
                <button disabled={seatsLocked} onClick={() => setShowInsertDropdown(!showInsertDropdown)} className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all ${seatsLocked ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed' : mode === ToolMode.ADD_SEAT ? 'bg-emerald-600 border-emerald-500 text-white shadow-md' : 'bg-white border-slate-200 text-slate-600 hover:border-emerald-200'}`}>
                  <div className="flex items-center gap-3"><Plus size={18} /><span className="text-xs font-bold uppercase tracking-wide">Insert Block</span></div>
                  {showInsertDropdown ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
                {showInsertDropdown && (
                  <div className="absolute left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden max-h-64 overflow-y-auto custom-scrollbar">
                    {FURNITURE_ICONS.map(f => (
                      <button key={f.id} onClick={() => { setSelectedFurnitureId(f.id); setMode(ToolMode.ADD_SEAT); setShowInsertDropdown(false); }} className="w-full flex items-center gap-3 p-3 hover:bg-slate-50 text-xs font-medium border-b border-slate-100 last:border-0">
                        <f.icon size={16} className="text-slate-400" />{f.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button onClick={() => setMode(ToolMode.SET_PRINT_AREA)} className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all ${mode === ToolMode.SET_PRINT_AREA ? 'bg-amber-600 border-amber-500 text-white shadow-md' : 'bg-white border-slate-200 text-slate-600 hover:border-amber-200'}`}>
                <Printer size={18} />
                <span className="text-xs font-bold uppercase tracking-wide">Print Area</span>
              </button>
            </div>
          </div>

          <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
            <div className="flex items-center gap-2 mb-3"><Sparkles size={16} className="text-indigo-600" /><h3 className="text-[10px] font-bold uppercase text-indigo-700">AI Assistant</h3></div>
            <textarea placeholder="e.g., Optimal collaborative layout..." value={aiInput} onChange={(e) => setAiInput(e.target.value)} className="w-full bg-white border border-indigo-200 rounded-xl p-3 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none h-16 mb-3" />
            <button disabled={isAiLoading} onClick={handleAiAsk} className="w-full py-2.5 bg-indigo-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider hover:bg-indigo-700 transition-all shadow-sm">{isAiLoading ? 'Analyzing...' : 'Generate Suggestions'}</button>
          </div>
        </div>

        <div className="p-5 border-t border-slate-200 space-y-3">
          <button onClick={saveLayout} className="w-full flex items-center justify-center gap-3 py-3.5 bg-slate-900 text-white rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-black transition-all shadow-lg"><Save size={18} />Save Project</button>
          
          <div className="relative">
            <button onClick={() => setShowExportDropdown(!showExportDropdown)} className="w-full flex items-center justify-center gap-3 py-3 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-slate-50 transition-all">
              <Download size={18} /> Export Blueprint {showExportDropdown ? <ChevronUp size={14} className="ml-auto" /> : <ChevronDown size={14} className="ml-auto" />}
            </button>
            {showExportDropdown && (
              <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-slate-200 rounded-xl shadow-2xl z-50 overflow-hidden">
                <button onClick={() => { exportJSON(); setShowExportDropdown(false); }} className="w-full flex items-center gap-3 p-4 hover:bg-slate-50 text-xs font-bold text-slate-700 border-b border-slate-100"><FileJson size={18} className="text-indigo-500" /> Download JSON (.blueprint)</button>
                <button onClick={() => { exportPNG(); setShowExportDropdown(false); }} className="w-full flex items-center gap-3 p-4 hover:bg-slate-50 text-xs font-bold text-slate-700 border-b border-slate-100"><FileImage size={18} className="text-emerald-500" /> Export PNG Image</button>
                <button onClick={() => { handlePrint(); setShowExportDropdown(false); }} className="w-full flex items-center gap-3 p-4 hover:bg-slate-50 text-xs font-bold text-slate-700"><FileText size={18} className="text-amber-500" /> Print to PDF</button>
              </div>
            )}
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col relative overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-10 shrink-0 z-10 no-print">
          <input value={floorName} onChange={(e) => setFloorName(e.target.value)} className="text-lg font-bold text-slate-900 bg-transparent border-none focus:ring-0 w-80 italic tracking-tight" />
          <div className="flex items-center gap-4">
             {mode === ToolMode.SET_PRINT_AREA && (
               <div className="flex items-center gap-2 px-4 py-2 bg-amber-100 border border-amber-200 rounded-lg text-xs font-bold text-amber-700 animate-pulse">
                 Drag to set print area. Press ESC to cancel.
               </div>
             )}
             <div className="flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-full text-[10px] font-bold text-slate-500 uppercase">
               <div className="w-2 h-2 rounded-full bg-emerald-500"></div>{seats.length} Furniture Blocks
             </div>
             <button className="p-2 text-slate-400 hover:text-slate-600 transition-colors"><Settings size={20} /></button>
          </div>
        </header>

        <div 
          ref={canvasRef} 
          onMouseDown={handleMouseDownOnCanvas} 
          onMouseMove={handleMouseMove} 
          onMouseUp={handleMouseUp} 
          onClick={handleCanvasClick} 
          className={`flex-1 overflow-auto p-20 relative bg-slate-100/50 transition-all canvas-container ${mode === ToolMode.ADD_SEAT ? 'cursor-crosshair' : mode === ToolMode.SET_PRINT_AREA ? 'cursor-crosshair' : ''}`}
        >
          <div className="absolute inset-0 grid-bg opacity-10 pointer-events-none"></div>
          <div className="absolute inset-0 grid-bg-bold opacity-10 pointer-events-none"></div>
          
          <div ref={printRef} className="min-w-[2400px] min-h-[1600px] bg-white relative shadow-2xl border border-slate-200 rounded-sm blueprint-paper">
             <div className="absolute top-4 left-4 bg-slate-100/80 backdrop-blur rounded-lg px-4 py-2 border border-slate-200 text-[10px] text-slate-500 font-bold uppercase tracking-widest flex items-center gap-3 z-[10001] no-print">
               <span className="flex items-center gap-1"><kbd className="bg-white border border-slate-300 px-1.5 py-0.5 rounded shadow-sm">Ctrl+C</kbd> Copy</span>
               <span className="flex items-center gap-1"><kbd className="bg-white border border-slate-300 px-1.5 py-0.5 rounded shadow-sm">Ctrl+V</kbd> Paste</span>
               <span className="flex items-center gap-1"><kbd className="bg-white border border-slate-300 px-1.5 py-0.5 rounded shadow-sm">Alt</kbd>+Drag Clone</span>
             </div>

             {printBoundary && (
               <div className="absolute border-[3px] border-amber-400/50 border-dashed pointer-events-none z-[10005] print-area-indicator" style={{ left: `${printBoundary.x}px`, top: `${printBoundary.y}px`, width: `${printBoundary.width}px`, height: `${printBoundary.height}px` }}>
                  <div className="absolute -top-6 left-0 text-[10px] font-black text-amber-600 uppercase tracking-widest">Target Print Area</div>
                  <button onClick={(e) => { e.stopPropagation(); setPrintBoundary(null); }} className="absolute -top-2 -right-2 w-6 h-6 bg-amber-500 text-white rounded-full flex items-center justify-center shadow-lg pointer-events-auto hover:bg-amber-600 no-print"><Trash size={12} /></button>
               </div>
             )}

             {currentPreview && (
               <div className={`absolute border-2 pointer-events-none z-[10000] ${mode === ToolMode.SET_PRINT_AREA ? 'border-amber-500 bg-amber-500/5' : 'border-indigo-500 bg-indigo-500/5'} border-dashed`} style={{ left: `${currentPreview.x}px`, top: `${currentPreview.y}px`, width: `${currentPreview.w}px`, height: `${currentPreview.h}px` }} />
             )}
             
             <ZoneLayer 
               zones={zones} 
               selectedId={selectedId} 
               selectedType={selectedType}
               onMouseDown={(id, e) => initiateInteraction(id, 'zone', e)} 
               onResizeStart={initiateResize} 
               isLocked={zonesLocked}
             />
             
             {seats.map(seat => (
               <Seat 
                 key={seat.id} 
                 seat={seat} 
                 isSelected={selectedId === seat.id && selectedType === 'seat'} 
                 onMouseDown={(e) => seatsLocked ? null : initiateInteraction(seat.id, 'seat', e)}
                 onResizeStart={initiateResize} 
                 isDragging={interactionState.type === 'drag' && selectedId === seat.id} 
               />
             ))}
          </div>
        </div>

        {selectedItem && (
          <div className="absolute right-10 top-24 w-80 bg-white border border-slate-200 rounded-2xl shadow-2xl p-6 z-30 animate-in slide-in-from-right-4 duration-200 max-h-[80vh] overflow-y-auto custom-scrollbar inspector-panel no-print">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Inspector</h2>
              <div className="flex items-center gap-2">
                <button onClick={copySelection} title="Copy (Ctrl+C)" className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"><Copy size={16} /></button>
                <button onClick={() => setSelectedId(null)} className="p-2 text-slate-400 hover:text-slate-600 transition-colors"><ChevronDown size={20} /></button>
              </div>
            </div>
            
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><label className="text-[8px] font-bold text-slate-400 uppercase">Pos X</label><input type="number" value={selectedItem.x} onChange={(e) => updateItem({ x: parseInt(e.target.value) || 0 })} className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-mono" /></div>
                <div className="space-y-1"><label className="text-[8px] font-bold text-slate-400 uppercase">Pos Y</label><input type="number" value={selectedItem.y} onChange={(e) => updateItem({ y: parseInt(e.target.value) || 0 })} className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-mono" /></div>
                <div className="space-y-1"><label className="text-[8px] font-bold text-slate-400 uppercase">Width</label><input type="number" value={selectedItem.width} onChange={(e) => updateItem({ width: parseInt(e.target.value) || 0 })} className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-mono" /></div>
                <div className="space-y-1"><label className="text-[8px] font-bold text-slate-400 uppercase">Height</label><input type="number" value={selectedItem.height} onChange={(e) => updateItem({ height: parseInt(e.target.value) || 0 })} className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-mono" /></div>
              </div>

              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Arrange Layers</label>
                <div className="grid grid-cols-4 gap-2">
                  <button onClick={() => arrangeItem('front')} title="Bring to Front" className="flex items-center justify-center p-2 bg-slate-50 border border-slate-200 rounded-lg hover:bg-indigo-50 hover:border-indigo-200 transition-colors"><ChevronLast size={18} className="rotate-[-90deg]" /></button>
                  <button onClick={() => arrangeItem('forward')} title="Bring Forward" className="flex items-center justify-center p-2 bg-slate-50 border border-slate-200 rounded-lg hover:bg-indigo-50 hover:border-indigo-200 transition-colors"><ArrowUp size={18} /></button>
                  <button onClick={() => arrangeItem('backward')} title="Send Backward" className="flex items-center justify-center p-2 bg-slate-50 border border-slate-200 rounded-lg hover:bg-indigo-50 hover:border-indigo-200 transition-colors"><ArrowDown size={18} /></button>
                  <button onClick={() => arrangeItem('back')} title="Send to Back" className="flex items-center justify-center p-2 bg-slate-50 border border-slate-200 rounded-lg hover:bg-indigo-50 hover:border-indigo-200 transition-colors"><ChevronFirst size={18} className="rotate-[-90deg]" /></button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                  {selectedType === 'seat' ? 'Occupant & Description' : 'Area Label'}
                </label>
                <textarea 
                  value={selectedType === 'seat' ? (selectedItem as SeatType).occupant : (selectedItem as ZoneType).name} 
                  onChange={(e) => updateItem(selectedType === 'seat' ? { occupant: e.target.value } : { name: e.target.value })} 
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-700 outline-none focus:border-indigo-500 min-h-[60px] resize-y" 
                  placeholder="Enter label (Newlines allowed)"
                />
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center text-[9px] font-black text-slate-400 uppercase tracking-widest">
                  <label className="flex items-center gap-1"><Type size={12} /> Label Size</label>
                  <span className="font-mono text-indigo-600">{selectedItem.fontSize || 10}px</span>
                </div>
                <input 
                  type="range" 
                  min="6" 
                  max="48" 
                  step="1" 
                  value={selectedItem.fontSize || 10} 
                  onChange={(e) => updateItem({ fontSize: parseInt(e.target.value) })} 
                  className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600" 
                />
              </div>

              <div className="space-y-3">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Color Theme</label>
                <div className="flex items-center gap-3">
                  <input 
                    type="color" 
                    value={selectedItem.color && selectedItem.color.startsWith('#') ? selectedItem.color : '#ffffff'} 
                    onChange={(e) => updateItem({ color: e.target.value })}
                    className="w-12 h-12 rounded-lg cursor-pointer border border-slate-200 bg-white p-1"
                  />
                  <div className="flex flex-col flex-1">
                    <span className="text-[10px] font-mono text-slate-500 uppercase tracking-tight">Hex</span>
                    <input 
                      type="text" 
                      value={selectedItem.color} 
                      onChange={(e) => updateItem({ color: e.target.value })}
                      className="bg-slate-50 border border-slate-200 rounded p-1.5 text-xs font-mono w-full uppercase"
                    />
                  </div>
                </div>
              </div>

              {selectedType === 'seat' && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-[9px] font-black text-slate-400 uppercase tracking-widest">
                    <label>Orientation</label>
                    <span className="font-mono text-indigo-600">{(selectedItem as SeatType).rotation}°</span>
                  </div>
                  <input type="range" min="0" max="315" step="45" value={(selectedItem as SeatType).rotation} onChange={(e) => updateItem({ rotation: parseInt(e.target.value) })} className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600" />
                </div>
              )}

              <div className="pt-6 border-t border-slate-100">
                <button onClick={() => deleteItem()} className="w-full flex items-center justify-center gap-2 py-3.5 text-red-500 bg-red-50 hover:bg-red-100 rounded-2xl text-[10px] font-bold uppercase tracking-widest transition-all">
                  <Trash size={14} /> Remove Entity
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
