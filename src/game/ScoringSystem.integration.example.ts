/**
 * Integration example showing how ScoringSystem works with other game systems
 * This file demonstrates the proper usage patterns for the scoring system
 */

import { ScoringSystem } from './ScoringSystem';
import { Player, PlayerState } from './Player';
import { PlayerController } from './PlayerController';
import { CollectibleSystem } from './CollectibleSystem';
import { PhysicsEngine } from '../engine/PhysicsEngine';
import { Vector2 } from '../utils/Vector2';

/**
 * Example game loop integration showing how scoring system coordinates with other systems
 */
export class GameIntegrationExample {
  private scoringSystem: ScoringSystem;
  private player: Player;
  private playerController: PlayerController;
  private collectibleSystem: CollectibleSystem;
  private physicsEngine: PhysicsEngine;
  private gameActive: boolean = false;

  constructor() {
    // Initialize systems
    this.scoringSystem = new ScoringSystem({
      distancePointsPerUnit: 1,
      flipPointsBase: 100,
      coinPointsBase: 10,
      multiplierEnabled: true,
      maxMultiplier: 5.0
    });

    this.player = new Player(0, 0);
    this.physicsEngine = new PhysicsEngine();
    this.playerController = new PlayerController(this.player, this.physicsEngine);
    this.collectibleSystem = new CollectibleSystem();
  }

  /**
   * Start a new game session
   */
  public startGame(): void {
    this.gameActive = true;
    
    // Reset all systems
    this.player.reset();
    this.scoringSystem.startGame(this.player.position);
    this.collectibleSystem.clear();
    
    console.log('Game started! Current score:', this.scoringSystem.getCurrentScore());
  }

  /**
   * Main game update loop
   */
  public update(deltaTime: number): void {
    if (!this.gameActive) {
      return;
    }

    // Update player controller (handles physics, state transitions)
    this.playerController.update(deltaTime);

    // Update collectible system (magnetism, etc.)
    this.collectibleSystem.update(this.player, deltaTime);

    // Check for coin collections
    const collectedCoins = this.collectibleSystem.checkCollections(this.player);
    collectedCoins.forEach(coin => {
      this.scoringSystem.recordCoinCollection(coin.value);
      console.log(`Coin collected! Value: ${coin.value}, Total coins: ${this.scoringSystem.getCoins()}`);
    });

    // Check for successful flips
    if (this.checkForSuccessfulFlip()) {
      this.scoringSystem.recordFlip();
      console.log(`Flip completed! Total flips: ${this.scoringSystem.getFlips()}`);
    }

    // Update scoring system (distance tracking, multiplier decay)
    this.scoringSystem.update(this.player, deltaTime);

    // Check for game over conditions
    if (this.playerController.isCrashed()) {
      this.endGame();
    }
  }

  /**
   * End the current game session
   */
  public endGame(): void {
    if (!this.gameActive) {
      return;
    }

    this.gameActive = false;
    const finalScore = this.scoringSystem.endGame();
    
    console.log('Game Over!');
    console.log('Final Score Breakdown:');
    console.log(`  Distance: ${finalScore.distance.toFixed(1)} units (${finalScore.breakdown.distancePoints} points)`);
    console.log(`  Flips: ${finalScore.flips} (${finalScore.breakdown.flipPoints} points)`);
    console.log(`  Coins: ${finalScore.coins} (${finalScore.breakdown.coinPoints} points)`);
    console.log(`  Multiplier: ${finalScore.multiplier.toFixed(2)}x`);
    console.log(`  Total Score: ${finalScore.totalScore}`);
    
    if (this.scoringSystem.isHighScore()) {
      console.log('🎉 New High Score!');
    }
    
    console.log(`Best Score: ${this.scoringSystem.getBestScore()}`);
  }

  /**
   * Handle jump input from player
   */
  public handleJump(): void {
    if (this.gameActive) {
      this.playerController.handleJumpInput();
    }
  }

  /**
   * Handle flip input from player
   */
  public handleFlipStart(): void {
    if (this.gameActive) {
      this.playerController.handleFlipStart();
    }
  }

  /**
   * Get current game statistics for UI display
   */
  public getGameStats(): {
    score: number;
    distance: number;
    flips: number;
    coins: number;
    multiplier: number;
    isHighScore: boolean;
  } {
    const currentScore = this.scoringSystem.getCurrentScore();
    return {
      score: currentScore.totalScore,
      distance: currentScore.distance,
      flips: currentScore.flips,
      coins: currentScore.coins,
      multiplier: currentScore.multiplier,
      isHighScore: this.scoringSystem.isHighScore()
    };
  }

  /**
   * Check if player just completed a successful flip
   * In a real implementation, this would be triggered by PlayerController events
   */
  private checkForSuccessfulFlip(): boolean {
    // This is a simplified check - in reality, you'd listen for flip completion events
    // from the PlayerController or track flip state changes
    return false; // Placeholder implementation
  }

  /**
   * Simulate a game session for demonstration
   */
  public simulateGameSession(): void {
    console.log('=== Simulating Game Session ===');
    
    this.startGame();
    
    // Simulate player movement and actions
    for (let i = 0; i < 100; i++) {
      // Move player forward
      this.player.position.x += 5;
      
      // Occasionally perform flips
      if (i % 20 === 0) {
        this.scoringSystem.recordFlip();
      }
      
      // Occasionally collect coins
      if (i % 15 === 0) {
        this.scoringSystem.recordCoinCollection();
      }
      
      // Update systems
      this.update(16); // 16ms = ~60 FPS
    }
    
    this.endGame();
    console.log('=== Simulation Complete ===\n');
  }

  /**
   * Demonstrate high score system
   */
  public demonstrateHighScores(): void {
    console.log('=== High Score System Demo ===');
    
    // Clear existing high scores
    this.scoringSystem.clearHighScores();
    
    // Create several game sessions with different scores
    const sessionConfigs = [
      { flips: 2, coins: 5, distance: 500 },
      { flips: 5, coins: 8, distance: 800 },
      { flips: 1, coins: 3, distance: 300 },
      { flips: 8, coins: 12, distance: 1200 },
      { flips: 3, coins: 6, distance: 600 }
    ];

    sessionConfigs.forEach((config, index) => {
      console.log(`\nSession ${index + 1}:`);
      
      this.startGame();
      
      // Simulate the session
      this.player.position.x = config.distance;
      for (let i = 0; i < config.flips; i++) {
        this.scoringSystem.recordFlip();
      }
      for (let i = 0; i < config.coins; i++) {
        this.scoringSystem.recordCoinCollection();
      }
      this.scoringSystem.update(this.player, 16);
      
      const finalScore = this.endGame();
      console.log(`Score: ${finalScore.totalScore}`);
    });
    
    // Display final high scores
    console.log('\n=== Final High Scores ===');
    const highScores = this.scoringSystem.getHighScores();
    highScores.forEach((entry, index) => {
      console.log(`${index + 1}. ${entry.score} points (${entry.distance.toFixed(0)}m, ${entry.flips} flips, ${entry.coins} coins)`);
    });
    
    console.log('=== High Score Demo Complete ===\n');
  }
}

// Example usage:
if (require.main === module) {
  const example = new GameIntegrationExample();
  
  // Run demonstrations
  example.simulateGameSession();
  example.demonstrateHighScores();
}
