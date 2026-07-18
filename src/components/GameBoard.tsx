import React, { useEffect, useRef, useState } from 'react';
import { Star, Enemy, Bullet, Particle, GameStats, EnemyType, EnemyState, FloatingText } from '../types';
import {
  playShootSound,
  playEnemyShootSound,
  playExplosionSound,
  playStageStartSound,
  playStageClearSound,
  playExtraLifeSound
} from '../audio';

interface GameBoardProps {
  stats: GameStats;
  setStats: React.Dispatch<React.SetStateAction<GameStats>>;
  isMuted: boolean;
  crtFilter: boolean;
  mobileControlLeft: boolean;
  mobileControlRight: boolean;
  mobileControlShoot: boolean;
}

// Fixed resolution for scaling
const CANVAS_WIDTH = 450;
const CANVAS_HEIGHT = 600;

export default function GameBoard({
  stats,
  setStats,
  isMuted,
  crtFilter,
  mobileControlLeft,
  mobileControlRight,
  mobileControlShoot,
}: GameBoardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Core Game Loop References
  const starsRef = useRef<Star[]>([]);
  const enemiesRef = useRef<Enemy[]>([]);
  const bulletsRef = useRef<Bullet[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  
  // Player state
  const playerXRef = useRef<number>(CANVAS_WIDTH / 2);
  const playerSpeed = 4.5;
  const playerWidth = 32;
  const playerHeight = 32;
  const lastShotTimeRef = useRef<number>(0);
  const invincibleTimerRef = useRef<number>(0);

  // Animation and cycle states
  const animationFrameId = useRef<number | null>(null);
  const gridDriftRef = useRef<number>(0);
  const gridDriftDirRef = useRef<number>(1);
  const nextDiveTimerRef = useRef<number>(120); // frames between dives
  const nextShootTimerRef = useRef<number>(60); // frames between enemy shots

  // Input states
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  // Initialize Stars
  const initStars = () => {
    const stars: Star[] = [];
    for (let i = 0; i < 80; i++) {
      stars.push({
        id: i,
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT,
        size: Math.random() * 2 + 0.5,
        speed: Math.random() * 1.5 + 0.5,
        color: getRandomStarColor(),
      });
    }
    starsRef.current = stars;
  };

  const getRandomStarColor = () => {
    const colors = ['#ffffff', '#ffffff', '#aaddff', '#ffaacc', '#ffffaa', '#ddffdd'];
    return colors[Math.floor(Math.random() * colors.length)];
  };

  // Build Formation Grid
  // Row 0: Boss Galaga (4)
  // Row 1 & 2: Butterfly (8 each)
  // Row 3 & 4: Bee (10 each)
  const initFormation = (stage: number) => {
    const enemies: Enemy[] = [];
    let idCounter = 1;

    // Configuration
    const rows = [
      { type: 'BOSS' as EnemyType, count: 4, rowIdx: 0, hp: 2 },
      { type: 'BUTTERFLY' as EnemyType, count: 8, rowIdx: 1, hp: 1 },
      { type: 'BUTTERFLY' as EnemyType, count: 8, rowIdx: 2, hp: 1 },
      { type: 'BEE' as EnemyType, count: 10, rowIdx: 3, hp: 1 },
      { type: 'BEE' as EnemyType, count: 10, rowIdx: 4, hp: 1 },
    ];

    rows.forEach((rowConfig) => {
      const { type, count, rowIdx, hp } = rowConfig;
      const colSpacing = 32;
      const startX = (CANVAS_WIDTH - (count - 1) * colSpacing) / 2;
      const startY = 80 + rowIdx * 30;

      for (let col = 0; col < count; col++) {
        const homeX = startX + col * colSpacing;
        const homeY = startY;

        // Introduce them flying in from top / sides
        const spawnFromLeft = col % 2 === 0;
        const startXSpawn = spawnFromLeft ? -50 : CANVAS_WIDTH + 50;
        const startYSpawn = -30 - Math.random() * 150;

        // Generate bezier entry path points
        const pathPoints = generateEntryPath(startXSpawn, startYSpawn, homeX, homeY);

        enemies.push({
          id: idCounter++,
          type,
          x: startXSpawn,
          y: startYSpawn,
          gridCol: col,
          gridRow: rowIdx,
          targetX: homeX,
          targetY: homeY,
          state: 'ENTERING',
          hp: hp,
          maxHp: hp,
          width: 24,
          height: 24,
          angle: 0,
          pathPoints,
          pathIndex: 0,
          speed: 3.5 + (stage * 0.2),
          animFrame: 0,
          animTimer: 0,
          isCapturing: false,
          beamTimer: 0,
          beamY: 0,
        });
      }
    });

    enemiesRef.current = enemies;
    bulletsRef.current = [];
    particlesRef.current = [];
    floatingTextsRef.current = [];
  };

  // Bezier curve points to swoop into the grid position
  const generateEntryPath = (sx: number, sy: number, ex: number, ey: number) => {
    const points: { x: number; y: number }[] = [];
    const controlX1 = sx;
    const controlY1 = CANVAS_HEIGHT / 2;
    const controlX2 = ex;
    const controlY2 = ey + 100;

    // Generate 40 step path points
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      // Cubic bezier formula
      const x =
        Math.pow(1 - t, 3) * sx +
        3 * Math.pow(1 - t, 2) * t * controlX1 +
        3 * (1 - t) * Math.pow(t, 2) * controlX2 +
        Math.pow(t, 3) * ex;
      const y =
        Math.pow(1 - t, 3) * sy +
        3 * Math.pow(1 - t, 2) * t * controlY1 +
        3 * (1 - t) * Math.pow(t, 2) * controlY2 +
        Math.pow(t, 3) * ey;
      points.push({ x, y });
    }
    return points;
  };

  // Generate Bezier path for Diving Attacks
  const generateDivePath = (enemy: Enemy, px: number) => {
    const points: { x: number; y: number }[] = [];
    const sx = enemy.x;
    const sy = enemy.y;
    
    // Choose pattern
    const pattern = Math.random() > 0.5 ? 'loop' : 'sweep';
    const steps = 60;

    if (pattern === 'loop') {
      // Swoop down, loop around the center, attack player, and fly off bottom
      const cx1 = sx - 100;
      const cy1 = sy + 150;
      const cx2 = px + 100;
      const cy2 = CANVAS_HEIGHT - 100;
      const ex = px;
      const ey = CANVAS_HEIGHT + 50;

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = Math.pow(1 - t, 3) * sx + 3 * Math.pow(1 - t, 2) * t * cx1 + 3 * (1 - t) * Math.pow(t, 2) * cx2 + Math.pow(t, 3) * ex;
        const y = Math.pow(1 - t, 3) * sy + 3 * Math.pow(1 - t, 2) * t * cy1 + 3 * (1 - t) * Math.pow(t, 2) * cy2 + Math.pow(t, 3) * ey;
        points.push({ x, y });
      }
    } else {
      // S-curve dive
      const cx1 = sx + 150;
      const cy1 = sy + 200;
      const cx2 = px - 150;
      const cy2 = CANVAS_HEIGHT / 2 + 100;
      const ex = px + (Math.random() * 100 - 50);
      const ey = CANVAS_HEIGHT + 50;

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = Math.pow(1 - t, 3) * sx + 3 * Math.pow(1 - t, 2) * t * cx1 + 3 * (1 - t) * Math.pow(t, 2) * cx2 + Math.pow(t, 3) * ex;
        const y = Math.pow(1 - t, 3) * sy + 3 * Math.pow(1 - t, 2) * t * cy1 + 3 * (1 - t) * Math.pow(t, 2) * cy2 + Math.pow(t, 3) * ey;
        points.push({ x, y });
      }
    }

    return points;
  };

  // Listen to keyboard inputs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.code;
      keysPressed.current[key] = true;

      // Handle Spacebar scroll prevention
      if (key === 'Space') {
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.code;
      keysPressed.current[key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    initStars();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Initialize/Reset trigger on status change
  useEffect(() => {
    if (stats.status === 'INTRO') {
      initFormation(stats.stage);
      playStageStartSound();
      
      // Keep Intro screen for 3 seconds, then start playing
      const timer = setTimeout(() => {
        setStats((prev) => ({
          ...prev,
          status: 'PLAYING',
        }));
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [stats.status, stats.stage]);

  // Handle stage cleared transition
  useEffect(() => {
    if (stats.status === 'STAGE_CLEAR') {
      playStageClearSound();
      const timer = setTimeout(() => {
        setStats((prev) => ({
          ...prev,
          stage: prev.stage + 1,
          status: 'INTRO',
        }));
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [stats.status]);

  // Responsive Canvas Resizing
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const containerWidth = container.clientWidth;
      const containerHeight = container.clientHeight;

      // Maintain aspect ratio 3:4
      let w = containerWidth;
      let h = (containerWidth * 4) / 3;

      if (h > containerHeight) {
        h = containerHeight;
        w = (containerHeight * 3) / 4;
      }

      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };

    handleResize();
    const observer = new ResizeObserver(handleResize);
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  // Handle player shooting
  const triggerPlayerShoot = () => {
    const now = Date.now();
    // Cooldown is 250ms
    if (now - lastShotTimeRef.current > 250 && stats.status === 'PLAYING') {
      bulletsRef.current.push({
        id: Math.random(),
        x: playerXRef.current,
        y: CANVAS_HEIGHT - playerHeight - 10,
        vx: 0,
        vy: -8,
        width: 3,
        height: 12,
        isEnemy: false,
        damage: 1,
        color: '#ffff00',
      });
      playShootSound();
      lastShotTimeRef.current = now;

      setStats((prev) => ({
        ...prev,
        shotsFired: prev.shotsFired + 1,
      }));
    }
  };

  // Main Game Loop Update Logic
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let localFrame = 0;

    const gameLoop = () => {
      localFrame++;
      
      // Update Game Elements
      updateStars();
      
      if (stats.status === 'PLAYING' || stats.status === 'INTRO' || stats.status === 'PLAYER_DEAD') {
        updatePlayerControls();
        updateEnemies();
        updateBullets();
        updateParticles();
        updateFloatingTexts();
        checkCollisions();
      }

      // Draw Everything
      draw(ctx);

      animationFrameId.current = requestAnimationFrame(gameLoop);
    };

    // Update Stars
    const updateStars = () => {
      starsRef.current.forEach((star) => {
        star.y += star.speed;
        // Twinkle stars randomly
        if (Math.random() < 0.02) {
          star.color = getRandomStarColor();
        }
        if (star.y > CANVAS_HEIGHT) {
          star.y = 0;
          star.x = Math.random() * CANVAS_WIDTH;
        }
      });
    };

    // Keyboard & Mobile inputs handler
    const updatePlayerControls = () => {
      if (stats.status !== 'PLAYING') return;

      if (invincibleTimerRef.current > 0) {
        invincibleTimerRef.current--;
      }

      // Keyboard Controls
      if (keysPressed.current['ArrowLeft'] || keysPressed.current['KeyA'] || mobileControlLeft) {
        playerXRef.current = Math.max(playerWidth / 2 + 10, playerXRef.current - playerSpeed);
      }
      if (keysPressed.current['ArrowRight'] || keysPressed.current['KeyD'] || mobileControlRight) {
        playerXRef.current = Math.min(CANVAS_WIDTH - playerWidth / 2 - 10, playerXRef.current + playerSpeed);
      }
      if (keysPressed.current['Space'] || mobileControlShoot) {
        triggerPlayerShoot();
      }
    };

    // Update Enemies (formation breathing, entry patterns, dive bomb triggers)
    const updateEnemies = () => {
      const enemies = enemiesRef.current;
      
      // Grid Drift Oscillation (formation swaying left-right)
      gridDriftRef.current += 0.3 * gridDriftDirRef.current;
      if (Math.abs(gridDriftRef.current) > 25) {
        gridDriftDirRef.current *= -1;
      }

      let anyEntering = false;

      enemies.forEach((enemy) => {
        // Animation frames
        enemy.animTimer++;
        if (enemy.animTimer > 20) {
          enemy.animFrame = enemy.animFrame === 0 ? 1 : 0;
          enemy.animTimer = 0;
        }

        // Home grid location with horizontal sway
        enemy.targetX =
          ((CANVAS_WIDTH - (enemy.type === 'BEE' ? 10 : enemy.type === 'BUTTERFLY' ? 8 : 4) * 32) / 2) +
          enemy.gridCol * 32 +
          gridDriftRef.current;

        if (enemy.state === 'ENTERING') {
          anyEntering = true;
          // Progress through bezier entry path
          if (enemy.pathPoints.length > 0) {
            const pt = enemy.pathPoints[enemy.pathIndex];
            
            // Calc angle
            const dx = pt.x - enemy.x;
            const dy = pt.y - enemy.y;
            enemy.angle = Math.atan2(dy, dx) + Math.PI / 2;

            enemy.x = pt.x;
            enemy.y = pt.y;

            enemy.pathIndex++;
            if (enemy.pathIndex >= enemy.pathPoints.length) {
              enemy.state = 'GRID';
              enemy.angle = 0;
            }
          } else {
            enemy.state = 'GRID';
          }
        } else if (enemy.state === 'GRID') {
          // Snuggle into drifting target
          enemy.x += (enemy.targetX - enemy.x) * 0.1;
          enemy.y += (enemy.targetY - enemy.y) * 0.1;
          enemy.angle = 0;
        } else if (enemy.state === 'DIVING') {
          // Progress through custom bezier dive path
          if (enemy.pathPoints && enemy.pathIndex < enemy.pathPoints.length) {
            const pt = enemy.pathPoints[enemy.pathIndex];
            
            const dx = pt.x - enemy.x;
            const dy = pt.y - enemy.y;
            enemy.angle = Math.atan2(dy, dx) + Math.PI / 2;

            enemy.x = pt.x;
            enemy.y = pt.y;

            enemy.pathIndex++;

            // Periodically dive-bombers fire bullets!
            if (enemy.pathIndex % 20 === 0 && Math.random() < 0.4 && stats.status === 'PLAYING') {
              bulletsRef.current.push({
                id: Math.random(),
                x: enemy.x,
                y: enemy.y + 10,
                vx: (playerXRef.current - enemy.x) * 0.02, // slight lead towards player
                vy: 4.5,
                width: 3,
                height: 8,
                isEnemy: true,
                damage: 1,
                color: '#ff3333',
              });
              playEnemyShootSound();
            }
          } else {
            // Once they reach the bottom of the screen, wrap to top and return
            enemy.state = 'RETURNING';
            enemy.y = -30;
            enemy.x = Math.random() * CANVAS_WIDTH;
            enemy.pathPoints = [];
          }
        } else if (enemy.state === 'RETURNING') {
          // Navigate back to grid slot
          const dx = enemy.targetX - enemy.x;
          const dy = enemy.targetY - enemy.y;
          const dist = Math.hypot(dx, dy);

          enemy.angle = Math.atan2(dy, dx) + Math.PI / 2;

          if (dist < 5) {
            enemy.state = 'GRID';
            enemy.angle = 0;
          } else {
            enemy.x += (dx / dist) * enemy.speed;
            enemy.y += (dy / dist) * enemy.speed;
          }
        }
      });

      // Dive-bombing AI Strategy
      if (stats.status === 'PLAYING' && !anyEntering) {
        nextDiveTimerRef.current--;
        if (nextDiveTimerRef.current <= 0) {
          const divingEnemiesCount = enemies.filter((e) => e.state === 'DIVING').length;
          
          // Max 3 diving enemies simultaneously to prevent overwhelm
          if (divingEnemiesCount < 2 + Math.floor(stats.stage / 2)) {
            const gridEnemies = enemies.filter((e) => e.state === 'GRID');
            if (gridEnemies.length > 0) {
              const attacker = gridEnemies[Math.floor(Math.random() * gridEnemies.length)];
              attacker.state = 'DIVING';
              attacker.pathPoints = generateDivePath(attacker, playerXRef.current);
              attacker.pathIndex = 0;
            }
          }
          nextDiveTimerRef.current = Math.max(30, 100 - stats.stage * 10); // get faster as stage rises
        }
      }

      // Check Stage Clear: if all enemies are defeated!
      if (stats.status === 'PLAYING' && enemies.length === 0) {
        setStats((prev) => ({
          ...prev,
          status: 'STAGE_CLEAR',
        }));
      }
    };

    // Update Bullets
    const updateBullets = () => {
      const bullets = bulletsRef.current;
      bullets.forEach((bullet) => {
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;
      });

      // Filter out offscreen bullets
      bulletsRef.current = bullets.filter((b) => b.y > -20 && b.y < CANVAS_HEIGHT + 20);
    };

    // Update Particle effects
    const updateParticles = () => {
      const particles = particlesRef.current;
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha = Math.max(0, 1 - p.life / p.maxLife);
        p.life++;
      });
      particlesRef.current = particles.filter((p) => p.life < p.maxLife);
    };

    // Update Floating Text
    const updateFloatingTexts = () => {
      const texts = floatingTextsRef.current;
      texts.forEach((t) => {
        t.y -= 0.5;
        t.life++;
        t.alpha = Math.max(0, 1 - t.life / 40);
      });
      floatingTextsRef.current = texts.filter((t) => t.life < 40);
    };

    // Explode helper
    const createExplosion = (x: number, y: number, color: string, count = 12) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 3 + 1;
        particlesRef.current.push({
          id: Math.random(),
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: Math.random() * 2 + 1,
          color,
          alpha: 1,
          life: 0,
          maxLife: 30 + Math.floor(Math.random() * 20),
        });
      }
    };

    // Collisions
    const checkCollisions = () => {
      const bullets = bulletsRef.current;
      const enemies = enemiesRef.current;

      if (stats.status !== 'PLAYING') return;

      // 1. Player Bullets hitting Enemies
      for (let bIdx = bullets.length - 1; bIdx >= 0; bIdx--) {
        const bullet = bullets[bIdx];
        if (bullet.isEnemy) continue;

        for (let eIdx = enemies.length - 1; eIdx >= 0; eIdx--) {
          const enemy = enemies[eIdx];
          
          // Simple box collision
          if (
            bullet.x > enemy.x - enemy.width / 2 &&
            bullet.x < enemy.x + enemy.width / 2 &&
            bullet.y > enemy.y - enemy.height / 2 &&
            bullet.y < enemy.y + enemy.height / 2
          ) {
            // Register hit
            bullets.splice(bIdx, 1);
            enemy.hp -= bullet.damage;

            // Update accuracy stats
            setStats((prev) => ({
              ...prev,
              hits: prev.hits + 1,
            }));

            if (enemy.hp <= 0) {
              // Enemy Defeated!
              const points = getEnemyScore(enemy);
              enemies.splice(eIdx, 1);

              // Sound
              playExplosionSound(enemy.type === 'BOSS' ? 'medium' : 'small');

              // Particles & floating text
              createExplosion(enemy.x, enemy.y, getEnemyColor(enemy.type), 15);
              floatingTextsRef.current.push({
                id: Math.random(),
                text: `${points}`,
                x: enemy.x,
                y: enemy.y,
                color: '#ffffff',
                alpha: 1,
                life: 0,
              });

              // Add Score
              setStats((prev) => {
                const nextScore = prev.score + points;
                const nextHighScore = Math.max(prev.highScore, nextScore);
                
                // Extra life check every 10,000 points!
                const prevLifeMilestone = Math.floor(prev.score / 10000);
                const nextLifeMilestone = Math.floor(nextScore / 10000);
                let extraLife = 0;
                if (nextLifeMilestone > prevLifeMilestone && prev.lives < 5) {
                  extraLife = 1;
                  playExtraLifeSound();
                }

                return {
                  ...prev,
                  score: nextScore,
                  highScore: nextHighScore,
                  lives: prev.lives + extraLife,
                };
              });
            } else {
              // Boss hit but not killed - flashes or makes different noise
              playExplosionSound('small');
              createExplosion(enemy.x, enemy.y, '#ffffff', 4);
            }
            break; // break inner loop since bullet is gone
          }
        }
      }

      // 2. Enemy Bullets hitting Player OR Enemy colliding with Player
      if (invincibleTimerRef.current <= 0) {
        const playerX = playerXRef.current;
        const playerY = CANVAS_HEIGHT - playerHeight - 10;

        let playerHit = false;

        // Check enemy bullets
        for (let bIdx = bullets.length - 1; bIdx >= 0; bIdx--) {
          const bullet = bullets[bIdx];
          if (!bullet.isEnemy) continue;

          if (
            bullet.x > playerX - playerWidth / 2 &&
            bullet.x < playerX + playerWidth / 2 &&
            bullet.y > playerY &&
            bullet.y < playerY + playerHeight
          ) {
            bullets.splice(bIdx, 1);
            playerHit = true;
            break;
          }
        }

        // Check enemy dive crash
        if (!playerHit) {
          for (let eIdx = 0; eIdx < enemies.length; eIdx++) {
            const enemy = enemies[eIdx];
            const dist = Math.hypot(enemy.x - playerX, enemy.y - playerY);
            if (dist < (playerWidth / 2 + enemy.width / 2 - 2)) {
              playerHit = true;
              
              // Also explode the enemy!
              enemies.splice(eIdx, 1);
              playExplosionSound('medium');
              createExplosion(enemy.x, enemy.y, getEnemyColor(enemy.type), 15);
              break;
            }
          }
        }

        if (playerHit) {
          handlePlayerDeath();
        }
      }
    };

    // Player Death sequence
    const handlePlayerDeath = () => {
      playExplosionSound('large');
      createExplosion(playerXRef.current, CANVAS_HEIGHT - playerHeight - 10, '#ffffff', 30);
      createExplosion(playerXRef.current, CANVAS_HEIGHT - playerHeight - 10, '#00ffff', 15);

      setStats((prev) => {
        const remainingLives = prev.lives - 1;
        
        if (remainingLives <= 0) {
          // Game Over!
          setTimeout(() => {
            setStats((p) => ({
              ...p,
              status: 'GAME_OVER',
            }));
          }, 2000);

          return {
            ...prev,
            lives: 0,
            status: 'PLAYER_DEAD',
          };
        } else {
          // Respawn Sequence
          setTimeout(() => {
            playerXRef.current = CANVAS_WIDTH / 2;
            invincibleTimerRef.current = 120; // 2 seconds of invincibility
            setStats((p) => ({
              ...p,
              status: 'PLAYING',
            }));
          }, 2000);

          return {
            ...prev,
            lives: remainingLives,
            status: 'PLAYER_DEAD',
          };
        }
      });
    };

    // Calc Enemy Score value
    const getEnemyScore = (enemy: Enemy) => {
      const isDiving = enemy.state === 'DIVING';
      if (enemy.type === 'BEE') {
        return isDiving ? 100 : 50;
      } else if (enemy.type === 'BUTTERFLY') {
        return isDiving ? 160 : 80;
      } else {
        // BOSS Galaga
        return isDiving ? 400 : 150;
      }
    };

    const getEnemyColor = (type: EnemyType) => {
      if (type === 'BEE') return '#00ffff';
      if (type === 'BUTTERFLY') return '#ff3333';
      return '#33ff33';
    };

    // Draw Routine
    const draw = (context: CanvasRenderingContext2D) => {
      // Clear with elegant retro deep space background
      context.fillStyle = '#020208';
      context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Draw Stars
      starsRef.current.forEach((star) => {
        context.fillStyle = star.color;
        context.fillRect(star.x, star.y, star.size, star.size);
      });

      // Draw Particles
      particlesRef.current.forEach((p) => {
        context.save();
        context.globalAlpha = p.alpha;
        context.fillStyle = p.color;
        context.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        context.restore();
      });

      // Draw Enemies
      enemiesRef.current.forEach((enemy) => {
        context.save();
        context.translate(enemy.x, enemy.y);
        context.rotate(enemy.angle);
        
        // Draw precise vector shapes based on original Galaga graphics
        drawEnemySprite(context, enemy);

        context.restore();
      });

      // Draw Bullets
      bulletsRef.current.forEach((b) => {
        context.fillStyle = b.color;
        context.fillRect(b.x - b.width / 2, b.y, b.width, b.height);
      });

      // Draw Floating Scores
      floatingTextsRef.current.forEach((t) => {
        context.save();
        context.globalAlpha = t.alpha;
        context.fillStyle = t.color;
        context.font = "bold 10px 'JetBrains Mono', monospace";
        context.textAlign = 'center';
        context.fillText(t.text, t.x, t.y);
        context.restore();
      });

      // Draw Player if alive/respawning
      if (stats.status === 'PLAYING' || stats.status === 'INTRO') {
        const blink = invincibleTimerRef.current > 0 && Math.floor(invincibleTimerRef.current / 6) % 2 === 0;
        if (!blink) {
          context.save();
          context.translate(playerXRef.current, CANVAS_HEIGHT - playerHeight - 10);
          drawPlayerShip(context);
          context.restore();
        }
      }

      // HUD & Screens Overlay
      drawHUD(context);
    };

    // Custom pixel/vector drawing for classic Galaga spaceship (White, red tip, blue booster winglets)
    const drawPlayerShip = (c: CanvasRenderingContext2D) => {
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1.5;

      // Draw Main Body
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(0, -15); // Nose tip
      c.lineTo(4, -5);
      c.lineTo(4, 8);
      c.lineTo(-4, 8);
      c.lineTo(-4, -5);
      c.closePath();
      c.fill();

      // Red Nose tip accent
      c.fillStyle = '#ff3333';
      c.beginPath();
      c.moveTo(0, -15);
      c.lineTo(3, -7);
      c.lineTo(-3, -7);
      c.closePath();
      c.fill();

      // Left & Right winglets (Cyan/Blue)
      c.fillStyle = '#00ffff';
      c.beginPath();
      c.moveTo(-4, 2);
      c.lineTo(-12, 10);
      c.lineTo(-12, 14);
      c.lineTo(-4, 8);
      c.closePath();
      c.fill();

      c.beginPath();
      c.moveTo(4, 2);
      c.lineTo(12, 10);
      c.lineTo(12, 14);
      c.lineTo(4, 8);
      c.closePath();
      c.fill();

      // White wing tips
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(-12, 6);
      c.lineTo(-15, 12);
      c.lineTo(-12, 14);
      c.closePath();
      c.fill();

      c.beginPath();
      c.moveTo(12, 6);
      c.lineTo(15, 12);
      c.lineTo(12, 14);
      c.closePath();
      c.fill();

      // Engine Flame (animated yellow/orange trailing)
      if (stats.status === 'PLAYING' && Math.random() < 0.6) {
        c.fillStyle = '#ffaa00';
        c.beginPath();
        c.moveTo(-3, 8);
        c.lineTo(0, 15 + Math.random() * 5);
        c.lineTo(3, 8);
        c.closePath();
        c.fill();
      }
    };

    // Retro Alien Art Drawing
    const drawEnemySprite = (c: CanvasRenderingContext2D, enemy: Enemy) => {
      const type = enemy.type;
      const frame = enemy.animFrame;

      if (type === 'BEE') {
        // Classic blue/yellow Bee
        c.fillStyle = '#00bbff'; // Blue body
        c.beginPath();
        c.arc(0, 0, 7, 0, Math.PI * 2);
        c.fill();

        // Red antennae
        c.fillStyle = '#ff3333';
        c.fillRect(-2, -10, 1, 4);
        c.fillRect(1, -10, 1, 4);

        // Yellow wings (animate with frame)
        c.fillStyle = '#ffdd00';
        c.beginPath();
        if (frame === 0) {
          // Wings spread
          c.ellipse(-8, -1, 5, 3, -Math.PI / 6, 0, Math.PI * 2);
          c.ellipse(8, -1, 5, 3, Math.PI / 6, 0, Math.PI * 2);
        } else {
          // Wings closed
          c.ellipse(-7, 2, 4, 3, Math.PI / 6, 0, Math.PI * 2);
          c.ellipse(7, 2, 4, 3, -Math.PI / 6, 0, Math.PI * 2);
        }
        c.fill();

        // Orange center markings
        c.fillStyle = '#ff6600';
        c.fillRect(-3, -2, 6, 3);
        c.fillRect(-2, 2, 4, 2);
      } else if (type === 'BUTTERFLY') {
        // Red and white Butterfly
        c.fillStyle = '#ff2244'; // Red body
        c.beginPath();
        c.moveTo(0, -8);
        c.lineTo(5, 4);
        c.lineTo(-5, 4);
        c.closePath();
        c.fill();

        // Yellow accents
        c.fillStyle = '#ffcc00';
        c.beginPath();
        c.arc(0, -2, 3, 0, Math.PI * 2);
        c.fill();

        // White Wing borders (animated)
        c.fillStyle = '#ffffff';
        c.beginPath();
        if (frame === 0) {
          // Wings high
          c.ellipse(-8, -4, 5, 4, -Math.PI / 4, 0, Math.PI * 2);
          c.ellipse(8, -4, 5, 4, Math.PI / 4, 0, Math.PI * 2);
        } else {
          // Wings down
          c.ellipse(-9, 1, 6, 3, 0, 0, Math.PI * 2);
          c.ellipse(9, 1, 6, 3, 0, 0, Math.PI * 2);
        }
        c.fill();
      } else {
        // BOSS Galaga (takes 2 hits, looks green/blue)
        // If hit once, paint grey-blue, else green-cyan
        c.fillStyle = enemy.hp === 1 ? '#778899' : '#00ffaa';
        c.beginPath();
        // Spiked boss head
        c.moveTo(0, -11);
        c.lineTo(7, -2);
        c.lineTo(10, 5);
        c.lineTo(-10, 5);
        c.lineTo(-7, -2);
        c.closePath();
        c.fill();

        // Blue heavy wings
        c.fillStyle = '#0044ff';
        c.beginPath();
        if (frame === 0) {
          c.ellipse(-11, 2, 6, 5, -Math.PI / 8, 0, Math.PI * 2);
          c.ellipse(11, 2, 6, 5, Math.PI / 8, 0, Math.PI * 2);
        } else {
          c.ellipse(-10, -2, 5, 6, Math.PI / 8, 0, Math.PI * 2);
          c.ellipse(10, -2, 5, 6, -Math.PI / 8, 0, Math.PI * 2);
        }
        c.fill();

        // Red shield horns at bottom
        c.fillStyle = '#ff2244';
        c.fillRect(-4, 5, 3, 5);
        c.fillRect(1, 5, 3, 5);
      }
    };

    // Blinking effect for "1UP"
    const getBlinkState = () => {
      return Math.floor(localFrame / 15) % 2 === 0;
    };

    // Draw HUD text and screens
    const drawHUD = (c: CanvasRenderingContext2D) => {
      // 1. Blinking "1UP" & Scores
      c.textAlign = 'center';
      
      // 1UP score
      c.fillStyle = '#ff3333';
      c.font = "bold 11px 'JetBrains Mono', monospace";
      if (getBlinkState() || stats.status !== 'PLAYING') {
        c.fillText('1UP', 50, 20);
      }
      c.fillStyle = '#ffffff';
      c.fillText(stats.score.toString().padStart(6, '0'), 50, 35);

      // HIGH SCORE
      c.fillStyle = '#ff3333';
      c.fillText('HIGH SCORE', CANVAS_WIDTH / 2, 20);
      c.fillStyle = '#ffffff';
      c.fillText(stats.highScore.toString().padStart(6, '0'), CANVAS_WIDTH / 2, 35);

      // Stage indicator
      c.fillStyle = '#00ffaa';
      c.fillText(`STAGE ${stats.stage.toString().padStart(2, '0')}`, CANVAS_WIDTH - 60, 20);

      // Remaining lives at bottom-left as mini ships
      const miniShipWidth = 14;
      const miniShipHeight = 14;
      c.fillStyle = '#ffffff';
      for (let i = 0; i < stats.lives; i++) {
        const lx = 20 + i * 20;
        const ly = CANVAS_HEIGHT - 20;
        
        c.beginPath();
        c.moveTo(lx, ly - 7);
        c.lineTo(lx + 5, ly + 7);
        c.lineTo(lx - 5, ly + 7);
        c.closePath();
        c.fill();
      }

      // Stage medals/emblems at bottom-right
      c.fillStyle = '#ffcc00';
      for (let i = 0; i < Math.min(5, stats.stage); i++) {
        const mx = CANVAS_WIDTH - 20 - i * 15;
        const my = CANVAS_HEIGHT - 20;
        c.beginPath();
        c.arc(mx, my, 4, 0, Math.PI * 2);
        c.fill();
        c.fillRect(mx - 2, my, 4, 8);
      }

      // SCREEN OVERLAYS
      if (stats.status === 'INTRO') {
        c.textAlign = 'center';
        
        // Stage Title
        c.fillStyle = '#00ffff';
        c.font = "bold 24px 'Space Grotesk', sans-serif";
        c.fillText(`STAGE ${stats.stage}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 20);

        // Blinking start banner
        c.fillStyle = '#ffff00';
        c.font = "bold 14px 'JetBrains Mono', monospace";
        c.fillText('READY', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);
      }

      if (stats.status === 'STAGE_CLEAR') {
        c.textAlign = 'center';
        c.fillStyle = '#00ffaa';
        c.font = "bold 22px 'Space Grotesk', sans-serif";
        c.fillText('STAGE CLEAR!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 10);
        
        c.fillStyle = '#ffffff';
        c.font = "14px 'JetBrains Mono', monospace";
        const accuracy = stats.shotsFired > 0 ? Math.round((stats.hits / stats.shotsFired) * 100) : 0;
        c.fillText(`HIT RATIO: ${accuracy}%`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 30);
      }

      if (stats.status === 'PLAYER_DEAD' && stats.lives > 0) {
        c.textAlign = 'center';
        c.fillStyle = '#ff3333';
        c.font = "bold 16px 'JetBrains Mono', monospace";
        c.fillText('READY', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);
      }
    };

    gameLoop();

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [stats]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full flex items-center justify-center bg-black overflow-hidden select-none"
    >
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className={`bg-zinc-950 shadow-2xl transition-all duration-300 ${
          crtFilter ? 'brightness-[1.15] contrast-[1.1]' : ''
        }`}
        style={{ imageRendering: 'pixelated' }}
        id="galaga-canvas"
      />
      {/* Scanlines layer for CRT retro filter */}
      {crtFilter && (
        <div 
          className="absolute inset-0 pointer-events-none opacity-15"
          style={{
            backgroundImage: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%)',
            backgroundSize: '100% 4px',
          }}
        />
      )}
    </div>
  );
}
