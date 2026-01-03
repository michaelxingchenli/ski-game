import { GameEngine } from './engine/GameEngine';
import { GameStateManager, GameStateCallbacks, GameUIElements } from './engine/GameStateManager';
import { ScoringSystem, GameScore } from './game/ScoringSystem';

import { Player } from './game/Player';
import { PlayerController } from './game/PlayerController';
import { TerrainGenerator } from './terrain/TerrainGenerator';
import { ObstacleSystem } from './game/ObstacleSystem';
import { CollectibleSystem } from './game/CollectibleSystem';
import { PhysicsEngine } from './engine/PhysicsEngine';
import { Vector2 } from './utils/Vector2';

/**
 * Main entry point for the Downhill Ski Game
 */
class SkiGame extends GameEngine {
  private frameCount: number = 0;
  private jumpCount: number = 0;
  private flipCount: number = 0;
  private isFlipping: boolean = false;
  private lastAction: string = 'None';
  
  // Game systems
  private player: Player;
  private playerController: PlayerController;
  private physicsEngine: PhysicsEngine;
  private terrainGenerator: TerrainGenerator;
  private obstacleSystem: ObstacleSystem;
  private collectibleSystem: CollectibleSystem;
  private scoringSystem: ScoringSystem;
  private gameStateManager!: GameStateManager;

  constructor(canvas: HTMLCanvasElement) {
    super(canvas);
    
    // Initialize game systems
    this.obstacleSystem = new ObstacleSystem();
    this.collectibleSystem = new CollectibleSystem();
    this.terrainGenerator = new TerrainGenerator({}, this.obstacleSystem, this.collectibleSystem);
    this.player = new Player(0, 300);
    this.physicsEngine = new PhysicsEngine();
    this.playerController = new PlayerController(this.player, this.physicsEngine, this.obstacleSystem);
    this.scoringSystem = new ScoringSystem();
    
    // Initialize game state manager
    this.initializeGameStateManager();
    
    // Configure camera for better following
    this.configureCameraForGameplay();
    
    // Generate initial terrain
    for (let i = 0; i < 5; i++) {
      this.terrainGenerator.generateSegment(i * 200);
    }
  }

  protected update(deltaTime: number): void {
    // Only update game logic when playing
    if (!this.gameStateManager.isPlaying()) {
      return;
    }
    
    // Basic update logic
    this.frameCount++;
    
    // Simple player movement - constant forward velocity
    this.player.position.x += this.player.velocity.x * (deltaTime / 1000);
    this.player.position.y += this.player.velocity.y * (deltaTime / 1000);
    
    // Apply simple gravity
    this.player.velocity.y += 500 * (deltaTime / 1000); // Gravity
    
    // Check if player is in a cliff gap (should fall and die)
    if (this.isInCliffGap(this.player.position.x)) {
      console.log(`Player is in cliff gap at x=${Math.round(this.player.position.x)}, y=${Math.round(this.player.position.y)} - falling!`);
      // Let player fall through gap - don't snap to ground
      // Check if they've fallen far enough to die
      if (this.player.position.y > 800) { // Death threshold when in cliff gap
        console.log('Game over: Fell into cliff gap!');
        const finalScore = this.scoringSystem.endGame();
        this.gameStateManager.endGame(finalScore);
        return;
      }
    } else {
      // Normal ground collision only when NOT in cliff gap
      const groundHeight = this.getTerrainHeight(this.player.position.x);
      if (this.player.position.y > groundHeight) {
        this.player.position.y = groundHeight;
        this.player.velocity.y = 0;
        this.player.state = 'grounded' as any;
      }
    }
    
    // Backup safety check - if player falls way too far, game over
    if (this.player.position.y > 2000) {
      console.log('Game over: Fell too far (backup safety)');
      const finalScore = this.scoringSystem.endGame();
      this.gameStateManager.endGame(finalScore);
      return;
    }
    
    // Update scoring system
    this.scoringSystem.update(this.player, deltaTime);
    
    // Check for game over conditions
    this.checkGameOverConditions();
  }

