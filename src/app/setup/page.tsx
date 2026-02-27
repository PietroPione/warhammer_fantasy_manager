'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Player, Wizard, GameSession } from '@/types/game';

const ARMIES = ['Impero', 'Alti Elfi', 'Nani', 'Orchi e Goblin', 'Chaos Warriors', 'Skaven', 'Undead'];
const SPHERES = ['Fuoco', 'Metallo', 'Vita', 'Luce', 'Bestie', 'Cieli', 'Ombra', 'Morte'];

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

    // In a real app we would save to DB/LocalStorage here
    localStorage.setItem('currentMatch', JSON.stringify(session));
    router.push('/game');
  };

  const addWizard = (playerSetter: React.Dispatch<React.SetStateAction<Partial<Player>>>) => {
    playerSetter(prev => ({
      ...prev,
      wizards: [
        ...(prev.wizards || []),
        { id: Math.random().toString(), name: `Mago ${(prev.wizards?.length || 0) + 1}`, level: 1, spheres: [], spells: [], hasDispelScroll: false, isDispelScrollUsed: false } as Wizard
      ]
    }));
  };

  const updateWizard = (playerSetter: React.Dispatch<React.SetStateAction<Partial<Player>>>, wizardId: string, updates: Partial<Wizard>) => {
    playerSetter(prev => ({
      ...prev,
      wizards: prev.wizards?.map(w => w.id === wizardId ? { ...w, ...updates } : w)
    }));
  };

  const toggleSpell = (playerSetter: React.Dispatch<React.SetStateAction<Partial<Player>>>, wizard: Wizard, spellName: string) => {
    const hasSpell = wizard.spells.some(s => s.name === spellName);
    let newSpells = [...wizard.spells];
    if (hasSpell) {
      newSpells = newSpells.filter(s => s.name !== spellName);
    } else if (wizard.spells.length < wizard.level) {
      newSpells.push({ id: Math.random().toString(), name: spellName, type: Math.random() > 0.5 ? 'untilNextTurn' : 'remainsInPlay', castInTurn: 1 });
    }
    updateWizard(playerSetter, wizard.id, { spells: newSpells });
  };

  const DUMMY_SPELLS = ['Dardo Incantato', 'Palla di Fuoco', 'Maledizione', 'Benedizione', 'Pugni di Gork', 'Fulmine', 'Resurrezione'];

  return (
    <main className="min-h-screen p-8 max-w-4xl mx-auto">
      <h1 className="text-4xl font-black mb-8 uppercase tracking-tighter border-b-4 border-black pb-4">
        Configura Partita
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-12">
        {/* Player 1 Setup */}
        <section className="bw-card">
          <h2 className="text-xl font-bold mb-6 uppercase tracking-widest border-b-2 border-black pb-2">Giocatore 1</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Nome</label>
              <input
                type="text"
                className="bw-input"
                value={player1.name}
                onChange={e => setPlayer1({...player1, name: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Esercito</label>
              <select
                className="bw-input"
                value={player1.army}
                onChange={e => setPlayer1({...player1, army: e.target.value})}
              >
                {ARMIES.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Re-roll Iniziali</label>
              <input
                type="number"
                className="bw-input"
                value={player1.reRolls}
                onChange={e => setPlayer1({...player1, reRolls: parseInt(e.target.value) || 0})}
              />
            </div>

            <div className="pt-4 border-t border-black">
              <div className="flex justify-between items-center mb-4">
                <span className="text-xs font-bold uppercase">Maghi</span>
                <button className="text-[10px] font-bold uppercase underline" onClick={() => addWizard(setPlayer1)}>
                  + Aggiungi
                </button>
              </div>
              <div className="space-y-4">
                {player1.wizards?.map((w) => (
                  <div key={w.id} className="p-3 border border-black bg-gray-50 space-y-3">
                    <div className="flex justify-between gap-2">
                      <input
                        type="text"
                        className="text-xs font-bold uppercase bg-transparent border-b border-black outline-none"
                        value={w.name}
                        onChange={e => updateWizard(setPlayer1, w.id, { name: e.target.value })}
                      />
                      <select
                        className="text-[10px] border border-black"
                        value={w.level}
                        onChange={e => updateWizard(setPlayer1, w.id, { level: parseInt(e.target.value) as any })}
                      >
                        {[1,2,3,4,5].map(l => <option key={l} value={l}>Lvl {l}</option>)}
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={w.hasDispelScroll}
                        onChange={e => updateWizard(setPlayer1, w.id, { hasDispelScroll: e.target.checked })}
                      />
                      <span className="text-[10px] uppercase font-bold">Pergamena Dispersione</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold block mb-1">Sfere</span>
                      <div className="flex flex-wrap gap-1">
                        {SPHERES.map(s => (
                          <button
                            key={s}
                            onClick={() => {
                              const spheres = w.spheres.includes(s)
                                ? w.spheres.filter(x => x !== s)
                                : [...w.spheres, s];
                              updateWizard(setPlayer1, w.id, { spheres });
                            }}
                            className={`text-[8px] px-1 border border-black uppercase ${w.spheres.includes(s) ? 'bg-black text-white' : 'bg-white'}`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold block mb-1">Scegli Magie (max {w.level})</span>
                      <div className="flex flex-wrap gap-1">
                        {DUMMY_SPELLS.map(s => (
                          <button
                            key={s}
                            onClick={() => toggleSpell(setPlayer1, w, s)}
                            className={`text-[8px] px-1 border border-black uppercase ${w.spells.some(sp => sp.name === s) ? 'bg-black text-white' : 'bg-white'}`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Player 2 Setup */}
        <section className="bw-card">
          <h2 className="text-xl font-bold mb-6 uppercase tracking-widest border-b-2 border-black pb-2">Giocatore 2</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Nome</label>
              <input
                type="text"
                className="bw-input"
                value={player2.name}
                onChange={e => setPlayer2({...player2, name: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Esercito</label>
              <select
                className="bw-input"
                value={player2.army}
                onChange={e => setPlayer2({...player2, army: e.target.value})}
              >
                {ARMIES.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Re-roll Iniziali</label>
              <input
                type="number"
                className="bw-input"
                value={player2.reRolls}
                onChange={e => setPlayer2({...player2, reRolls: parseInt(e.target.value) || 0})}
              />
            </div>

            <div className="pt-4 border-t border-black">
              <div className="flex justify-between items-center mb-4">
                <span className="text-xs font-bold uppercase">Maghi</span>
                <button className="text-[10px] font-bold uppercase underline" onClick={() => addWizard(setPlayer2)}>
                  + Aggiungi
                </button>
              </div>
              <div className="space-y-4">
                {player2.wizards?.map((w) => (
                  <div key={w.id} className="p-3 border border-black bg-gray-50 space-y-3">
                    <div className="flex justify-between gap-2">
                      <input
                        type="text"
                        className="text-xs font-bold uppercase bg-transparent border-b border-black outline-none"
                        value={w.name}
                        onChange={e => updateWizard(setPlayer2, w.id, { name: e.target.value })}
                      />
                      <select
                        className="text-[10px] border border-black"
                        value={w.level}
                        onChange={e => updateWizard(setPlayer2, w.id, { level: parseInt(e.target.value) as any })}
                      >
                        {[1,2,3,4,5].map(l => <option key={l} value={l}>Lvl {l}</option>)}
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={w.hasDispelScroll}
                        onChange={e => updateWizard(setPlayer2, w.id, { hasDispelScroll: e.target.checked })}
                      />
                      <span className="text-[10px] uppercase font-bold">Pergamena Dispersione</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold block mb-1">Sfere</span>
                      <div className="flex flex-wrap gap-1">
                        {SPHERES.map(s => (
                          <button
                            key={s}
                            onClick={() => {
                              const spheres = w.spheres.includes(s)
                                ? w.spheres.filter(x => x !== s)
                                : [...w.spheres, s];
                              updateWizard(setPlayer2, w.id, { spheres });
                            }}
                            className={`text-[8px] px-1 border border-black uppercase ${w.spheres.includes(s) ? 'bg-black text-white' : 'bg-white'}`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold block mb-1">Scegli Magie (max {w.level})</span>
                      <div className="flex flex-wrap gap-1">
                        {DUMMY_SPELLS.map(s => (
                          <button
                            key={s}
                            onClick={() => toggleSpell(setPlayer2, w, s)}
                            className={`text-[8px] px-1 border border-black uppercase ${w.spells.some(sp => sp.name === s) ? 'bg-black text-white' : 'bg-white'}`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="flex justify-center">
        <button onClick={handleStartGame} className="bw-button w-full md:w-auto">
          Inizia Battaglia
        </button>
      </div>
    </main>
  );
}
