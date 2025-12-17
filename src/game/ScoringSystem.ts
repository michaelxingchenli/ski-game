import { Vector2 } from '../utils/Vector2';
import { Player } from './Player';

/**
 * Score breakdown interface for detailed score display
 */
export interface ScoreBreakdown {
  distancePoints: number;
  flipPoints: number;
  coinPoints: number;
  totalScore: number;
}

/**
 * Game score data structure
 */
export interface GameScore {
  distance: number;
  flips: number;
  coins: number;
  totalScore: number;
  multiplier: number;
  breakdown: ScoreBreakdown;
}

/**
 * High score entry for leaderboard
 */
export interface HighScoreEntry {
  score: number;
  distance: number;
  flips: number;
  coins: number;
  date: string;
  breakdown: ScoreBreakdown;
}

/**
 * Configuration for scoring system behavior
 */
export interface ScoringSystemConfig {
  distancePointsPerUnit: number;
  flipPointsBase: number;
  coinPointsBase: number;
  multiplierEnabled: boolean;
  maxMultiplier: number;
  multiplierDecayRate: number;
  highScoreStorageKey: string;
  maxHighScores: number;
}

/**
 * System for tracking and calculating player performance scores
 */
export class ScoringSystem {
  private config: ScoringSystemConfig;
  private currentScore: GameScore;
  private lastPlayerPosition: Vector2;
  private totalDistanceTraveled: number = 0;
  private flipCount: number = 0;
  private coinCount: number = 0;
  private currentMultiplier: number = 1.0;
  private multiplierTimer: number = 0;
  private multiplierDuration: number = 5000; // 5 seconds
  private isGameActive: boolean = false;

  constructor(config: Partial<ScoringSystemConfig> = {}) {
    this.config = {
      distancePointsPerUnit: 1, // 1 point per unit of distance
      flipPointsBase: 100, // Base points for successful flip
      coinPointsBase: 10, // Base points per coin
      multiplierEnabled: true,
      maxMultiplier: 5.0,
      multiplierDecayRate: 0.1, // Multiplier decay per second
      highScoreStorageKey: 'downhill_ski_high_scores',
      maxHighScores: 10,
      ...config
    };

    this.currentScore = this.createEmptyScore();
    this.lastPlayerPosition = new Vector2(0, 0);
  }

  /**
   * Start a new game session and reset scoring
   */
  public startGame(playerStartPosition: Vector2): void {
    this.isGameActive = true;
    this.totalDistanceTraveled = 0;
    this.flipCount = 0;
    this.coinCount = 0;
    this.currentMultiplier = 1.0;
    this.multiplierTimer = 0;
    this.lastPlayerPosition = playerStartPosition.clone();
    this.currentScore = this.createEmptyScore();
  }

  /**
   * End the current game session
   */
  public endGame(): GameScore {
    this.isGameActive = false;
    this.calculateFinalScore();
    this.saveHighScore();
    return this.getCurrentScore();
  }

  /**
   * Update scoring system with player movement and time
   */
  public update(player: Player, deltaTime: number): void {
    if (!this.isGameActive) {
      return;
    }

    // Track distance traveled
    this.updateDistanceTracking(player);

    // Update multiplier decay
    if (this.config.multiplierEnabled) {
      this.updateMultiplier(deltaTime);
    }

    // Recalculate current score
    this.calculateCurrentScore();
  }

  /**
   * Record a successful flip completion
   */
  public recordFlip(): void {
    if (!this.isGameActive) {
      return;
    }

    this.flipCount++;
    
    // Boost multiplier for successful flip
    if (this.config.multiplierEnabled) {
      this.boostMultiplier(0.5); // Add 0.5 to multiplier
      this.resetMultiplierTimer();
    }

    this.calculateCurrentScore();
  }

  /**
   * Record coin collection
   */
  public recordCoinCollection(coinValue: number = 10): void {
    if (!this.isGameActive) {
      return;
    }

    this.coinCount++;
    
    // Boost multiplier for coin collection
    if (this.config.multiplierEnabled) {
      this.boostMultiplier(0.2); // Add 0.2 to multiplier
      this.resetMultiplierTimer();
    }

    this.calculateCurrentScore();
  }

  /**
   * Get the current score
   */
  public getCurrentScore(): GameScore {
    return { ...this.currentScore };
  }

  /**
   * Get current distance traveled
   */
  public getDistance(): number {
    return this.totalDistanceTraveled;
  }

  /**
   * Get current flip count
   */
  public getFlips(): number {
    return this.flipCount;
  }

  /**
   * Get current coin count
   */
  public getCoins(): number {
    return this.coinCount;
  }

  /**
   * Get current multiplier
   */
  public getMultiplier(): number {
    return this.currentMultiplier;
  }

  /**
   * Get high scores from localStorage
   */
  public getHighScores(): HighScoreEntry[] {
    try {
      const stored = localStorage.getItem(this.config.highScoreStorageKey);
      if (stored) {
        const scores = JSON.parse(stored) as HighScoreEntry[];
        return scores.sort((a, b) => b.score - a.score);
      }
    } catch (error) {
      console.warn('Failed to load high scores:', error);
    }
    return [];
  }

