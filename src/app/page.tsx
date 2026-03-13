'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { GameSession } from '@/types/game';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [matches, setMatches] = useState<GameSession[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [searchDate, setSearchDate] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('allMatches');
    if (saved) {
      setMatches(JSON.parse(saved));
    }
  }, []);

  const persistMatches = (nextMatches: GameSession[]) => {
    setMatches(nextMatches);
    if (nextMatches.length === 0) {
      localStorage.removeItem('allMatches');
    } else {
      localStorage.setItem('allMatches', JSON.stringify(nextMatches));
    }
  };

  const continueMatch = (match: GameSession) => {
    localStorage.setItem('currentMatch', JSON.stringify(match));
    router.push('/game');
  };

  const deleteMatch = (matchId: string) => {
    if (!window.confirm('Cancellare questa partita?')) return;

    const nextMatches = matches.filter((m) => m.id !== matchId);
    persistMatches(nextMatches);

    const currentMatch = localStorage.getItem('currentMatch');
    if (currentMatch) {
      const parsed = JSON.parse(currentMatch) as GameSession;
      if (parsed.id === matchId) {
        localStorage.removeItem('currentMatch');
      }
    }
  };

  const deleteAllMatches = () => {
    if (!window.confirm('Cancellare tutte le partite salvate?')) return;
    persistMatches([]);
    localStorage.removeItem('currentMatch');
  };

  const filteredMatches = matches.filter(m =>
    !searchDate || new Date(m.date).toISOString().split('T')[0] === searchDate
  );

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8 text-center">
      <h1 className="text-6xl font-black mb-4 uppercase tracking-tighter">
        Warhammer<br />Game Tracker
      </h1>
      <p className="mb-12 text-lg uppercase tracking-widest opacity-70">
        Monitora le tue battaglie in tempo reale
      </p>

      <div className="flex flex-col gap-6 w-full max-w-md">
        <Link href="/setup" className="bw-button text-center">
          Nuova Partita
        </Link>

        <button
          onClick={() => setShowHistory(!showHistory)}
          className="bw-button"
        >
          {showHistory ? 'Nascondi Storia' : 'Continua Partita'}
        </button>

        {showHistory && (
          <div className="bw-card mt-4 text-left">
            <div className="flex items-center justify-between gap-2 mb-4 border-b border-black pb-2">
              <h3 className="text-xs font-bold uppercase">Partite Passate</h3>
              <button
                onClick={deleteAllMatches}
                disabled={matches.length === 0}
                className={`text-[10px] uppercase font-bold border border-black px-2 py-1 ${matches.length === 0 ? 'bg-gray-200 opacity-60 cursor-not-allowed' : 'bg-white hover:bg-black hover:text-white transition-colors'}`}
              >
                Cancella Tutte
              </button>
            </div>
            <div className="mb-4">
              <label className="block text-[10px] uppercase font-bold mb-1">Cerca per data</label>
              <input
                type="date"
                className="bw-input py-1 text-sm"
                value={searchDate}
                onChange={e => setSearchDate(e.target.value)}
              />
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {filteredMatches.length === 0 && <p className="text-[10px] italic">Nessuna partita trovata</p>}
              {filteredMatches.map(m => (
                <div key={m.id} className="border border-black p-2 bg-white">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => continueMatch(m)}
                      className="text-left text-xs flex-1 hover:bg-black hover:text-white transition-colors p-1"
                    >
                      <div className="font-bold uppercase">{new Date(m.date).toLocaleDateString()}</div>
                      <div className="opacity-70">{m.players[0]?.name} vs {m.players[1]?.name}</div>
                    </button>
                    <button
                      onClick={() => deleteMatch(m.id)}
                      className="text-[10px] uppercase font-bold border border-black px-2 py-1 bg-white hover:bg-black hover:text-white transition-colors"
                    >
                      Cancella
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}


      </div>
    </main>
  );
}
