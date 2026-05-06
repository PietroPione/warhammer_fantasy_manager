'use client';

import { useState, useEffect } from 'react';
import { GameSession } from '@/types/game';

export default function GameDashboard() {
  const [session, setSession] = useState<GameSession | null>(null);
  const [expandedPlayer, setExpandedPlayer] = useState<string | null>(null);
  const [magicPhasePanel, setMagicPhasePanel] = useState<{ playerId: string; powerDice: string; dispelDice: string } | null>(null);
  const [castPanel, setCastPanel] = useState<{
    playerId: string;
    wizardId: string;
    spellId: string;
    target: string;
    powerDiceUsed: string;
    dispelDiceUsed: string;
    isDispelled: boolean;
    useDispelScroll: boolean;
  } | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('currentMatch');
    if (saved) {
      const parsed = JSON.parse(saved) as GameSession;
      const normalized: GameSession = {
        ...parsed,
        players: parsed.players.map(player => ({
          ...player,
          lastMagicPhaseTurn: player.lastMagicPhaseTurn ?? 0,
          completedMagicPhaseTurn: player.completedMagicPhaseTurn ?? 0,
          wizards: player.wizards.map(wizard => ({
            ...wizard,
            spells: wizard.spells.map(spell => ({
              ...spell,
              castInTurn: spell.castInTurn === 1 && spell.isRemainsInPlayActive === undefined ? 0 : (spell.castInTurn ?? 0),
              isRemainsInPlayActive: Boolean(spell.isRemainsInPlayActive),
              isUntilNextTurnActive: Boolean(spell.isUntilNextTurnActive ?? (spell.type === 'untilNextTurn' && (spell.castInTurn ?? 0) > 0)),
              target: spell.target ?? ''
            }))
          }))
        }))
      };
      setSession(normalized);
    }
  }, []);

  useEffect(() => {
    if (session) {
      localStorage.setItem('currentMatch', JSON.stringify(session));

      // Also save to a list of matches for the "Continue" feature
      const allMatches = JSON.parse(localStorage.getItem('allMatches') || '[]') as GameSession[];
      const matchIndex = allMatches.findIndex((m) => m.id === session.id);
      if (matchIndex >= 0) {
        allMatches[matchIndex] = session;
      } else {
        allMatches.push(session);
      }
      localStorage.setItem('allMatches', JSON.stringify(allMatches));
    }
  }, [session]);

  if (!session) return <div className="p-8">Caricamento...</div>;

  const handleNewTurn = () => {
    setSession(prev => {
      if (!prev) return null;
      return { ...prev, turn: prev.turn + 1 };
    });
  };

  const openMagicPhasePanel = (playerId: string) => {
    const otherPlayerHasOpenPhase = session.players.some(
      (p) =>
        p.id !== playerId &&
        p.lastMagicPhaseTurn === session.turn &&
        p.completedMagicPhaseTurn !== session.turn
    );
    const playerAlreadyStarted = session.players.some(
      (p) => p.id === playerId && p.lastMagicPhaseTurn === session.turn
    );
    if (otherPlayerHasOpenPhase || playerAlreadyStarted) return;

    setMagicPhasePanel({ playerId, powerDice: '0', dispelDice: '0' });
  };

  const startMagicPhase = () => {
    if (!session || !magicPhasePanel) return;

    const powerDice = Math.max(0, parseInt(magicPhasePanel.powerDice, 10) || 0);
    const dispelDice = Math.max(0, parseInt(magicPhasePanel.dispelDice, 10) || 0);

    setSession(prev => {
      if (!prev) return null;

      return {
        ...prev,
        players: prev.players.map(p => {
          if (p.id !== magicPhasePanel.playerId || p.lastMagicPhaseTurn === prev.turn) return p;

          return {
            ...p,
            lastMagicPhaseTurn: prev.turn,
            completedMagicPhaseTurn: p.completedMagicPhaseTurn === prev.turn ? prev.turn : 0,
            currentMagicPhase: { turn: prev.turn, powerDice, dispelDice },
            wizards: p.wizards.map(w => ({
              ...w,
              spells: w.spells.map(s => {
                // "Until next turn" ends at the start of the same player's next magic phase.
                if (s.type !== 'untilNextTurn') return s;
                if ((s.castInTurn ?? 0) <= 0) return s;
                if ((s.castInTurn ?? 0) >= prev.turn) return s;
                return { ...s, castInTurn: 0, isUntilNextTurnActive: false, target: '' };
              })
            }))
          };
        })
      };
    });

    setMagicPhasePanel(null);
  };

  const endMagicPhase = (playerId: string) => {
    setSession(prev => {
      if (!prev) return null;
      return {
        ...prev,
        players: prev.players.map(p => {
          if (p.id !== playerId) return p;
          if (p.lastMagicPhaseTurn !== prev.turn) return p;
          return { ...p, completedMagicPhaseTurn: prev.turn };
        })
      };
    });
  };

  const updateReRolls = (playerId: string, delta: number) => {
    setSession(prev => {
      if (!prev) return null;
      return {
        ...prev,
        players: prev.players.map(p => {
          if (p.id === playerId) {
            const newVal = Math.max(0, Math.min(p.maxReRolls, p.reRolls + delta));
            return { ...p, reRolls: newVal };
          }
          return p;
        })
      };
    });
  };

  const dispelSpell = (playerId: string, wizardId: string, spellId: string) => {
    if (window.confirm('Conferma dispersione magia?')) {
      const dispelDiceRaw = window.prompt('Dadi dispersione usati?', '0');
      if (dispelDiceRaw === null) return;
      const dispelDiceUsed = Math.max(0, parseInt(dispelDiceRaw, 10) || 0);

      setSession(prev => {
        if (!prev) return null;
        const activePhasePlayerId =
          prev.players.find(
            (p) => p.lastMagicPhaseTurn === prev.turn && p.completedMagicPhaseTurn !== prev.turn
          )?.id || null;

        return {
          ...prev,
          players: prev.players.map(p => {
            if (p.id === playerId) {
              return {
                ...p,
                wizards: p.wizards.map(w => {
                  if (w.id === wizardId) {
                    return {
                      ...w,
                      spells: w.spells.map(s => s.id === spellId ? { ...s, isRemainsInPlayActive: false, target: '' } : s)
                    };
                  }
                  return w;
                })
              };
            }

            if (p.id === activePhasePlayerId && p.currentMagicPhase?.turn === prev.turn) {
              return {
                ...p,
                currentMagicPhase: {
                  turn: p.currentMagicPhase.turn,
                  powerDice: p.currentMagicPhase.powerDice,
                  dispelDice: Math.max(0, p.currentMagicPhase.dispelDice - dispelDiceUsed),
                }
              };
            }

            return p;
          })
        };
      });
    }
  };

  const hasArmyDispelScroll = (playerId: string) => {
    const player = session?.players.find(p => p.id === playerId);
    if (!player) return false;
    return player.wizards.some(w => w.hasDispelScroll);
  };

  const isArmyDispelScrollUsed = (playerId: string) => {
    const player = session?.players.find(p => p.id === playerId);
    if (!player) return false;
    return player.wizards.some(w => w.isDispelScrollUsed);
  };

  const openCastPanel = (
    playerId: string,
    wizardId: string,
    spell: { id: string }
  ) => {
    setCastPanel({
      playerId,
      wizardId,
      spellId: spell.id,
      target: '',
      powerDiceUsed: '0',
      dispelDiceUsed: '0',
      isDispelled: false,
      useDispelScroll: false
    });
  };

  const confirmCastSpell = () => {
    if (!castPanel) return;

    const powerDiceUsed = Math.max(0, parseInt(castPanel.powerDiceUsed, 10) || 0);
    const dispelDiceUsed = Math.max(0, parseInt(castPanel.dispelDiceUsed, 10) || 0);

    setSession(prev => {
      if (!prev) return null;

      const casterIndex = prev.players.findIndex(p => p.id === castPanel.playerId);
      if (casterIndex === -1) return prev;
      const activePhasePlayerId =
        prev.players.find(
          (p) => p.lastMagicPhaseTurn === prev.turn && p.completedMagicPhaseTurn !== prev.turn
        )?.id || prev.players[casterIndex]?.id;
      const defenderIndex = prev.players.findIndex(p => p.id !== castPanel.playerId);
      const defender = defenderIndex >= 0 ? prev.players[defenderIndex] : null;

      const canUseDispelScroll = Boolean(
        castPanel.useDispelScroll &&
        defender &&
        defender.wizards.some(w => w.hasDispelScroll) &&
        !defender.wizards.some(w => w.isDispelScrollUsed)
      );
      const isDispelled = castPanel.isDispelled || canUseDispelScroll;

      return {
        ...prev,
        players: prev.players.map((p, playerIndex) => {
          if (playerIndex === casterIndex) {
            const shouldReducePools = p.id === activePhasePlayerId && p.currentMagicPhase?.turn === prev.turn;
            const nextPhase = shouldReducePools && p.currentMagicPhase
              ? {
                  turn: p.currentMagicPhase.turn,
                  powerDice: Math.max(0, p.currentMagicPhase.powerDice - powerDiceUsed),
                  dispelDice: Math.max(0, p.currentMagicPhase.dispelDice - dispelDiceUsed),
                }
              : p.currentMagicPhase;

            return {
              ...p,
              currentMagicPhase: nextPhase,
              wizards: p.wizards.map(w => {
                if (w.id === castPanel.wizardId) {
                  return {
                    ...w,
                    spells: w.spells.map(s => {
                      if (s.id !== castPanel.spellId) return s;
                      const alreadyCastThisTurn = (s.castInTurn ?? 0) === prev.turn;
                      const remainsActive = s.type === 'remainsInPlay' && s.isRemainsInPlayActive;
                      if (alreadyCastThisTurn || remainsActive) return s;
                      return {
                        ...s,
                        castInTurn: prev.turn,
                        isRemainsInPlayActive: s.type === 'remainsInPlay' ? !isDispelled : false,
                        isUntilNextTurnActive: s.type === 'untilNextTurn' ? !isDispelled : s.isUntilNextTurnActive,
                        target: castPanel.target.trim()
                      };
                    })
                  };
                }
                return w;
              })
            };
          }

          if (playerIndex === defenderIndex) {
            if (!canUseDispelScroll) {
              return p;
            }

            let consumed = false;
            return {
              ...p,
              wizards: p.wizards.map(w => {
                if (!consumed && w.hasDispelScroll && !w.isDispelScrollUsed) {
                  consumed = true;
                  return { ...w, isDispelScrollUsed: true };
                }
                return w;
              })
            };
          }

          return p;
        })
      };
    });

    setCastPanel(null);
  };

  return (
    <main className="min-h-screen p-8 max-w-4xl mx-auto">
      <div className="flex justify-between items-end border-b-4 border-black pb-4 mb-8">
        <div>
          <h1 className="text-4xl font-black uppercase tracking-tighter">Battaglia</h1>
          <p className="text-xs uppercase tracking-widest opacity-60">{new Date(session.date).toLocaleDateString()}</p>
        </div>
        <div className="text-right">
          <div className="text-sm font-bold uppercase tracking-widest">Turno in corso</div>
          <div className="text-5xl font-black">{session.turn}</div>
        </div>
      </div>

      <div className="space-y-6 mb-12">
        {session.players.map(player => (
          <div key={player.id} className="bw-card p-0 overflow-hidden">
            <button
              onClick={() => setExpandedPlayer(expandedPlayer === player.id ? null : player.id)}
              className="w-full p-6 flex justify-between items-center hover:bg-black hover:text-white transition-colors"
            >
              <div className="text-left">
                <h2 className="text-2xl font-black uppercase tracking-tight">
                  {player.name} <span className="text-sm font-normal opacity-70 ml-2">({player.army})</span>
                </h2>
                {player.wizards.some(w => w.isDispelScrollUsed) && (
                  <span className="text-xs uppercase font-bold tracking-widest">(pergamena usata)</span>
                )}
              </div>
              <div className="text-right">
                <div className="text-xs font-bold uppercase tracking-widest mb-1">Re-rolls</div>
                <div className="flex items-center gap-4">
                   <span onClick={(e) => { e.stopPropagation(); updateReRolls(player.id, -1); }} className="cursor-pointer text-xl font-black">-</span>
                   <span className="text-3xl font-black">{player.reRolls}</span>
                   <span onClick={(e) => { e.stopPropagation(); updateReRolls(player.id, 1); }} className="cursor-pointer text-xl font-black">+</span>
                </div>
              </div>
            </button>

            {expandedPlayer === player.id && (
              <div className="p-6 border-t-2 border-black bg-gray-50 space-y-6">
                <div className="p-2 border border-black bg-white">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[10px] uppercase font-bold">Fase Magica</div>
                      {player.currentMagicPhase?.turn === session.turn ? (
                        <>
                          <div className="text-[10px] uppercase opacity-70">
                            Dadi Potere: {player.currentMagicPhase.powerDice} | Dadi Dispersione: {player.currentMagicPhase.dispelDice}
                          </div>
                          <div className="text-[10px] uppercase opacity-70">
                            Stato: {player.completedMagicPhaseTurn === session.turn ? 'Conclusa' : 'In corso'}
                          </div>
                        </>
                      ) : (
                        <div className="text-[10px] uppercase opacity-50">Non avviata in questo turno</div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => openMagicPhasePanel(player.id)}
                        disabled={
                          player.lastMagicPhaseTurn === session.turn ||
                          session.players.some(
                            (p) =>
                              p.id !== player.id &&
                              p.lastMagicPhaseTurn === session.turn &&
                              p.completedMagicPhaseTurn !== session.turn
                          )
                        }
                        className={`text-[10px] font-bold uppercase border border-black px-2 py-1 ${
                          player.lastMagicPhaseTurn === session.turn ||
                          session.players.some(
                            (p) =>
                              p.id !== player.id &&
                              p.lastMagicPhaseTurn === session.turn &&
                              p.completedMagicPhaseTurn !== session.turn
                          )
                            ? 'bg-gray-300 opacity-60 cursor-not-allowed'
                            : 'bg-white hover:bg-black hover:text-white transition-colors'
                        }`}
                      >
                        Inizia Fase Magica
                      </button>
                      <button
                        onClick={() => endMagicPhase(player.id)}
                        disabled={player.lastMagicPhaseTurn !== session.turn || player.completedMagicPhaseTurn === session.turn}
                        className={`text-[10px] font-bold uppercase border border-black px-2 py-1 ${
                          player.lastMagicPhaseTurn !== session.turn || player.completedMagicPhaseTurn === session.turn
                            ? 'bg-gray-300 opacity-60 cursor-not-allowed'
                            : 'bg-white hover:bg-black hover:text-white transition-colors'
                        }`}
                      >
                        Concludi Fase
                      </button>
                    </div>
                  </div>
                </div>

                {player.wizards.length === 0 && <p className="text-sm uppercase opacity-50 italic">Nessun mago in gioco</p>}
                {player.wizards.map(wizard => (
                  <div key={wizard.id} className="border-l-4 border-black pl-4">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="font-bold uppercase tracking-widest">{wizard.name} (Lvl {wizard.level})</h3>
                      <span className="text-[10px] uppercase opacity-60">Pergamena esercito: {isArmyDispelScrollUsed(player.id) ? 'usata' : hasArmyDispelScroll(player.id) ? 'disponibile' : 'assente'}</span>
                    </div>

                    <div className="space-y-2">
                      {wizard.spells.map(spell => {
                        const isCastThisTurn = (spell.castInTurn ?? 0) === session.turn;
                        const isRemainsActive = spell.type === 'remainsInPlay' && spell.isRemainsInPlayActive;
                        const isMagicPhaseActive = player.lastMagicPhaseTurn === session.turn && player.completedMagicPhaseTurn !== session.turn;
                        const canCast = isMagicPhaseActive && !isCastThisTurn && !isRemainsActive;
                        return (
                          <div key={spell.id} className="flex justify-between items-center p-2 border border-black bg-white text-sm">
                            <div>
                              <span className="font-bold uppercase">{spell.name}</span>
                              {spell.castingValue && (
                                <span className="ml-2 text-[10px] font-bold uppercase">Lancio {spell.castingValue}</span>
                              )}
                              <span className="ml-2 text-[10px] opacity-60 uppercase">
                                {spell.type === 'remainsInPlay' && '(Rimane in gioco)'}
                                {spell.type === 'untilNextTurn' && '(Fino al prossimo turno)'}
                                {spell.type === 'noDuration' && '(Nessuna durata)'}
                              </span>
                              {spell.target?.trim() && (
                                <p className="text-[10px] opacity-70 mt-1 normal-case"><span className="uppercase font-bold">Bersaglio:</span> {spell.target}</p>
                              )}
                              {spell.description && (
                                <p className="text-[10px] opacity-70 mt-1 normal-case">{spell.description}</p>
                              )}
                            </div>
                            <div className="flex gap-4">
                              {spell.type === 'remainsInPlay' && isRemainsActive && (
                                <button onClick={() => dispelSpell(player.id, wizard.id, spell.id)} className="text-[10px] font-bold underline uppercase">Disperdi</button>
                              )}
                              {canCast && (
                                <button onClick={() => openCastPanel(player.id, wizard.id, spell)} className="text-[10px] font-bold uppercase border border-black px-1 hover:bg-black hover:text-white transition-colors">Lancia</button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex justify-center">
        <button onClick={handleNewTurn} className="bw-button w-full">
          Inizia Nuovo Turno
        </button>
      </div>

      <section className="bw-card mt-8">
        <h2 className="text-lg font-black uppercase border-b-2 border-black pb-2 mb-4">Magie In Gioco</h2>
        <div className="space-y-2">
          {session.players.flatMap((player) =>
            player.wizards.flatMap((wizard) =>
              wizard.spells
                .filter((spell) => {
                  if (spell.type === 'remainsInPlay') return Boolean(spell.isRemainsInPlayActive);
                  if (spell.type === 'untilNextTurn') return Boolean(spell.isUntilNextTurnActive) && (spell.castInTurn ?? 0) > 0;
                  return false;
                })
                .map((spell) => ({ player, wizard, spell }))
            )
          ).map(({ player, wizard, spell }) => (
            <div key={`${player.id}-${wizard.id}-${spell.id}`} className="border border-black bg-white p-2 text-xs">
              <div className="font-bold uppercase">{spell.name}</div>
              <div className="opacity-70 uppercase">
                {player.name} | {wizard.name} | {spell.type === 'remainsInPlay' ? 'Rimane in gioco' : 'Fino al prossimo turno'}
              </div>
              {spell.target?.trim() && <div className="uppercase">Bersaglio: {spell.target}</div>}
            </div>
          ))}
          {session.players.flatMap((player) =>
            player.wizards.flatMap((wizard) =>
              wizard.spells.filter((spell) => {
                if (spell.type === 'remainsInPlay') return Boolean(spell.isRemainsInPlayActive);
                if (spell.type === 'untilNextTurn') return Boolean(spell.isUntilNextTurnActive) && (spell.castInTurn ?? 0) > 0;
                return false;
              })
            )
          ).length === 0 && (
            <p className="text-[10px] uppercase opacity-50 italic">Nessuna magia in gioco</p>
          )}
        </div>
      </section>

      {magicPhasePanel && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bw-card w-full max-w-sm space-y-4">
            <h2 className="text-lg font-black uppercase border-b-2 border-black pb-2">Inizia Fase Magica</h2>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Dadi Potere</label>
              <input
                type="number"
                min={0}
                className="bw-input"
                value={magicPhasePanel.powerDice}
                onChange={(e) => setMagicPhasePanel(prev => prev ? { ...prev, powerDice: e.target.value } : prev)}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Dadi Dispersione</label>
              <input
                type="number"
                min={0}
                className="bw-input"
                value={magicPhasePanel.dispelDice}
                onChange={(e) => setMagicPhasePanel(prev => prev ? { ...prev, dispelDice: e.target.value } : prev)}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setMagicPhasePanel(null)}
                className="text-[10px] font-bold uppercase border border-black px-2 py-1 bg-white"
              >
                Annulla
              </button>
              <button
                onClick={startMagicPhase}
                className="text-[10px] font-bold uppercase border border-black px-2 py-1 bg-black text-white"
              >
                Conferma
              </button>
            </div>
          </div>
        </div>
      )}

      {castPanel && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bw-card w-full max-w-sm space-y-4">
            <h2 className="text-lg font-black uppercase border-b-2 border-black pb-2">Lancio Magia</h2>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Dadi Potere Usati</label>
              <input
                type="number"
                min={0}
                className="bw-input"
                value={castPanel.powerDiceUsed}
                onChange={(e) => setCastPanel(prev => prev ? { ...prev, powerDiceUsed: e.target.value } : prev)}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Dadi Dispersione Usati</label>
              <input
                type="number"
                min={0}
                className="bw-input"
                value={castPanel.dispelDiceUsed}
                onChange={(e) => setCastPanel(prev => prev ? { ...prev, dispelDiceUsed: e.target.value } : prev)}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Bersaglio (opzionale)</label>
              <input
                type="text"
                className="bw-input"
                value={castPanel.target}
                onChange={(e) => setCastPanel(prev => prev ? { ...prev, target: e.target.value } : prev)}
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-bold uppercase">
              <input
                type="checkbox"
                checked={castPanel.isDispelled}
                onChange={(e) => setCastPanel(prev => prev ? { ...prev, isDispelled: e.target.checked } : prev)}
              />
              Dispersa?
            </label>
            <label className="flex items-center gap-2 text-xs font-bold uppercase">
              <input
                type="checkbox"
                checked={castPanel.useDispelScroll}
                disabled={
                  !session.players.find(p => p.id !== castPanel.playerId)?.wizards.some(w => w.hasDispelScroll) ||
                  !!session.players.find(p => p.id !== castPanel.playerId)?.wizards.some(w => w.isDispelScrollUsed)
                }
                onChange={(e) => setCastPanel(prev => prev ? { ...prev, useDispelScroll: e.target.checked, isDispelled: e.target.checked ? true : prev.isDispelled } : prev)}
              />
              Pergamena Usata
            </label>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setCastPanel(null)}
                className="text-[10px] font-bold uppercase border border-black px-2 py-1 bg-white"
              >
                Annulla
              </button>
              <button
                onClick={confirmCastSpell}
                className="text-[10px] font-bold uppercase border border-black px-2 py-1 bg-black text-white"
              >
                Conferma
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
