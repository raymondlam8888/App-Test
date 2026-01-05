
import React from 'react';
import { Seat as SeatType, ResizeHandle } from '../types';
import { FURNITURE_ICONS } from '../constants';

interface SeatProps {
  seat: SeatType;
  isSelected: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onResizeStart: (handle: ResizeHandle, e: React.MouseEvent) => void;
  isDragging?: boolean;
}

const Seat: React.FC<SeatProps> = ({ seat, isSelected, onMouseDown, onResizeStart, isDragging }) => {
  const IconConfig = FURNITURE_ICONS.find(i => i.id === seat.icon) || FURNITURE_ICONS[0];
  const Icon = IconConfig.icon;
  const handles: ResizeHandle[] = ['nw', 'ne', 'sw', 'se', 'n', 's', 'e', 'w'];

  const bgStyle = seat.color && seat.color.startsWith('#') ? seat.color : '#ffffff';
  const fontSize = seat.fontSize || 9;

  return (
    <div
      onMouseDown={onMouseDown}
      style={{
        left: `${seat.x}px`,
        top: `${seat.y}px`,
        width: `${seat.width}px`,
        height: `${seat.height}px`,
        transform: `rotate(${seat.rotation}deg)`,
        backgroundColor: bgStyle,
        zIndex: isSelected ? 9999 : seat.zIndex,
      }}
      className={`absolute transition-all duration-75 cursor-move border rounded flex flex-col items-center justify-center p-1 shadow-sm overflow-hidden ${
        isSelected ? 'ring-2 ring-indigo-500/30 border-indigo-500' : 'border-slate-300 hover:border-slate-400'
      } ${isDragging ? 'opacity-50 scale-105 shadow-2xl' : ''}`}
    >
      <Icon size={Math.max(12, Math.min(seat.width, seat.height) * 0.3)} className="opacity-60 text-slate-700 shrink-0" />
      
      {seat.width > 30 && seat.occupant && (
        <div 
          style={{ fontSize: `${fontSize}px` }}
          className="font-semibold text-center leading-tight w-full px-1 mt-1 opacity-80 tracking-tight text-slate-700 whitespace-pre-wrap break-words overflow-hidden"
        >
          {seat.occupant}
        </div>
      )}

      {isSelected && handles.map(h => (
        <div
          key={h}
          onMouseDown={(e) => {
            e.stopPropagation();
            onResizeStart(h, e);
          }}
          className={`absolute w-2.5 h-2.5 bg-white border border-indigo-600 rounded-full z-[10000] pointer-events-auto hover:bg-indigo-600 transition-colors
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
        <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[8px] px-2 py-0.5 rounded whitespace-nowrap z-[10000] font-mono shadow-md">
          {seat.width} x {seat.height}
        </div>
      )}
    </div>
  );
};

export default Seat;
