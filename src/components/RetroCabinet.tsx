import React, { useState, useEffect } from 'react';
import { GameStats, HighScoreEntry } from '../types';
import { toggleMute, getMuteState, playCoinSound } from '../audio';
import { 
  Gamepad2, 
  Volume2, 
  VolumeX, 
  Tv, 
  RotateCcw, 
  Play, 
  Trophy, 
  Coins, 
  ArrowLeft, 
  ArrowRight, 
  Flame 
} from 'lucide-react';

interface RetroCabinetProps {
  stats: GameStats;
  setStats: React.Dispatch<React.SetStateAction<GameStats>>;
  onResetGame: () => void;
  onStartGame: () => void;
  crtFilter: boolean;
  setCrtFilter: React.Dispatch<React.SetStateAction<boolean>>;
  children: React.ReactNode;
  
  // Mobile virtual controls triggers
  setMobileLeft: React.Dispatch<React.SetStateAction<boolean>>;
  setMobileRight: React.Dispatch<React.SetStateAction<boolean>>;
  setMobileShoot: React.Dispatch<React.SetStateAction<boolean>>;
}

export default function RetroCabinet({
  stats,
  setStats,
  onResetGame,
  onStartGame,
  crtFilter,
  setCrtFilter,
  children,
  setMobileLeft,
  setMobileRight,
  setMobileShoot,
}: RetroCabinetProps) {
  const [muted, setMuted] = useState(getMuteState());
  const [highScores, setHighScores] = useState<HighScoreEntry[]>([]);
  const [playerName, setPlayerName] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [coins, setCoins] = useState(0);

  // Load High Scores from LocalStorage
  useEffect(() => {
    const saved = localStorage.getItem('galaga_high_scores');
    if (saved) {
      try {
        setHighScores(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse high scores', e);
      }
    } else {
      // Default high scores
      const defaults: HighScoreEntry[] = [
        { name: 'KIM', score: 12450, stage: 5, date: '2026-07-15' },
        { name: 'LEE', score: 8600, stage: 3, date: '2026-07-16' },
        { name: 'PARK', score: 5400, stage: 2, date: '2026-07-17' },
        { name: 'CHOI', score: 3200, stage: 1, date: '2026-07-17' },
        { name: 'GUEST', score: 1500, stage: 1, date: '2026-07-17' },
      ];
      localStorage.setItem('galaga_high_scores', JSON.stringify(defaults));
      setHighScores(defaults);
    }
  }, []);

  const handleMuteToggle = () => {
    const isMuted = toggleMute();
    setMuted(isMuted);
  };

  const handleInsertCoin = () => {
    playCoinSound();
    setCoins((prev) => prev + 1);
  };

  const handleScoreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim()) return;

    const newEntry: HighScoreEntry = {
      name: playerName.toUpperCase().slice(0, 5),
      score: stats.score,
      stage: stats.stage,
      date: new Date().toISOString().split('T')[0],
    };

    const nextScores = [...highScores, newEntry]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    localStorage.setItem('galaga_high_scores', JSON.stringify(nextScores));
    setHighScores(nextScores);
    setSubmitted(true);
  };

  // Get current session high score
  const highestScore = highScores.length > 0 ? highScores[0].score : 12450;

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 flex flex-col items-center justify-between font-sans relative overflow-hidden select-none">
      
      {/* Sleek radial gradient background of the theme */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#1e1b4b_0%,_#020617_100%)] pointer-events-none z-0" />
      
      {/* Background Starfield details */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0 opacity-40">
        <div className="absolute top-10 left-20 w-1 h-1 bg-white rounded-full opacity-40"></div>
        <div className="absolute top-40 left-[400px] w-1 h-1 bg-white rounded-full opacity-60"></div>
        <div className="absolute top-80 left-[800px] w-0.5 h-0.5 bg-blue-300 rounded-full opacity-30"></div>
        <div className="absolute top-[500px] left-10 w-1 h-1 bg-white rounded-full opacity-50"></div>
        <div className="absolute top-[600px] left-[600px] w-1 h-1 bg-pink-300 rounded-full opacity-40"></div>
      </div>

      {/* Top Header Marquee HUD */}
      <header className="w-full max-w-5xl z-10 flex flex-col md:flex-row justify-between items-center px-8 py-5 bg-slate-900/50 border border-blue-500/30 backdrop-blur-md rounded-2xl mt-6 gap-6 shadow-[0_0_20px_rgba(59,130,246,0.15)]">
        <div className="flex gap-12 flex-wrap justify-center md:justify-start">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-[0.2em] text-blue-400 font-bold">High Score</span>
            <span className="text-3xl font-black tracking-tighter text-white">
              {stats.highScore.toLocaleString()}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-[0.2em] text-pink-400 font-bold">Current Score</span>
            <span className="text-3xl font-black tracking-tighter text-white">
              {stats.score.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center">
          <h1 className="text-2xl md:text-3xl font-black tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-pink-400 to-yellow-300 drop-shadow-[0_0_15px_rgba(59,130,246,0.5)] font-mono animate-pulse">
            GALAGA
          </h1>
          <span className="text-[9px] text-blue-400 tracking-[0.3em] uppercase font-mono mt-0.5">
            Neon Edition
          </span>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase tracking-[0.2em] text-slate-400 font-bold">Mission</span>
            <span className="text-xl font-bold italic text-white">SECTOR {stats.stage.toString().padStart(2, '0')}</span>
          </div>
          <div className="h-10 w-[2px] bg-slate-700"></div>
          
          {/* Elegant retro ship lives icons from the design */}
          <div className="flex gap-1.5 bg-slate-950/40 p-1.5 rounded-lg border border-slate-800">
            {[1, 2, 3, 4, 5].map((lifeNum) => (
              <div 
                key={lifeNum}
                className={`w-5 h-5 flex items-center justify-center transition-all ${
                  lifeNum <= stats.lives ? 'opacity-100 scale-100' : 'opacity-20 scale-90'
                }`}
              >
                <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[12px] border-b-blue-500 shadow-[0_0_5px_rgba(59,130,246,0.6)]"></div>
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* Main Cabinet Framework */}
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch z-10 my-6">
        
        {/* LEFT COLUMN: How to play & Controls */}
        <div className="lg:col-span-3 bg-slate-900/80 border border-slate-700 rounded-xl p-5 flex flex-col justify-between shadow-2xl backdrop-blur-md">
          <div>
            <h2 className="text-xs font-bold text-blue-400 uppercase tracking-widest mb-4 pb-2 border-b border-slate-700 flex items-center gap-2">
              <Gamepad2 size={16} /> CONTROLS / 조작법
            </h2>

            {/* Keyboard instructions with Sleek design keys */}
            <div className="space-y-4 text-xs font-mono">
              <div>
                <p className="text-slate-400 mb-2 font-bold tracking-wider">KEYBOARD / 키보드</p>
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="bg-slate-800 p-2 rounded border border-slate-600 shadow-md">
                    <span className="text-blue-400 font-bold text-sm">A / ◀</span>
                    <p className="text-[10px] text-slate-400 mt-1">MOVE LEFT</p>
                  </div>
                  <div className="bg-slate-800 p-2 rounded border border-slate-600 shadow-md">
                    <span className="text-blue-400 font-bold text-sm">D / ▶</span>
                    <p className="text-[10px] text-slate-400 mt-1">MOVE RIGHT</p>
                  </div>
                </div>
                <div className="bg-slate-800 p-2.5 rounded border border-slate-600 mt-2 text-center shadow-md">
                  <span className="text-blue-400 font-bold text-sm">SPACEBAR</span>
                  <p className="text-[10px] text-slate-400 mt-1">FIRE LASER / 공격</p>
                </div>
              </div>

              {/* Game Mechanics info */}
              <div className="pt-4 border-t border-slate-700">
                <p className="text-slate-400 mb-2 font-bold tracking-wider">SCORING / 점수표</p>
                <div className="space-y-1.5 text-slate-300">
                  <div className="flex justify-between items-center py-1 bg-slate-950/30 px-2 rounded">
                    <span>🐝 BEE (졸개)</span>
                    <span className="text-blue-300 font-bold">50 / 100</span>
                  </div>
                  <div className="flex justify-between items-center py-1 bg-slate-950/30 px-2 rounded">
                    <span>🦋 BUTTERFLY</span>
                    <span className="text-pink-400 font-bold">80 / 160</span>
                  </div>
                  <div className="flex justify-between items-center py-1 bg-slate-950/30 px-2 rounded">
                    <span>🟢 BOSS GALAGA</span>
                    <span className="text-green-400 font-bold">150 / 400</span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-500 mt-2.5 italic leading-relaxed">
                  * Diving enemies are worth DOUBLE points!
                  <br />* 급강하 공격 상태의 적 격추 시 점수 2배!
                </p>
              </div>
            </div>
          </div>

          {/* Quick Settings panel */}
          <div className="mt-6 pt-4 border-t border-slate-700 flex flex-wrap gap-2 items-center justify-between">
            <button
              onClick={handleMuteToggle}
              className={`p-2.5 rounded-lg border text-[10px] font-mono tracking-widest flex-1 flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                muted
                  ? 'bg-red-950/40 border-red-500/40 text-red-400'
                  : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700'
              }`}
              id="sound-toggle-btn"
            >
              {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
              {muted ? 'MUTED' : 'SOUND'}
            </button>
            <button
              onClick={() => setCrtFilter(!crtFilter)}
              className={`p-2.5 rounded-lg border text-[10px] font-mono tracking-widest flex-1 flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                crtFilter
                  ? 'bg-blue-950/40 border-blue-500/50 text-blue-300 shadow-[0_0_8px_rgba(59,130,246,0.3)]'
                  : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700'
              }`}
              id="crt-toggle-btn"
            >
              <Tv size={13} />
              CRT {crtFilter ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* MIDDLE COLUMN: Actual Game Iframe/Canvas */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center">
          
          {/* Main Game Screen housing wrapper */}
          <div className="w-full aspect-[3/4] max-w-md bg-slate-950 border-4 border-slate-800 rounded-3xl overflow-hidden relative shadow-[0_0_35px_rgba(59,130,246,0.25)] ring-1 ring-blue-500/30">
            {children}

            {/* START / COIN OVERLAY SCREEN */}
            {stats.status === 'START_SCREEN' && (
              <div className="absolute inset-0 bg-[#020617]/95 flex flex-col items-center justify-center p-6 text-center z-20">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#1e1b4b_0%,_#020617_100%)] opacity-40 pointer-events-none" />
                
                <h3 className="text-5xl font-black tracking-[0.25em] text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-pink-400 to-yellow-300 font-mono mb-4 animate-pulse drop-shadow-[0_0_20px_rgba(59,130,246,0.5)]">
                  GALAGA
                </h3>

                <p className="text-blue-400 text-xs font-mono tracking-[0.35em] uppercase mb-12">
                  ★ ENTER THE NEON SPACE SECTOR ★
                </p>

                {coins === 0 ? (
                  <div className="flex flex-col items-center gap-4">
                    <button
                      onClick={handleInsertCoin}
                      className="px-6 py-3.5 bg-gradient-to-r from-blue-500 to-pink-500 rounded-xl font-mono text-xs font-bold tracking-[0.15em] text-white shadow-lg shadow-blue-500/20 border border-blue-400 hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
                      id="coin-insert-btn"
                    >
                      <Coins size={14} /> INSERT COIN (코인 투입)
                    </button>
                    <p className="text-slate-500 text-[10px] font-mono mt-2 animate-pulse">
                      INSERT COIN TO INITIALIZE WEAPONS
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-4">
                    <button
                      onClick={onStartGame}
                      className="px-8 py-4 bg-gradient-to-r from-emerald-500 to-blue-500 rounded-xl font-mono text-sm font-bold tracking-[0.2em] text-white shadow-lg shadow-emerald-500/20 border border-emerald-400 hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
                      id="game-start-btn"
                    >
                      <Play size={16} /> START GAME / 전투 개시
                    </button>
                    <p className="text-emerald-400 text-xs font-mono uppercase tracking-widest">
                      CREDITS: {coins} / READY TO FLY!
                    </p>
                  </div>
                )}

                <div className="mt-16 text-[9px] text-slate-500 space-y-1.5 font-mono tracking-wider border-t border-slate-800 pt-6 w-3/4">
                  <p>Developer: DeepMind Builder Engine</p>
                  <p>Sleek Neon Edition Interface Active</p>
                </div>
              </div>
            )}

            {/* GAME OVER LEADERBOARD OVERLAY */}
            {stats.status === 'GAME_OVER' && (
              <div className="absolute inset-0 bg-[#020617]/95 flex flex-col items-center justify-center p-6 text-center z-20 overflow-y-auto">
                <h3 className="text-3xl font-black text-pink-500 font-mono tracking-[0.2em] animate-pulse mb-2">
                  MISSION FAILED
                </h3>
                <p className="text-xs text-slate-400 mb-6 font-mono">성단 영공 방어 임무가 중단되었습니다.</p>

                <div className="bg-slate-900 border border-slate-700 p-4 rounded-xl w-full max-w-xs mb-6 text-left">
                  <p className="text-yellow-400 font-mono font-bold text-xs mb-3 text-center tracking-widest">PERFORMANCE DATA</p>
                  <div className="flex justify-between text-xs font-mono text-slate-300 py-1.5 border-b border-slate-800">
                    <span>Score (최종 점수)</span>
                    <span className="text-white font-bold">{stats.score}</span>
                  </div>
                  <div className="flex justify-between text-xs font-mono text-slate-300 py-1.5 border-b border-slate-800">
                    <span>Sector (진입 성단)</span>
                    <span className="text-blue-400 font-bold">STG {stats.stage}</span>
                  </div>
                  <div className="flex justify-between text-xs font-mono text-slate-300 py-1.5">
                    <span>Accuracy (격추율)</span>
                    <span className="text-pink-400 font-bold">
                      {stats.shotsFired > 0 ? Math.round((stats.hits / stats.shotsFired) * 100) : 0}%
                    </span>
                  </div>
                </div>

                {!submitted ? (
                  <form onSubmit={handleScoreSubmit} className="w-full max-w-xs flex flex-col gap-2">
                    <p className="text-[10px] text-slate-400 font-mono text-left mb-1 tracking-wider">ENTER PILOT CODENAME (이니셜):</p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={5}
                        placeholder="PILOT"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value.toUpperCase())}
                        className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm font-mono text-center tracking-widest text-white focus:outline-none focus:border-blue-400 flex-1 uppercase"
                        id="player-name-input"
                      />
                      <button
                        type="submit"
                        className="bg-blue-500 text-white font-bold font-mono px-4 py-2 rounded-lg text-xs hover:bg-blue-400 active:scale-95 transition-all cursor-pointer"
                        id="submit-score-btn"
                      >
                        SUBMIT
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="text-emerald-400 font-mono text-xs mb-4">★ Pilot record added to the fleet server! ★</p>
                )}

                <button
                  onClick={onResetGame}
                  className="mt-6 px-6 py-3 bg-slate-800 border border-slate-600 hover:bg-slate-700 font-mono text-xs font-bold text-yellow-400 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
                  id="restart-game-btn"
                >
                  <RotateCcw size={14} /> REPLAY / 다시 비행
                </button>
              </div>
            )}
          </div>

          {/* VIRTUAL CONTROLLER FOR MOBILE/TOUCH DEVICES */}
          <div className="w-full max-w-md mt-4 bg-slate-900/90 border border-slate-700 p-4 rounded-2xl shadow-xl flex flex-col gap-3">
            <div className="flex justify-between items-center px-1">
              <span className="text-[10px] font-mono text-slate-400 tracking-widest flex items-center gap-1">
                <Gamepad2 size={12} className="text-blue-500" /> VIRTUAL CONSOLE / 가상 컨트롤러
              </span>
              <span className="text-[10px] font-mono text-blue-400 bg-blue-950/60 px-2 py-0.5 rounded border border-blue-800/40">
                ACTIVE
              </span>
            </div>

            {/* Control buttons matrix */}
            <div className="flex items-center justify-between gap-4 mt-1">
              
              {/* D-PAD Left & Right */}
              <div className="flex items-center gap-2 flex-1">
                <button
                  onTouchStart={() => setMobileLeft(true)}
                  onTouchEnd={() => setMobileLeft(false)}
                  onMouseDown={() => setMobileLeft(true)}
                  onMouseUp={() => setMobileLeft(false)}
                  onMouseLeave={() => setMobileLeft(false)}
                  className="flex-1 aspect-square max-h-14 bg-slate-800 active:bg-blue-500/40 border border-slate-600 active:border-blue-400 rounded-xl flex items-center justify-center text-slate-300 active:text-blue-200 transition-all shadow-inner select-none cursor-pointer"
                  style={{ touchAction: 'manipulation' }}
                  title="Move Left"
                  id="mobile-left-btn"
                >
                  <ArrowLeft size={22} />
                </button>
                <button
                  onTouchStart={() => setMobileRight(true)}
                  onTouchEnd={() => setMobileRight(false)}
                  onMouseDown={() => setMobileRight(true)}
                  onMouseUp={() => setMobileRight(false)}
                  onMouseLeave={() => setMobileRight(false)}
                  className="flex-1 aspect-square max-h-14 bg-slate-800 active:bg-blue-500/40 border border-slate-600 active:border-blue-400 rounded-xl flex items-center justify-center text-slate-300 active:text-blue-200 transition-all shadow-inner select-none cursor-pointer"
                  style={{ touchAction: 'manipulation' }}
                  title="Move Right"
                  id="mobile-right-btn"
                >
                  <ArrowRight size={22} />
                </button>
              </div>

              {/* Fire Button */}
              <div className="flex-1 flex justify-end">
                <button
                  onTouchStart={() => setMobileShoot(true)}
                  onTouchEnd={() => setMobileShoot(false)}
                  onMouseDown={() => setMobileShoot(true)}
                  onMouseUp={() => setMobileShoot(false)}
                  onMouseLeave={() => setMobileShoot(false)}
                  className="w-full max-w-[130px] h-14 bg-gradient-to-r from-pink-600 to-blue-600 active:from-pink-500 active:to-blue-500 text-white font-mono font-bold tracking-[0.15em] text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md active:shadow-[0_0_15px_rgba(219,39,119,0.5)] border border-pink-500 active:border-blue-300 select-none cursor-pointer scale-100 active:scale-95 transition-all"
                  style={{ touchAction: 'manipulation' }}
                  title="Shoot"
                  id="mobile-shoot-btn"
                >
                  <Flame size={16} className="animate-pulse" /> FIRE
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Retro High Scores list & Stats */}
        <div className="lg:col-span-3 bg-slate-900/80 border border-slate-700 rounded-xl p-5 flex flex-col justify-between shadow-2xl backdrop-blur-md">
          <div>
            <h2 className="text-xs font-bold text-pink-400 uppercase tracking-widest mb-4 pb-2 border-b border-slate-700 flex items-center gap-2">
              <Trophy size={16} /> HIGH SCORES / 전당
            </h2>

            {/* Score lists */}
            <div className="space-y-3 font-mono text-xs">
              {highScores.map((entry, idx) => (
                <div
                  key={idx}
                  className={`flex items-center justify-between p-2 rounded transition-all ${
                    idx === 0
                      ? 'bg-yellow-500/10 border border-yellow-500/25 text-yellow-300 font-bold shadow-[0_0_8px_rgba(234,179,8,0.1)]'
                      : 'bg-slate-950/40 border border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] text-slate-500 w-4">#{idx + 1}</span>
                    <span className="tracking-widest">{entry.name}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{entry.score.toLocaleString()}</p>
                    <p className="text-[8px] text-slate-500 uppercase tracking-wider">SECTOR {entry.stage}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Active play performance stats */}
          <div className="mt-6 pt-4 border-t border-slate-700">
            <h3 className="text-[10px] font-bold text-slate-400 mb-2.5 uppercase font-mono tracking-widest">
              MISSION STATUS
            </h3>
            <div className="space-y-2 font-mono text-xs text-slate-300">
              <div className="flex justify-between py-1 bg-slate-950/20 px-2 rounded">
                <span>Shots Fired</span>
                <span className="font-bold text-white">{stats.shotsFired}</span>
              </div>
              <div className="flex justify-between py-1 bg-slate-950/20 px-2 rounded">
                <span>Total Hits</span>
                <span className="font-bold text-white">{stats.hits}</span>
              </div>
              <div className="flex justify-between py-1 bg-slate-950/20 px-2 rounded">
                <span>Accuracy</span>
                <span className="font-bold text-yellow-400">
                  {stats.shotsFired > 0 ? Math.round((stats.hits / stats.shotsFired) * 100) : 0}%
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Retro bottom credits line - formatted like Sleek design footer */}
      <footer className="w-full mt-6 py-4 px-8 bg-slate-950/60 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4 z-10 text-slate-500 text-[10px] font-mono tracking-widest">
        <div className="flex items-center gap-4">
          <div className="flex gap-1 items-baseline">
            <span className="text-xs font-bold text-white tracking-widest">GALAGA</span>
            <span className="text-[10px] text-blue-500 font-bold">NEON EDITION</span>
          </div>
          <div className="h-4 w-[1px] bg-slate-800 hidden md:block"></div>
          <span>BUILD 1.0.4-STABLE</span>
        </div>
        
        <div className="flex flex-wrap gap-6 justify-center">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_6px_#10b981]"></div>
            <span>GITHUB PAGES HOSTING ACTIVE</span>
          </div>
          <div className="flex items-center gap-2">
            <span>CREDITS AVAILABLE:</span>
            <span className="text-yellow-500 font-bold">{coins.toString().padStart(2, '0')}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
