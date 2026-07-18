export interface Star {
  id: number;
  x: number;
  y: number;
  size: number;
  speed: number;
  color: string;
}

export type EnemyType = 'BEE' | 'BUTTERFLY' | 'BOSS';

export type EnemyState = 'ENTERING' | 'GRID' | 'DIVING' | 'RETURNING';

export interface Enemy {
  id: number;
  type: EnemyType;
  x: number; // current visual x
  y: number; // current visual y
  gridCol: number; // position in home grid
  gridRow: number; // position in home grid
  targetX: number; // grid home X
  targetY: number; // grid home Y
  state: EnemyState;
  hp: number;
  maxHp: number;
  width: number;
  height: number;
  angle: number; // orientation angle for rotating when flying
  
  // Diving / Entering mechanics
  pathPoints: { x: number; y: number }[];
  pathIndex: number;
  speed: number;
  animFrame: number;
  animTimer: number;

  // Boss capture beam mechanics
  isCapturing: boolean;
  beamTimer: number;
  beamY: number;
}

export interface Bullet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  isEnemy: boolean;
  damage: number;
  color: string;
}

export interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  id: number;
  text: string;
  x: number;
  y: number;
  color: string;
  alpha: number;
  life: number;
}

export interface GameStats {
  score: number;
  highScore: number;
  lives: number;
  stage: number;
  shotsFired: number;
  hits: number;
  isGameOver: boolean;
  isPaused: boolean;
  status: 'START_SCREEN' | 'INTRO' | 'PLAYING' | 'PLAYER_DEAD' | 'STAGE_CLEAR' | 'GAME_OVER';
  statusTimer: number; // for transition sequences
}

export interface HighScoreEntry {
  name: string;
  score: number;
  stage: number;
  date: string;
}