  /**
   * Update terrain generation as player moves forward
   */
  private updateTerrain(): void {
    // Generate new terrain segments ahead of the player
    const playerX = this.player.position.x;
    const segmentWidth = 200;
    const segmentsAhead = 3;
    
    // Calculate the furthest segment we need
    const furthestNeeded = Math.floor(playerX / segmentWidth) + segmentsAhead;
    
    // Generate segments if needed
    for (let i = Math.floor(playerX / segmentWidth); i <= furthestNeeded; i++) {
      const segmentX = i * segmentWidth;
      // Check if we already have a segment in this range
      const existingSegments = this.terrainGenerator.getSegmentsInRange(segmentX, segmentX + segmentWidth);
      if (existingSegments.length === 0) {
        this.terrainGenerator.generateSegment(segmentX);
      }
    }
    
    // Clean up old segments behind the player
    const segmentsBehind = 2;
    const oldestNeeded = Math.floor(playerX / segmentWidth) - segmentsBehind;
    this.terrainGenerator.cleanupSegments(oldestNeeded * segmentWidth);
  }

  protected onJump(): void {
    if (!this.gameStateManager.isPlaying()) {
      return;
    }
    
    this.jumpCount++;
    this.lastAction = 'Jump';
    console.log('Jump action triggered!');
    
    // Simple jump - give upward velocity if on ground
    if (this.player.position.y >= 400) {
      this.player.velocity.y = -300; // Jump up
      this.player.state = 'airborne' as any;
    }
  }

  protected onFlipStart(): void {
    if (!this.gameStateManager.isPlaying()) {
      return;
    }
    
    this.isFlipping = true;
    this.lastAction = 'Flip Start';
    console.log('Flip started!');
    
    // Use PlayerController to handle flip start
    this.playerController.handleFlipStart();
  }

  protected onFlipEnd(): void {
    if (this.isFlipping && this.gameStateManager.isPlaying()) {
      this.flipCount++;
      this.isFlipping = false;
      this.lastAction = 'Flip End';
      console.log('Flip completed!');
      
      // Use PlayerController to handle flip end
      this.playerController.handleFlipEnd();
      
      // Record flip in scoring system
      this.scoringSystem.recordFlip();
      
      // Create visual feedback for successful flip
      this.renderer.createFlipSuccessEffect(this.player.position);
    }
  }

  protected render(): void {
    // Only render game when playing or game over
    if (this.gameStateManager.isInMenu()) {
      return;
    }
    
    const ctx = this.getContext();
    
    // Clear with gradient background
    const gradient = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height);
    gradient.addColorStop(0, '#87CEEB'); // Sky blue
    gradient.addColorStop(1, '#98FB98'); // Light green
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    
    // Camera follows player both horizontally and vertically
    const cameraX = this.player.position.x - 400; // Keep player 400px from left edge
    const cameraY = this.player.position.y - 300; // Keep player 300px from top edge
    
    // Draw terrain with hills and slopes
    this.renderTerrain(ctx, cameraX, cameraY);
    
    // Draw player as a skier
    const playerScreenX = this.player.position.x - cameraX;
    const playerScreenY = this.player.position.y - cameraY;
    
    // Draw skier body
    ctx.fillStyle = '#ff0000'; // Red jacket
    ctx.beginPath();
    ctx.arc(playerScreenX, playerScreenY - 5, 12, 0, 2 * Math.PI);
    ctx.fill();
    
    // Draw skier head
    ctx.fillStyle = '#ffdbac'; // Skin color
    ctx.beginPath();
    ctx.arc(playerScreenX, playerScreenY - 20, 8, 0, 2 * Math.PI);
    ctx.fill();
    
    // Draw skis
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(playerScreenX - 15, playerScreenY + 10);
    ctx.lineTo(playerScreenX + 15, playerScreenY + 10);
    ctx.stroke();
    
    // Draw ski poles (if airborne, show them differently)
    ctx.strokeStyle = '#8B4513';
    ctx.lineWidth = 2;
    if (this.player.state === 'airborne') {
      // Poles spread out when jumping
      ctx.beginPath();
      ctx.moveTo(playerScreenX - 10, playerScreenY - 10);
      ctx.lineTo(playerScreenX - 20, playerScreenY + 5);
      ctx.moveTo(playerScreenX + 10, playerScreenY - 10);
      ctx.lineTo(playerScreenX + 20, playerScreenY + 5);
      ctx.stroke();
    } else {
      // Poles down when on ground
      ctx.beginPath();
      ctx.moveTo(playerScreenX - 8, playerScreenY - 5);
      ctx.lineTo(playerScreenX - 12, playerScreenY + 15);
      ctx.moveTo(playerScreenX + 8, playerScreenY - 5);
      ctx.lineTo(playerScreenX + 12, playerScreenY + 15);
      ctx.stroke();
    }
    
