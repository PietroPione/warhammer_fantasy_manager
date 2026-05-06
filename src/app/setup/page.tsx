'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { GameSession, Player, Spell, SpellType, Wizard } from '@/types/game';
import { getLoreById, getLoresBySphere, SPELL_SPHERE_OPTIONS, SpellCatalogEntry } from '@/data/spells';

const ARMIES = [...SPELL_SPHERE_OPTIONS.map((option) => option.label).filter((label) => label !== 'Core'), 'Empire']
  .sort((a, b) => a.localeCompare(b));

const getDefaultSpellType = (spell: SpellCatalogEntry): SpellType => {
  if (spell.rimane_in_gioco) return 'remainsInPlay';
  if (spell.fino_al_prossimo_turno) return 'untilNextTurn';
  return 'noDuration';
};

const toGameSpell = (spell: SpellCatalogEntry): Spell => ({
  id: Math.random().toString(),
  name: spell.nome,
  type: getDefaultSpellType(spell),
  castInTurn: 0,
  isRemainsInPlayActive: false,
  castingValue: spell.valore_lancio,
  description: spell.descrizione,
  category: spell.tipo,
});

const getAvailableSpellsForWizard = (wizard: Wizard): SpellCatalogEntry[] => {
  if (!wizard.loreId) return [];
  return getLoreById(wizard.loreId)?.spells || [];
};

const getInitialWizard = (index: number): Wizard => {
  const firstSphere = SPELL_SPHERE_OPTIONS[0];
  const firstLore = firstSphere ? getLoresBySphere(firstSphere.id)[0] : undefined;

  return {
    id: Math.random().toString(),
    name: `Mago ${index}`,
    level: 1,
    spheres: firstLore ? [firstLore.id] : [],
    sphereId: firstSphere?.id,
    loreId: firstLore?.id,
    isSapiente: false,
    spells: [],
    hasDispelScroll: false,
    isDispelScrollUsed: false,
  };
};

