
import React, { useMemo } from 'react';
import { Zone as ZoneType, ResizeHandle } from '../types';

interface ZoneLayerProps {
  zones: ZoneType[];
  selectedId: string | null;
  selectedType: string | null;
  onMouseDown: (id: string, e: React.MouseEvent) => void;
  onResizeStart: (handle: ResizeHandle, e: React.MouseEvent) => void;
  isLocked: boolean;
}

const ZoneLayer: React.FC<ZoneLayerProps> = ({ zones, selectedId, selectedType, onMouseDown, onResizeStart, isLocked }) => {
  const areConnected = (a: ZoneType, b: ZoneType) => {
    return !(
      a.x + a.width < b.x ||
      b.x + b.width < a.x ||
      a.y + a.height < b.y ||
      b.y + b.height < a.y
    );
  };

  const clusters = useMemo(() => {
    const colorGroups: Record<string, ZoneType[]> = {};
    zones.forEach(z => {
      const color = z.color || '#3b82f6';
      if (!colorGroups[color]) colorGroups[color] = [];
      colorGroups[color].push(z);
    });

    const allClusters: { 
      color: string; 
      zones: ZoneType[]; 
      bounds: { x1: number; y1: number; x2: number; y2: number };
      boundarySegments: { x1: number; y1: number; x2: number; y2: number }[];
    }[] = [];

    Object.entries(colorGroups).forEach(([color, colorZones]) => {
      const visited = new Set<string>();
      
      colorZones.forEach(z => {
        if (visited.has(z.id)) return;

        const clusterZones: ZoneType[] = [];
        const queue = [z];
        visited.add(z.id);

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

        while (queue.length > 0) {
          const current = queue.shift()!;
          clusterZones.push(current);
          
          minX = Math.min(minX, current.x);
          minY = Math.min(minY, current.y);
          maxX = Math.max(maxX, current.x + current.width);
          maxY = Math.max(maxY, current.y + current.height);

          colorZones.forEach(other => {
            if (!visited.has(other.id) && areConnected(current, other)) {
              visited.add(other.id);
              queue.push(other);
            }
          });
        }

        const xCoords = Array.from(new Set(clusterZones.flatMap(cz => [cz.x, cz.x + cz.width]))).sort((a, b) => a - b);
        const yCoords = Array.from(new Set(clusterZones.flatMap(cz => [cz.y, cz.y + cz.height]))).sort((a, b) => a - b);
        const segments: { x1: number; y1: number; x2: number; y2: number }[] = [];

        for (let j = 0; j < yCoords.length; j++) {
          const y = yCoords[j];
          for (let i = 0; i < xCoords.length - 1; i++) {
            const xStart = xCoords[i];
            const xEnd = xCoords[i + 1];
            const midX = (xStart + xEnd) / 2;
            const filledAbove = clusterZones.some(cz => midX > cz.x && midX < cz.x + cz.width && y > cz.y && y <= cz.y + cz.height);
            const filledBelow = clusterZones.some(cz => midX > cz.x && midX < cz.x + cz.width && y >= cz.y && y < cz.y + cz.height);
            if (filledAbove !== filledBelow) segments.push({ x1: xStart, y1: y, x2: xEnd, y2: y });
          }
        }

        for (let i = 0; i < xCoords.length; i++) {
          const x = xCoords[i];
          for (let j = 0; j < yCoords.length - 1; j++) {
            const yStart = yCoords[j];
            const yEnd = yCoords[j + 1];
            const midY = (yStart + yEnd) / 2;
            const filledLeft = clusterZones.some(cz => midY > cz.y && midY < cz.y + cz.height && x > cz.x && x <= cz.x + cz.width);
            const filledRight = clusterZones.some(cz => midY > cz.y && midY < cz.y + cz.height && x >= cz.x && x < cz.x + cz.width);
            if (filledLeft !== filledRight) segments.push({ x1: x, y1: yStart, x2: x, y2: yEnd });
          }
        }

        allClusters.push({ 
          color, 
          zones: clusterZones, 
          bounds: { x1: minX, y1: minY, x2: maxX, y2: maxY },
          boundarySegments: segments
        });
      });
    });

    return allClusters;
  }, [zones]);

  const handles: ResizeHandle[] = ['nw', 'ne', 'sw', 'se', 'n', 's', 'e', 'w'];

  return (
    <div className="absolute inset-0 pointer-events-none">
      <svg className="absolute inset-0 w-full h-full">
        {clusters.map((cluster, cIndex) => {
          // Visual elements use the highest zIndex in the cluster to determine stacking
          const maxZ = Math.max(...cluster.zones.map(z => z.zIndex));
          return (
            <g key={`cluster-${cIndex}`} style={{ zIndex: maxZ } as any}>
              <g style={{ isolation: 'isolate', opacity: 0.12 }}>
                {cluster.zones.map(z => (
                  <rect key={`fill-${z.id}`} x={z.x} y={z.y} width={z.width} height={z.height} fill={cluster.color} />
                ))}
              </g>
              <g>
                {cluster.boundarySegments.map((seg, sIdx) => (
                  <line key={`seg-${sIdx}`} x1={seg.x1} y1={seg.y1} x2={seg.x2} y2={seg.y2} stroke={cluster.color} strokeWidth="2.5" strokeDasharray="6 3" strokeLinecap="round" />
                ))}
              </g>
            </g>
          );
        })}
      </svg>

      {clusters.map((cluster, cIndex) => {
        const centerX = (cluster.bounds.x1 + cluster.bounds.x2) / 2;
        const centerY = (cluster.bounds.y1 + cluster.bounds.y2) / 2;
        const groupName = cluster.zones[0]?.name || 'Area';
        const fontSize = cluster.zones[0]?.fontSize || 10;
        const maxWidth = cluster.bounds.x2 - cluster.bounds.x1 - 20;
        const maxZ = Math.max(...cluster.zones.map(z => z.zIndex));

        return (
          <div
            key={`label-${cIndex}`}
            style={{
              left: `${centerX}px`,
              top: `${centerY}px`,
              transform: 'translate(-50%, -50%)',
              color: cluster.color,
              fontSize: `${fontSize}px`,
              maxWidth: `${maxWidth}px`,
              zIndex: maxZ
            }}
            className="absolute pointer-events-none font-black tracking-wider opacity-60 text-center select-none drop-shadow-sm whitespace-pre-wrap break-words"
          >
            {groupName}
          </div>
        );
      })}

      {zones.map(z => {
        const isSelected = selectedId === z.id && selectedType === 'zone';
        return (
          <div
            key={`hit-${z.id}`}
            onMouseDown={(e) => onMouseDown(z.id, e)}
            style={{
              left: `${z.x}px`,
              top: `${z.y}px`,
              width: `${z.width}px`,
              height: `${z.height}px`,
              zIndex: isSelected ? 9998 : z.zIndex,
              pointerEvents: isLocked ? 'none' : 'auto'
            }}
            className={`absolute cursor-move ${isSelected ? 'z-[9999]' : ''} ${isLocked ? 'opacity-90' : ''}`}
          >
            {isSelected && (
              <>
                <div className="absolute inset-0 border-2 border-indigo-500 shadow-[0_0_12px_rgba(79,70,229,0.3)] rounded-sm pointer-events-none" />
                {handles.map(h => (
                  <div
                    key={h}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      onResizeStart(h, e);
                    }}
                    className={`absolute w-3 h-3 bg-white border-2 border-indigo-600 rounded-sm z-[10000] pointer-events-auto hover:bg-indigo-600 transition-colors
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
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[9px] px-2 py-0.5 rounded-sm whitespace-nowrap font-mono shadow-md z-[10000]">
                  {z.width} x {z.height}
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ZoneLayer;
