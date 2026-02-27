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

  const continueMatch = (match: GameSession) => {
    localStorage.setItem('currentMatch', JSON.stringify(match));
    router.push('/game');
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
            <h3 className="text-xs font-bold uppercase mb-4 border-b border-black pb-2">Partite Passate</h3>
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
                <button
                  key={m.id}
                  onClick={() => continueMatch(m)}
                  className="w-full text-left p-2 border border-black hover:bg-black hover:text-white transition-colors text-xs"
                >
                  <div className="font-bold uppercase">{new Date(m.date).toLocaleDateString()}</div>
                  <div className="opacity-70">{m.players[0]?.name} vs {m.players[1]?.name}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 pt-8 border-t border-black w-full opacity-30 text-xs uppercase tracking-widest">
          Inspirato da pietrofranchitti.it
        </div>
      </div>
    </main>
  );
}