  /**
   * Check if current score is a high score
   */
  public isHighScore(): boolean {
    const highScores = this.getHighScores();
    if (highScores.length < this.config.maxHighScores) {
      return true;
    }
    return this.currentScore.totalScore > highScores[highScores.length - 1].score;
  }

  /**
   * Get the current high score (best score)
   */
  public getBestScore(): number {
    const highScores = this.getHighScores();
    return highScores.length > 0 ? highScores[0].score : 0;
  }

  /**
   * Clear all high scores
   */
  public clearHighScores(): void {
    try {
      localStorage.removeItem(this.config.highScoreStorageKey);
    } catch (error) {
      console.warn('Failed to clear high scores:', error);
    }
  }

  /**
   * Update configuration
   */
  public updateConfig(newConfig: Partial<ScoringSystemConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Get current configuration
   */
  public getConfig(): ScoringSystemConfig {
    return { ...this.config };
  }

  /**
   * Reset the scoring system
   */
  public reset(): void {
    this.isGameActive = false;
    this.totalDistanceTraveled = 0;
    this.flipCount = 0;
    this.coinCount = 0;
    this.currentMultiplier = 1.0;
    this.multiplierTimer = 0;
    this.currentScore = this.createEmptyScore();
    this.lastPlayerPosition = new Vector2(0, 0);
  }

  /**
   * Create an empty score object
   */
  private createEmptyScore(): GameScore {
    return {
      distance: 0,
      flips: 0,
      coins: 0,
      totalScore: 0,
      multiplier: 1.0,
      breakdown: {
        distancePoints: 0,
        flipPoints: 0,
        coinPoints: 0,
        totalScore: 0
      }
    };
  }

  /**
   * Update distance tracking based on player movement
   */
  private updateDistanceTracking(player: Player): void {
    const currentPosition = player.position;
    const distanceMoved = currentPosition.distanceTo(this.lastPlayerPosition);
    
    // Only count forward movement (positive X direction)
    if (currentPosition.x > this.lastPlayerPosition.x) {
      this.totalDistanceTraveled += distanceMoved;
    }
    
    this.lastPlayerPosition = currentPosition.clone();
  }

  /**
   * Update multiplier with decay over time
   */
  private updateMultiplier(deltaTime: number): void {
    this.multiplierTimer += deltaTime;
    
    // Decay multiplier if no recent actions
    if (this.multiplierTimer > this.multiplierDuration) {
      const decayAmount = this.config.multiplierDecayRate * (deltaTime / 1000);
      this.currentMultiplier = Math.max(1.0, this.currentMultiplier - decayAmount);
    }
  }

  /**
   * Boost the current multiplier
   */
  private boostMultiplier(amount: number): void {
    this.currentMultiplier = Math.min(
      this.config.maxMultiplier,
      this.currentMultiplier + amount
    );
  }

  /**
   * Reset the multiplier timer to prevent decay
   */
  private resetMultiplierTimer(): void {
    this.multiplierTimer = 0;
  }

  /**
   * Calculate the current score based on all metrics
   */
  private calculateCurrentScore(): void {
    const distancePoints = Math.floor(this.totalDistanceTraveled * this.config.distancePointsPerUnit);
    const flipPoints = this.flipCount * this.config.flipPointsBase;
    const coinPoints = this.coinCount * this.config.coinPointsBase;
    
    const baseScore = distancePoints + flipPoints + coinPoints;
    const totalScore = this.config.multiplierEnabled 
      ? Math.floor(baseScore * this.currentMultiplier)
      : baseScore;

    this.currentScore = {
      distance: this.totalDistanceTraveled,
      flips: this.flipCount,
      coins: this.coinCount,
      totalScore,
      multiplier: this.currentMultiplier,
      breakdown: {
        distancePoints,
        flipPoints,
        coinPoints,
        totalScore
      }
    };
  }

  /**
   * Calculate final score at game end
   */
  private calculateFinalScore(): void {
    this.calculateCurrentScore();
    // Final score is already calculated in calculateCurrentScore
  }

  /**
   * Save the current score as a high score if it qualifies
   */
  private saveHighScore(): void {
    if (!this.isHighScore()) {
      return;
    }

    try {
      const highScores = this.getHighScores();
      const newEntry: HighScoreEntry = {
        score: this.currentScore.totalScore,
        distance: this.currentScore.distance,
        flips: this.currentScore.flips,
        coins: this.currentScore.coins,
        date: new Date().toISOString(),
        breakdown: { ...this.currentScore.breakdown }
      };

      highScores.push(newEntry);
      highScores.sort((a, b) => b.score - a.score);
      
      // Keep only the top scores
      const trimmedScores = highScores.slice(0, this.config.maxHighScores);
      
      localStorage.setItem(
        this.config.highScoreStorageKey,
        JSON.stringify(trimmedScores)
      );
    } catch (error) {
      console.warn('Failed to save high score:', error);
    }
  }
}
