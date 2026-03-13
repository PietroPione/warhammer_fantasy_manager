import BeastmenData from './Beastmen.json';
import ChaosDwarfsData from './Chaos_Dwarfs.json';
import CoreData from './Core.json';
import DarkElvesData from './Dark_Elves.json';
import DemonsOfChaosData from './Demons_of_Chaos.json';
import HighElvesData from './High_Elves.json';
import LizardmenData from './Lizardmen.json';
import OgreKingdomsData from './Ogre_Kingdoms.json';
import OrcsAndGoblinsData from './Orcs_and_Goblins.json';
import SkavenData from './Skaven.json';
import TombKingsData from './Tomb_Kings.json';
import VampireCountsData from './Vampire_Counts.json';
import WarriorsOfChaosData from './Warriors_of_Chaos.json';
import WoodElvesData from './Wood_Elves.json';

export interface SpellCatalogEntry {
  numero: number;
  nome: string;
  valore_lancio: string;
  descrizione: string;
  tipo: string;
  rimane_in_gioco: boolean;
  fino_al_prossimo_turno: boolean;
}

interface LoreData {
  spells: SpellCatalogEntry[];
}

type BookData = Record<string, LoreData>;

export interface LoreCatalog {
  id: string;
  key: string;
  label: string;
  sphereId: string;
  spells: SpellCatalogEntry[];
}

export interface SphereCatalog {
  id: string;
  label: string;
  lores: LoreCatalog[];
}

interface RawSource {
  fileName: string;
  data: BookData;
}

const RAW_SOURCES: RawSource[] = [
  { fileName: 'Beastmen', data: BeastmenData as BookData },
  { fileName: 'Chaos_Dwarfs', data: ChaosDwarfsData as BookData },
  { fileName: 'Core', data: CoreData as BookData },
  { fileName: 'Dark_Elves', data: DarkElvesData as BookData },
  { fileName: 'Demons_of_Chaos', data: DemonsOfChaosData as BookData },
  { fileName: 'High_Elves', data: HighElvesData as BookData },
  { fileName: 'Lizardmen', data: LizardmenData as BookData },
  { fileName: 'Ogre_Kingdoms', data: OgreKingdomsData as BookData },
  { fileName: 'Orcs_and_Goblins', data: OrcsAndGoblinsData as BookData },
  { fileName: 'Skaven', data: SkavenData as BookData },
  { fileName: 'Tomb_Kings', data: TombKingsData as BookData },
  { fileName: 'Vampire_Counts', data: VampireCountsData as BookData },
  { fileName: 'Warriors_of_Chaos', data: WarriorsOfChaosData as BookData },
  { fileName: 'Wood_Elves', data: WoodElvesData as BookData },
];

const beautify = (value: string) => value.replace(/_/g, ' ');
const beautifyLore = (value: string) => value.replace(/^Lore_of_/, '').replace(/^Spells_of_/, '').replace(/_/g, ' ');

const createLore = (sphereId: string, key: string, spells: SpellCatalogEntry[]): LoreCatalog => ({
  id: `${sphereId}::${key}`,
  key,
  label: beautifyLore(key),
  sphereId,
  spells,
});

const buildCatalog = (): SphereCatalog[] => {
  const catalog: SphereCatalog[] = [];

  RAW_SOURCES.forEach(({ fileName, data }) => {
    const sphereId = fileName;
    const lores = Object.entries(data).map(([loreKey, loreData]) => createLore(sphereId, loreKey, loreData.spells || []));
    catalog.push({
      id: sphereId,
      label: beautify(fileName),
      lores,
    });
  });

  return catalog.sort((a, b) => a.label.localeCompare(b.label));
};

export const SPELL_CATALOG: SphereCatalog[] = buildCatalog();

export const SPELL_SPHERE_OPTIONS = SPELL_CATALOG.map(({ id, label }) => ({ id, label }));

export const getLoresBySphere = (sphereId: string): LoreCatalog[] => {
  return SPELL_CATALOG.find((sphere) => sphere.id === sphereId)?.lores || [];
};

export const getLoreById = (loreId: string): LoreCatalog | undefined => {
  for (const sphere of SPELL_CATALOG) {
    const match = sphere.lores.find((lore) => lore.id === loreId);
    if (match) return match;
  }
  return undefined;
};