    // Draw speed trail when moving fast
    if (this.player.velocity.x > 100) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(playerScreenX - 20, playerScreenY);
      ctx.lineTo(playerScreenX - 40, playerScreenY + 5);
      ctx.moveTo(playerScreenX - 20, playerScreenY + 5);
      ctx.lineTo(playerScreenX - 40, playerScreenY + 10);
      ctx.stroke();
    }
    
    // Draw UI
    this.renderSimpleUI(ctx);
  }

  /**
   * Initialize the game state manager with UI elements and callbacks
   */
  private initializeGameStateManager(): void {
    // Get UI elements
    const canvas = this.getCanvas();
    const controlsContainer = document.querySelector('.controls') as HTMLElement;
    
    // Let GameStateManager create its own containers (pass null so it creates them)
    const uiElements: GameUIElements = {
      canvas,
      menuContainer: null as any, // GameStateManager will create this
      gameOverContainer: null as any, // GameStateManager will create this
      controlsContainer
    };

    // Define callbacks for state transitions
    const callbacks: GameStateCallbacks = {
      onStartGame: () => this.startNewGame(),
      onRestartGame: () => this.restartGame(),
      onReturnToMenu: () => this.returnToMenu(),
      onGameOver: (score: GameScore) => this.handleGameOver(score)
    };

    // Create game state manager
    this.gameStateManager = new GameStateManager(callbacks, uiElements);
    
    // Add CSS styles
    this.gameStateManager.addStyles();
  }

  /**
   * Start a new game session
   */
  private startNewGame(): void {
    console.log('Starting new game...');
    
    // Reset game state
    this.frameCount = 0;
    this.jumpCount = 0;
    this.flipCount = 0;
    this.isFlipping = false;
    this.lastAction = 'Game Started';
    
    // Reset player position and give initial forward velocity
    this.player = new Player(100, 200); // Start player at a more visible position
    this.player.velocity.x = 150; // Give the player initial forward momentum
    
    // Recreate physics engine and player controller
    this.physicsEngine = new PhysicsEngine();
    this.playerController = new PlayerController(this.player, this.physicsEngine, this.obstacleSystem);
    
    // Start scoring system
    this.scoringSystem.startGame(this.player.position);
    
    // Reset camera to follow player immediately
    const camera = this.renderer.getCamera();
    camera.setPosition(new Vector2(this.player.position.x - 300, this.player.position.y - 50));
    
    // Clear and regenerate terrain
    this.terrainGenerator = new TerrainGenerator({}, this.obstacleSystem, this.collectibleSystem);
    for (let i = 0; i < 5; i++) {
      const segment = this.terrainGenerator.generateSegment(i * 200);
      console.log(`Generated terrain segment ${i}:`, {
        startX: segment.startX,
        endX: segment.endX,
        heightPoints: segment.heightPoints.slice(0, 3) // Show first 3 height points
      });
    }
  }

  /**
   * Restart the current game
   */
  private restartGame(): void {
    console.log('Restarting game...');
    this.startNewGame();
  }

  /**
   * Return to main menu
   */
  private returnToMenu(): void {
    console.log('Returning to menu...');
    // Stop any ongoing game processes
    this.scoringSystem.reset();
  }

  /**
   * Handle game over event
   */
  private handleGameOver(score: GameScore): void {
    console.log('Game over! Final score:', score.totalScore);
    // Additional game over handling can be added here
  }

  /**
   * Check for game over conditions
   */
  private checkGameOverConditions(): void {
    // Temporarily disable crash detection to debug rendering issues
    // TODO: Re-enable crash detection once rendering is working
    
    // Check if player falls too far below terrain (backup condition)
    if (this.player.position.y > 2000) {
      console.log('Game over: Player fell too far');
      const finalScore = this.scoringSystem.endGame();
      this.gameStateManager.endGame(finalScore);
    }
  }

  /**
   * Render gameplay UI elements (score, etc.)
   */
  private renderGameplayUI(): void {
    const currentScore = this.scoringSystem.getCurrentScore();
    const ctx = this.getContext();
    
    // Draw background for UI elements
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(10, 10, 300, 180);
    
    // Set up text rendering
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'left';
    
    // Render current score
    ctx.fillText(`Score: ${currentScore.totalScore}`, 20, 40);
    
    // Render distance
    ctx.font = '18px Arial';
    ctx.fillText(`Distance: ${Math.floor(currentScore.distance)}m`, 20, 70);
    
    // Render flips and coins
    ctx.fillText(`Flips: ${currentScore.flips}`, 20, 95);
    ctx.fillText(`Coins: ${currentScore.coins}`, 20, 120);
    
    // Render multiplier if active
    if (currentScore.multiplier > 1.0) {
      ctx.fillStyle = '#f39c12';
      ctx.font = 'bold 20px Arial';
      ctx.fillText(`${currentScore.multiplier.toFixed(1)}x`, 20, 150);
    }
    
    ctx.restore();
  }

  /**
   * Configure camera for optimal gameplay following
   */
  private configureCameraForGameplay(): void {
    const camera = this.renderer.getCamera();
    camera.updateConfig({
      followSpeed: 5.0,        // Faster following
      offsetX: -300,           // Keep player more to the left to see ahead
      offsetY: -50,            // Keep player slightly above center
      smoothing: 0.8,          // Much more responsive camera
    });
  }

  /**
   * Render a simple player indicator for debugging
   */
  private renderSimplePlayer(): void {
    const ctx = this.getContext();
    const camera = this.renderer.getCamera();
    const screenPos = camera.worldToScreen(this.player.position);
    
    ctx.save();
    
    // Draw a bright red circle for the player
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.arc(screenPos.x, screenPos.y, 10, 0, 2 * Math.PI);
    ctx.fill();
    
    // Draw player velocity as a line
    ctx.strokeStyle = '#ffff00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(screenPos.x, screenPos.y);
    ctx.lineTo(screenPos.x + this.player.velocity.x * 0.1, screenPos.y + this.player.velocity.y * 0.1);
    ctx.stroke();
    
    ctx.restore();
  }

  /**
   * Render simple UI elements
   */
  private renderSimpleUI(ctx: CanvasRenderingContext2D): void {
    const currentScore = this.scoringSystem.getCurrentScore();
    
    // Draw UI background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(10, 10, 300, 120);
    
    // Draw UI text
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'left';
    
    ctx.fillText(`Score: ${currentScore.totalScore}`, 20, 35);
    ctx.fillText(`Distance: ${Math.floor(currentScore.distance)}m`, 20, 60);
    ctx.fillText(`Jumps: ${this.jumpCount}`, 20, 85);
    ctx.fillText(`Speed: ${Math.round(this.player.velocity.x)}`, 20, 110);
    
    // Draw instructions
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.font = '16px Arial';
    ctx.fillText('Press SPACE to jump!', ctx.canvas.width - 200, 30);
  }

  /**
   * Check if position is in a cliff gap (no ground)
   */
  private isInCliffGap(x: number): boolean {
    const cliffSpacing = 400; // Every 400 pixels
    const cliffWidth = 60;    // 60 pixels wide gap (twice the original 30)
    const cliffPosition = Math.floor(x / cliffSpacing) * cliffSpacing;
    const distanceFromCliff = x - cliffPosition;
    
    // Check if this section has a cliff (every 4th section)
    if (Math.floor(x / cliffSpacing) % 4 === 3) {
      // Check if x is in the gap (60 pixels wide gap at end of section)
      // Gap should be from 340 to 400 (last 60 pixels)
      if (distanceFromCliff >= cliffSpacing - cliffWidth && distanceFromCliff < cliffSpacing) {
        return true; // This is a gap - no ground!
      }
    }
    return false;
  }

  /**
   * Get terrain height at a specific X position
   */
  private getTerrainHeight(x: number): number {
    // Start high and go progressively downhill
    const startHeight = 200;
    const overallDownwardSlope = x * 0.2; // Main downhill progression
    
    // Create smooth base terrain
    let height = startHeight + overallDownwardSlope;
    
    // Add gentle rolling hills (always downward trending)
    const gentleSlopes = Math.sin(x * 0.003) * 30;
    height += gentleSlopes;
    
    // Add small variations for natural look
    const microVariations = Math.sin(x * 0.01) * 10;
    height += microVariations;
    
    // Add cliff drops (after the gap)
    const cliffSpacing = 400;
    const cliffPosition = Math.floor(x / cliffSpacing) * cliffSpacing;
    const distanceFromCliff = x - cliffPosition;
    
    // Create cliff every few sections
    if (Math.floor(x / cliffSpacing) % 4 === 3) {
      if (distanceFromCliff >= cliffSpacing - 40) {
        // After cliff gap - much lower level
        height += 600;
      }
    }
    
    return height;
  }

  /**
   * Draw a continuous segment of terrain (no gaps)
   */
  private drawTerrainSegment(ctx: CanvasRenderingContext2D, startX: number, endX: number, cameraX: number, cameraY: number, step: number): void {
    if (startX >= endX) return;
    
    // Draw terrain fill
    ctx.fillStyle = '#8B4513'; // Brown terrain
    ctx.beginPath();
    ctx.moveTo(startX - cameraX, ctx.canvas.height);
    
    for (let x = startX; x <= endX; x += step) {
      if (!this.isInCliffGap(x)) {
        const height = this.getTerrainHeight(x);
        ctx.lineTo(x - cameraX, height - cameraY);
      }
    }
    
    ctx.lineTo(endX - cameraX, ctx.canvas.height);
    ctx.closePath();
    ctx.fill();
    
    // Draw terrain outline
    ctx.strokeStyle = '#654321'; // Darker brown outline
    ctx.lineWidth = 3;
    ctx.beginPath();
    
    let firstPoint = true;
    for (let x = startX; x <= endX; x += step) {
      if (!this.isInCliffGap(x)) {
        const height = this.getTerrainHeight(x);
        if (firstPoint) {
          ctx.moveTo(x - cameraX, height - cameraY);
          firstPoint = false;
        } else {
          ctx.lineTo(x - cameraX, height - cameraY);
        }
      }
    }
    
    ctx.stroke();
  }

  /**
   * Render the terrain with hills and slopes
   */
  private renderTerrain(ctx: CanvasRenderingContext2D, cameraX: number, cameraY: number): void {
    const startX = cameraX - 100;
    const endX = cameraX + ctx.canvas.width + 100;
    const step = 5; // Resolution of terrain
    
    // Draw terrain in segments, skipping cliff gaps
    ctx.fillStyle = '#8B4513'; // Brown terrain
    ctx.strokeStyle = '#654321'; // Darker brown outline
    ctx.lineWidth = 3;
    
    let currentSegmentStart = startX;
    let inGap = false;
    
    for (let x = startX; x <= endX; x += step) {
      const isGap = this.isInCliffGap(x);
      
      if (!inGap && isGap) {
        // Starting a gap - draw the segment up to here
        this.drawTerrainSegment(ctx, currentSegmentStart, x, cameraX, cameraY, step);
        inGap = true;
      } else if (inGap && !isGap) {
        // Ending a gap - start new segment
        currentSegmentStart = x;
        inGap = false;
      }
    }
    
    // Draw final segment if not in gap
    if (!inGap) {
      this.drawTerrainSegment(ctx, currentSegmentStart, endX, cameraX, cameraY, step);
    }
    
    // Add visual indicators for cliffs (danger zones)
    ctx.strokeStyle = '#ff0000'; // Red warning for cliffs
    ctx.lineWidth = 3;
    for (let x = startX; x <= endX; x += 10) {
      const height = this.getTerrainHeight(x);
      const nextHeight = this.getTerrainHeight(x + 60); // Check further ahead for bigger cliffs
      
      // If there's a sudden drop (cliff)
      if (nextHeight - height > 400) { // Updated threshold for deeper cliffs
        // Draw bigger warning markers before cliff
        ctx.beginPath();
        ctx.moveTo(x - cameraX, height - cameraY - 30);
        ctx.lineTo(x - cameraX, height - cameraY - 10);
        ctx.stroke();
        
        // Add additional warning markers
        ctx.beginPath();
        ctx.moveTo(x - cameraX - 5, height - cameraY - 25);
        ctx.lineTo(x - cameraX + 5, height - cameraY - 15);
        ctx.stroke();
      }
    }
    
    // Add some snow caps on high points
    ctx.fillStyle = '#FFFFFF';
    for (let x = startX; x <= endX; x += 20) {
      const height = this.getTerrainHeight(x);
      const prevHeight = this.getTerrainHeight(x - 20);
      const nextHeight = this.getTerrainHeight(x + 20);
      
      // If this is a peak (higher than neighbors) and not too low
      if (height < prevHeight && height < nextHeight && height < startX * 0.2 + 300) {
        ctx.beginPath();
        ctx.arc(x - cameraX, height - cameraY - 5, 8, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  }

}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
  if (!canvas) {
    console.error('Canvas element not found');
    return;
  }

  try {
    const game = new SkiGame(canvas);
    
    // Handle window resize
    window.addEventListener('resize', () => {
      game.resize();
    });
    
    // Start the game
    game.start();
    
    console.log('Downhill Ski Game initialized successfully!');
  } catch (error) {
    console.error('Failed to initialize game:', error);
  }
});
