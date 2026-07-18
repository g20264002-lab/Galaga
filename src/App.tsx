import React, { useState, useEffect } from 'react';
import RetroCabinet from './components/RetroCabinet';
import GameBoard from './components/GameBoard';
import { GameStats } from './types';

const INITIAL_STATS: GameStats = {
  score: 0,
  highScore: 12450,
  lives: 3,
  stage: 1,
  shotsFired: 0,
  hits: 0,
  isGameOver: false,
  isPaused: false,
  status: 'START_SCREEN',
  statusTimer: 0,
};

export default function App() {
  const [stats, setStats] = useState<GameStats>(INITIAL_STATS);
  const [crtFilter, setCrtFilter] = useState(true);

  // Mobile virtual joystick triggers
  const [mobileLeft, setMobileLeft] = useState(false);
  const [mobileRight, setMobileRight] = useState(false);
  const [mobileShoot, setMobileShoot] = useState(false);

  // Synchronize localStorage High Score upon mount
  useEffect(() => {
    const saved = localStorage.getItem('galaga_high_scores');
    if (saved) {
      try {
        const scores = JSON.parse(saved);
        if (scores.length > 0) {
          setStats((prev) => ({
            ...prev,
            highScore: scores[0].score,
          }));
        }
      } catch (e) {
        console.error('Failed to load high score for initial HUD state', e);
      }
    }
  }, []);

  const handleStartGame = () => {
    setStats({
      ...INITIAL_STATS,
      status: 'INTRO',
    });
  };

  const handleResetGame = () => {
    setStats(INITIAL_STATS);
  };

  return (
    <RetroCabinet
      stats={stats}
      setStats={setStats}
      onStartGame={handleStartGame}
      onResetGame={handleResetGame}
      crtFilter={crtFilter}
      setCrtFilter={setCrtFilter}
      setMobileLeft={setMobileLeft}
      setMobileRight={setMobileRight}
      setMobileShoot={setMobileShoot}
    >
      <GameBoard
        stats={stats}
        setStats={setStats}
        isMuted={false}
        crtFilter={crtFilter}
        mobileControlLeft={mobileLeft}
        mobileControlRight={mobileRight}
        mobileControlShoot={mobileShoot}
      />
    </RetroCabinet>
  );
}
