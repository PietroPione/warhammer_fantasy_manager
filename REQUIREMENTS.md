# Warhammer Game Tracker Requirements

## Overview
A web application to track Warhammer game state in real-time between players.

## Tech Stack
- Frontend: React + Next.js
- Language: TypeScript
- Styling: Tailwind CSS (Minimalist Black & White aesthetic inspired by https://pietrofranchitti.it/)
- Backend/Database: Initially local/mock, but designed for future integration with a BaaS like Supabase/Firebase.

## Features
- **Landing Screen**: "Nuova Partita" and "Continua Partita" buttons. Search/Continue should use a calendar to find past sessions by date.
- **Match Setup**:
    - Player names.
    - Army selection (dummy data).
    - Wizard configuration:
        - Level (1-5).
        - Spell selection (Max spells = Level).
        - Dispel Scroll toggle.
- **Game Dashboard**:
    - Player names (expandable to show wizards/spells).
    - Re-roll counter: Initial set value, can be decreased (and increased up to max if corrected).
    - Wizard details: Level, Spells, Dispel Scroll status.
    - Dispel Scroll: visual feedback (greyed out when used).
    - Turn tracker: "Turno in corso" and "Inizia nuovo turno" button.
- **Spell Logic**:
    - Each spell has flags: "Fino al prossimo turno" (Until next turn) or "Rimane in gioco" (Remains in play).
    - "Until next turn" spells expire automatically when the turn counter increments.
    - "Remains in play" spells have a "Dispersa" (Dispelled) button with a confirmation popup.
    - Visual indicator for spells that will end this turn.