export default function SetupPage() {
  const router = useRouter();
  const [player1, setPlayer1] = useState<Partial<Player>>({ name: '', army: ARMIES[0], reRolls: 3, wizards: [] });
  const [player2, setPlayer2] = useState<Partial<Player>>({ name: '', army: ARMIES[0], reRolls: 3, wizards: [] });

  const handleStartGame = () => {
    const session: GameSession = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      turn: 1,
      players: [
        { ...player1, id: 'p1', maxReRolls: player1.reRolls || 0 } as Player,
        { ...player2, id: 'p2', maxReRolls: player2.reRolls || 0 } as Player,
      ]
    };

    localStorage.setItem('currentMatch', JSON.stringify(session));
    router.push('/game');
  };

  const addWizard = (playerSetter: React.Dispatch<React.SetStateAction<Partial<Player>>>) => {
    playerSetter(prev => ({
      ...prev,
      wizards: [
        ...(prev.wizards || []),
        getInitialWizard((prev.wizards?.length || 0) + 1),
      ]
    }));
  };

  const updateWizard = (playerSetter: React.Dispatch<React.SetStateAction<Partial<Player>>>, wizardId: string, updates: Partial<Wizard>) => {
    playerSetter(prev => ({
      ...prev,
      wizards: prev.wizards?.map(w => w.id === wizardId ? { ...w, ...updates } : w)
    }));
  };

  const removeWizard = (playerSetter: React.Dispatch<React.SetStateAction<Partial<Player>>>, wizardId: string) => {
    playerSetter(prev => ({
      ...prev,
      wizards: prev.wizards?.filter((w) => w.id !== wizardId) || []
    }));
  };

  const setWizardLevel = (playerSetter: React.Dispatch<React.SetStateAction<Partial<Player>>>, wizard: Wizard, level: Wizard['level']) => {
    const isSapiente = Boolean(wizard.isSapiente);
    const available = getAvailableSpellsForWizard(wizard);

    updateWizard(playerSetter, wizard.id, {
      level,
      spells: isSapiente ? available.map(toGameSpell) : wizard.spells.slice(0, level)
    });
  };

  const setWizardSphere = (playerSetter: React.Dispatch<React.SetStateAction<Partial<Player>>>, wizard: Wizard, sphereId: string) => {
    const lores = getLoresBySphere(sphereId);
    const loreId = lores[0]?.id;
    const available = loreId ? (getLoreById(loreId)?.spells || []) : [];

    updateWizard(playerSetter, wizard.id, {
      sphereId,
      loreId,
      spheres: loreId ? [loreId] : [],
      spells: wizard.isSapiente ? available.map(toGameSpell) : wizard.spells.filter(s => available.some(sp => sp.nome === s.name)).slice(0, wizard.level)
    });
  };

  const setWizardLore = (playerSetter: React.Dispatch<React.SetStateAction<Partial<Player>>>, wizard: Wizard, loreId: string) => {
    const available = getLoreById(loreId)?.spells || [];

    updateWizard(playerSetter, wizard.id, {
      loreId,
      spheres: [loreId],
      spells: wizard.isSapiente ? available.map(toGameSpell) : wizard.spells.filter(s => available.some(sp => sp.nome === s.name)).slice(0, wizard.level)
    });
  };

  const setWizardSapiente = (playerSetter: React.Dispatch<React.SetStateAction<Partial<Player>>>, wizard: Wizard, enabled: boolean) => {
    const available = getAvailableSpellsForWizard(wizard);

    updateWizard(playerSetter, wizard.id, {
      isSapiente: enabled,
      spells: enabled ? available.map(toGameSpell) : wizard.spells.slice(0, wizard.level)
    });
  };

  const toggleSpell = (playerSetter: React.Dispatch<React.SetStateAction<Partial<Player>>>, wizard: Wizard, spell: SpellCatalogEntry) => {
    if (wizard.isSapiente) return;

    const hasSpell = wizard.spells.some(s => s.name === spell.nome);
    const maxSpells = wizard.isSapiente ? Infinity : wizard.level;
    let newSpells = [...wizard.spells];

    if (hasSpell) {
      newSpells = newSpells.filter(s => s.name !== spell.nome);
    } else if (wizard.spells.length < maxSpells) {
      newSpells.push(toGameSpell(spell));
    }

    updateWizard(playerSetter, wizard.id, { spells: newSpells });
  };

  const renderSpellSelection = (playerSetter: React.Dispatch<React.SetStateAction<Partial<Player>>>, wizard: Wizard) => {
    const availableSpells = getAvailableSpellsForWizard(wizard);
    const maxLabel = wizard.isSapiente ? 'illimitate (Sapiente)' : `max ${wizard.level}`;

    return (
      <div>
        <span className="text-[10px] uppercase font-bold block mb-1">Scegli Magie ({maxLabel})</span>
        {availableSpells.length === 0 && (
          <p className="text-[10px] uppercase opacity-60">Seleziona prima una sfera/sapere per vedere le magie disponibili.</p>
        )}
        <div className="space-y-1 max-h-52 overflow-auto pr-1">
          {availableSpells.map(spell => {
            const selected = wizard.spells.find(sp => sp.name === spell.nome);
            return (
              <div key={spell.nome} className="border border-black bg-white p-1">
                <div className="flex items-start justify-between gap-2">
                  <button
                    onClick={() => toggleSpell(playerSetter, wizard, spell)}
                    disabled={Boolean(wizard.isSapiente)}
                    className={`text-[9px] px-1 py-0.5 border border-black uppercase text-left ${selected ? 'bg-black text-white' : 'bg-white'} ${wizard.isSapiente ? 'opacity-70 cursor-not-allowed' : ''}`}
                  >
                    {spell.nome}
                  </button>
                  {selected && <span className="text-[8px] uppercase font-bold border border-black px-1">Selezionata</span>}
                </div>
                <div className="mt-1 text-[9px] leading-tight">
                  <span className="font-bold uppercase">Lancio {spell.valore_lancio}</span>
                  <span className="ml-2 uppercase opacity-60">{spell.tipo}</span>
                  <span className="ml-2 uppercase opacity-60">
                    {spell.rimane_in_gioco && 'Rimane in gioco'}
                    {spell.fino_al_prossimo_turno && 'Fino al prossimo turno'}
                    {!spell.rimane_in_gioco && !spell.fino_al_prossimo_turno && 'Nessuna durata'}
                  </span>
                </div>
                <p className="text-[9px] leading-tight opacity-80 mt-0.5">{spell.descrizione}</p>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderPlayerSetup = (
    label: string,
    player: Partial<Player>,
    playerSetter: React.Dispatch<React.SetStateAction<Partial<Player>>>
  ) => (
    <section className="bw-card">
      <h2 className="text-xl font-bold mb-6 uppercase tracking-widest border-b-2 border-black pb-2">{label}</h2>
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase mb-1">Nome</label>
          <input
            type="text"
            className="bw-input"
            value={player.name}
            onChange={e => playerSetter({ ...player, name: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase mb-1">Esercito</label>
          <select
            className="bw-input"
            value={player.army}
            onChange={e => playerSetter({ ...player, army: e.target.value })}
          >
            {ARMIES.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase mb-1">Re-roll Iniziali</label>
          <input
            type="number"
            className="bw-input"
            value={player.reRolls}
            onChange={e => playerSetter({ ...player, reRolls: parseInt(e.target.value, 10) || 0 })}
          />
        </div>

        <div className="pt-4 border-t border-black">
          <div className="flex justify-between items-center mb-4">
            <span className="text-xs font-bold uppercase">Maghi</span>
            <button className="text-[10px] font-bold uppercase underline" onClick={() => addWizard(playerSetter)}>
              + Aggiungi
            </button>
          </div>
          <div className="space-y-4">
            {player.wizards?.map((wizard) => {
              const lores = wizard.sphereId ? getLoresBySphere(wizard.sphereId) : [];
              const selectedLore = wizard.loreId || lores[0]?.id || '';

              return (
                <div key={wizard.id} className="p-3 border border-black bg-gray-50 space-y-3">
                  <div className="flex justify-between gap-2">
                    <input
                      type="text"
                      className="text-xs font-bold uppercase bg-transparent border-b border-black outline-none"
                      value={wizard.name}
                      onChange={e => updateWizard(playerSetter, wizard.id, { name: e.target.value })}
                    />
                    <select
                      className="text-[10px] border border-black"
                      value={wizard.level}
                      onChange={e => setWizardLevel(playerSetter, wizard, parseInt(e.target.value, 10) as Wizard['level'])}
                    >
                      {[1, 2, 3, 4, 5].map(level => <option key={level} value={level}>Lvl {level}</option>)}
                    </select>
                  </div>
                  <div className="flex justify-end">
                    <button
                      onClick={() => removeWizard(playerSetter, wizard.id)}
                      className="text-[10px] font-bold uppercase border border-black px-2 py-1 bg-white hover:bg-black hover:text-white transition-colors"
                    >
                      Rimuovi
                    </button>
                  </div>
                  <div className="flex items-center gap-4 flex-wrap">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={wizard.hasDispelScroll}
                        onChange={e => updateWizard(playerSetter, wizard.id, { hasDispelScroll: e.target.checked })}
                      />
                      <span className="text-[10px] uppercase font-bold">Pergamena Dispersione</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(wizard.isSapiente)}
                        onChange={e => setWizardSapiente(playerSetter, wizard, e.target.checked)}
                      />
                      <span className="text-[10px] uppercase font-bold">Sapiente</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold mb-1">LdE</label>
                    <select
                      className="bw-input text-[10px]"
                      value={wizard.sphereId || ''}
                      onChange={e => setWizardSphere(playerSetter, wizard, e.target.value)}
                    >
                      {SPELL_SPHERE_OPTIONS.map(option => (
                        <option key={option.id} value={option.id}>{option.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold mb-1">Sapere</label>
                    <select
                      className="bw-input text-[10px]"
                      value={selectedLore}
                      onChange={e => setWizardLore(playerSetter, wizard, e.target.value)}
                    >
                      {lores.map(lore => (
                        <option key={lore.id} value={lore.id}>{lore.label}</option>
                      ))}
                    </select>
                  </div>

                  {renderSpellSelection(playerSetter, wizard)}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );

  return (
    <main className="min-h-screen p-8 max-w-4xl mx-auto">
      <h1 className="text-4xl font-black mb-8 uppercase tracking-tighter border-b-4 border-black pb-4">
        Configura Partita
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-12">
        {renderPlayerSetup('Giocatore 1', player1, setPlayer1)}
        {renderPlayerSetup('Giocatore 2', player2, setPlayer2)}
      </div>

      <div className="flex justify-center">
        <button onClick={handleStartGame} className="bw-button w-full md:w-auto">
          Inizia Battaglia
        </button>
      </div>
    </main>
  );
}
