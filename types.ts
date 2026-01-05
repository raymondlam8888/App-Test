
export enum ToolMode {
  SELECT = 'select',
  ADD_SEAT = 'add_seat',
  ADD_ZONE = 'add_zone',
  SET_PRINT_AREA = 'set_print_area',
}

export type ResizeHandle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export interface PrintBoundary {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Seat {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  occupant: string;
  department: string;
  rotation: number;
  icon?: string;
  color?: string;
  fontSize?: number;
  zIndex: number;
}

export interface Zone {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  name: string;
  color: string;
  fontSize?: number;
  zIndex: number;
}
