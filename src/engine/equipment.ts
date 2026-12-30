export type EquipmentId =
  | 'mirror'
  | 'arrow'
  | 'splitter'
  | 'portal'
  | 'gate'
  | 'ornament';

export interface EquipmentGuideEntry {
  id: EquipmentId;
  name: string;
  unlockStageLabel: string;
  summary: string;
  accentHex: string;
}

export const PUZZLE_EQUIPMENT: readonly EquipmentGuideEntry[] = [
  {
    id: 'mirror',
    name: 'Brass Mirror',
    unlockStageLabel: 'Stage 1+',
    summary: 'Two-way reflector (/ or \\) that bounces any incoming beam by 90°.',
    accentHex: '#E3B25B',
  },
  {
    id: 'arrow',
    name: 'Arrow Prism',
    unlockStageLabel: 'Stage 6+',
    summary: 'Four-way prism (↑ → ↓ ←) that steers light directly along its glowing arrow.',
    accentHex: '#F7C65E',
  },
  {
    id: 'splitter',
    name: 'Crystal Splitter',
    unlockStageLabel: 'Stage 8+',
    summary: 'Faceted crystal that lets light pass straight ahead AND splits a 90° branch.',
    accentHex: '#7DD3FC',
  },
  {
    id: 'portal',
    name: 'Twin Arch Portal',
    unlockStageLabel: 'Stage 11+',
    summary: 'Paired A↔A and B↔B portals warping beams past solid stone walls.',
    accentHex: '#C084FC',
  },
  {
    id: 'gate',
    name: 'Dhak Beat Gate',
    unlockStageLabel: 'Durga Puja 3+',
    summary: 'Ceremonial threshold doors opening and closing to the live dhak pulse.',
    accentHex: '#F06A6A',
  },
  {
    id: 'ornament',
    name: 'Stained Glass Ornament',
    unlockStageLabel: 'Christmas 2+',
    summary: 'Ruby and holly globes that tint beams — blend red and green into yellow.',
    accentHex: '#34D399',
  },
];
