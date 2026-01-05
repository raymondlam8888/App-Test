
import { 
  Monitor, 
  Armchair, 
  Sofa, 
  Trees, 
  Coffee, 
  User, 
  Briefcase,
  Table,
  DoorOpen,
  Square,
  Circle,
  Lamp,
  Tv
} from 'lucide-react';

export const GRID_SIZE = 20;
export const DEFAULT_SEAT_WIDTH = 60;
export const DEFAULT_SEAT_HEIGHT = 60;

export const DEPARTMENTS = [
  'Engineering',
  'Design',
  'Marketing',
  'HR',
  'Sales',
  'Operations',
  'Finance',
  'Facilities'
];

export const FURNITURE_ICONS = [
  { id: 'monitor', icon: Monitor, label: 'Workstation', defaultW: 60, defaultH: 60 },
  { id: 'briefcase', icon: Briefcase, label: 'Manager Desk', defaultW: 80, defaultH: 60 },
  { id: 'table', icon: Table, label: 'Meeting Table', defaultW: 120, defaultH: 80 },
  { id: 'armchair', icon: Armchair, label: 'Single Chair', defaultW: 40, defaultH: 40 },
  { id: 'sofa', icon: Sofa, label: 'Lounge Sofa', defaultW: 100, defaultH: 40 },
  { id: 'door', icon: DoorOpen, label: 'Doorway', defaultW: 80, defaultH: 20 },
  { id: 'trees', icon: Trees, label: 'Office Plant', defaultW: 40, defaultH: 40 },
  { id: 'coffee', icon: Coffee, label: 'Break Area', defaultW: 60, defaultH: 40 },
  { id: 'tv', icon: Tv, label: 'Display Screen', defaultW: 80, defaultH: 20 },
  { id: 'lamp', icon: Lamp, label: 'Floor Lamp', defaultW: 20, defaultH: 20 },
  { id: 'square', icon: Square, label: 'Generic Block', defaultW: 40, defaultH: 40 },
  { id: 'circle', icon: Circle, label: 'Round Table', defaultW: 60, defaultH: 60 },
];

export const CUSTOM_COLORS = [
  { name: 'Default', value: '' },
  { name: 'Indigo', value: 'bg-indigo-900/40 border-indigo-500 text-indigo-300' },
  { name: 'Emerald', value: 'bg-emerald-900/40 border-emerald-500 text-emerald-300' },
  { name: 'Rose', value: 'bg-rose-900/40 border-rose-500 text-rose-300' },
  { name: 'Amber', value: 'bg-amber-900/40 border-amber-500 text-amber-300' },
  { name: 'Cyan', value: 'bg-cyan-900/40 border-cyan-500 text-cyan-300' },
  { name: 'Slate', value: 'bg-slate-700 border-slate-400 text-slate-200' },
  { name: 'Danger', value: 'bg-red-900/40 border-red-500 text-red-300' },
];

export const ZONE_COLORS = [
  { name: 'Blue', bg: 'bg-blue-900/20', border: 'border-blue-500/50', text: 'text-blue-400' },
  { name: 'Green', bg: 'bg-emerald-900/20', border: 'border-emerald-500/50', text: 'text-emerald-400' },
  { name: 'Amber', bg: 'bg-amber-900/20', border: 'border-amber-500/50', text: 'text-amber-400' },
  { name: 'Rose', bg: 'bg-rose-900/20', border: 'border-rose-500/50', text: 'text-rose-400' },
  { name: 'Slate', bg: 'bg-slate-800/20', border: 'border-slate-500/50', text: 'text-slate-400' },
];

export const DEPT_COLORS: Record<string, string> = {
  'Engineering': 'bg-blue-950/30 border-blue-500/50 text-blue-300',
  'Design': 'bg-purple-950/30 border-purple-500/50 text-purple-300',
  'Marketing': 'bg-pink-950/30 border-pink-500/50 text-pink-300',
  'HR': 'bg-green-950/30 border-green-500/50 text-green-300',
  'Sales': 'bg-yellow-950/30 border-yellow-500/50 text-yellow-300',
  'Operations': 'bg-orange-950/30 border-orange-500/50 text-orange-300',
  'Finance': 'bg-teal-950/30 border-teal-500/50 text-teal-300',
  'Default': 'bg-slate-900 border-slate-600 text-slate-400'
};
