
import React from 'react';
import { Zone as ZoneType, ResizeHandle } from '../types';

interface ZoneProps {
  zone: ZoneType;
  isSelected: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onResizeStart: (handle: ResizeHandle, e: React.MouseEvent) => void;
}

const Zone: React.FC<ZoneProps> = ({ zone, isSelected, onMouseDown, onResizeStart }) => {
  const handles: ResizeHandle[] = ['nw', 'ne', 'sw', 'se', 'n', 's', 'e', 'w'];
  
  const hexToRgba = (hex: string, alpha: number) => {
    if (!hex || !hex.startsWith('#')) return 'rgba(59, 130, 246, 0.1)';
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const bgStyle = hexToRgba(zone.color, 0.1);
  const borderStyle = zone.color && zone.color.startsWith('#') ? zone.color : '#3b82f6';

  return (
    <div
      onMouseDown={onMouseDown}
      style={{
        left: `${zone.x}px`,
        top: `${zone.y}px`,
        width: `${zone.width}px`,
        height: `${zone.height}px`,
        backgroundColor: bgStyle,
        borderColor: borderStyle,
      }}
      className={`absolute border-2 border-dashed transition-all cursor-move rounded-sm flex flex-col items-center justify-start p-3 ${
        isSelected ? 'ring-2 ring-indigo-500/20 border-solid z-10 shadow-sm' : ''
      }`}
    >
      <div 
        style={{ color: borderStyle }}
        className="text-[9px] font-black uppercase tracking-[0.2em] opacity-80 pointer-events-none mt-2"
      >
        {zone.name || 'Defined Area'}
      </div>

      {isSelected && handles.map(h => (
        <div
          key={h}
          onMouseDown={(e) => {
            e.stopPropagation();
            onResizeStart(h, e);
          }}
          className={`absolute w-3 h-3 bg-white border-2 border-indigo-600 rounded-sm z-30 pointer-events-auto hover:bg-indigo-600 transition-colors
            ${h === 'nw' ? '-top-1.5 -left-1.5 cursor-nw-resize' : ''}
            ${h === 'ne' ? '-top-1.5 -right-1.5 cursor-ne-resize' : ''}
            ${h === 'sw' ? '-bottom-1.5 -left-1.5 cursor-sw-resize' : ''}
            ${h === 'se' ? '-bottom-1.5 -right-1.5 cursor-se-resize' : ''}
            ${h === 'n' ? '-top-1.5 left-1/2 -translate-x-1/2 cursor-n-resize' : ''}
            ${h === 's' ? '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-s-resize' : ''}
            ${h === 'e' ? 'top-1/2 -right-1.5 -translate-y-1/2 cursor-e-resize' : ''}
            ${h === 'w' ? 'top-1/2 -left-1.5 -translate-y-1/2 cursor-w-resize' : ''}
          `}
        />
      ))}

      {isSelected && (
        <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[9px] px-2 py-0.5 rounded-sm whitespace-nowrap font-mono shadow-md">
          {zone.width} x {zone.height}
        </div>
      )}
    </div>
  );
};

export default Zone;
