'use client';

import { useState, useEffect } from 'react';
import { GameSession, Player, Spell } from '@/types/game';

export default function GameDashboard() {
  const [session, setSession] = useState<GameSession | null>(null);
  const [expandedPlayer, setExpandedPlayer] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('currentMatch');
    if (saved) {
      setSession(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    if (session) {
      localStorage.setItem('currentMatch', JSON.stringify(session));

      // Also save to a list of matches for the "Continue" feature
      const allMatches = JSON.parse(localStorage.getItem('allMatches') || '[]');
      const matchIndex = allMatches.findIndex((m: any) => m.id === session.id);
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
      const nextTurn = prev.turn + 1;

      const updatedPlayers = prev.players.map(player => ({
        ...player,
        wizards: player.wizards.map(wizard => ({
          ...wizard,
          spells: wizard.spells.filter(spell => {
            if (spell.type === 'untilNextTurn') {
              // Expire spells cast in previous turn
              return spell.castInTurn !== prev.turn;
            }
            return true;
          })
        }))
      }));

      return { ...prev, turn: nextTurn, players: updatedPlayers };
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

  const toggleDispelScroll = (playerId: string, wizardId: string) => {
    setSession(prev => {
      if (!prev) return null;
      return {
        ...prev,
        players: prev.players.map(p => {
          if (p.id === playerId) {
            return {
              ...p,
              wizards: p.wizards.map(w => {
                if (w.id === wizardId) {
                  return { ...w, isDispelScrollUsed: !w.isDispelScrollUsed };
                }
                return w;
              })
            };
          }
          return p;
        })
      };
    });
  };

  const dispelSpell = (playerId: string, wizardId: string, spellId: string) => {
    if (window.confirm('Conferma dispersione magia?')) {
      setSession(prev => {
        if (!prev) return null;
        return {
          ...prev,
          players: prev.players.map(p => {
            if (p.id === playerId) {
              return {
                ...p,
                wizards: p.wizards.map(w => {
                  if (w.id === wizardId) {
                    return { ...w, spells: w.spells.filter(s => s.id !== spellId) };
                  }
                  return w;
                })
              };
            }
            return p;
          })
        };
      });
    }
  };

  const castSpell = (playerId: string, wizardId: string, spellId: string) => {
    setSession(prev => {
      if (!prev) return null;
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
                    spells: w.spells.map(s => s.id === spellId ? { ...s, castInTurn: prev.turn } : s)
                  };
                }
                return w;
              })
            };
          }
          return p;
        })
      };
    });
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
                {player.wizards.length === 0 && <p className="text-sm uppercase opacity-50 italic">Nessun mago in gioco</p>}
                {player.wizards.map(wizard => (
                  <div key={wizard.id} className="border-l-4 border-black pl-4">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="font-bold uppercase tracking-widest">{wizard.name} (Lvl {wizard.level})</h3>
                      <button
                        onClick={() => toggleDispelScroll(player.id, wizard.id)}
                        className={`text-[10px] font-bold uppercase px-2 py-1 border border-black ${wizard.isDispelScrollUsed ? 'bg-gray-300 opacity-50' : 'bg-white'}`}
                      >
                        Pergamena Dispersione {wizard.isDispelScrollUsed ? 'Usata' : ''}
                      </button>
                    </div>

                    <div className="space-y-2">
                      {wizard.spells.map(spell => {
                        const isExpiredSoon = spell.type === 'untilNextTurn' && spell.castInTurn === session.turn;
                        return (
                          <div key={spell.id} className="flex justify-between items-center p-2 border border-black bg-white text-sm">
                            <div>
                              <span className="font-bold uppercase">{spell.name}</span>
                              <span className="ml-2 text-[10px] opacity-60 uppercase">
                                {spell.type === 'remainsInPlay' ? '(Rimane in gioco)' : '(Fino al prossimo turno)'}
                              </span>
                              {isExpiredSoon && (
                                <span className="ml-2 text-[10px] font-black text-red-600 uppercase">Finisce questo turno</span>
                              )}
                            </div>
                            <div className="flex gap-4">
                              {spell.type === 'remainsInPlay' && (
                                <button onClick={() => dispelSpell(player.id, wizard.id, spell.id)} className="text-[10px] font-bold underline uppercase">Disperdi</button>
                              )}
                              <button onClick={() => castSpell(player.id, wizard.id, spell.id)} className="text-[10px] font-bold uppercase border border-black px-1 hover:bg-black hover:text-white transition-colors">Lancia</button>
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
    </main>
  );
}
