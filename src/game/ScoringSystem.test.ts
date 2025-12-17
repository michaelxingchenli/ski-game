import { ScoringSystem, ScoringSystemConfig, GameScore, HighScoreEntry } from './ScoringSystem';
import { Player } from './Player';
import { Vector2 } from '../utils/Vector2';

// Mock localStorage
const localStorageMock = (() => {
  let store: { [key: string]: string } = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => { store[key] = value; },
    removeItem: (key: string) => { delete store[key]; },
    clear: () => { store = {}; }
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

describe('ScoringSystem', () => {
  let scoringSystem: ScoringSystem;
  let player: Player;

  beforeEach(() => {
    scoringSystem = new ScoringSystem();
    player = new Player(0, 0);
    localStorageMock.clear();
  });

  describe('Initialization', () => {
    it('should initialize with default configuration', () => {
      const config = scoringSystem.getConfig();
      expect(config.distancePointsPerUnit).toBe(1);
      expect(config.flipPointsBase).toBe(100);
      expect(config.coinPointsBase).toBe(10);
      expect(config.multiplierEnabled).toBe(true);
      expect(config.maxMultiplier).toBe(5.0);
    });

    it('should initialize with custom configuration', () => {
      const customConfig: Partial<ScoringSystemConfig> = {
        distancePointsPerUnit: 2,
        flipPointsBase: 200,
        coinPointsBase: 20
      };
      const customScoringSystem = new ScoringSystem(customConfig);
      const config = customScoringSystem.getConfig();
      
      expect(config.distancePointsPerUnit).toBe(2);
      expect(config.flipPointsBase).toBe(200);
      expect(config.coinPointsBase).toBe(20);
    });

    it('should start with empty score', () => {
      const score = scoringSystem.getCurrentScore();
      expect(score.distance).toBe(0);
      expect(score.flips).toBe(0);
      expect(score.coins).toBe(0);
      expect(score.totalScore).toBe(0);
      expect(score.multiplier).toBe(1.0);
    });
  });

  describe('Game Session Management', () => {
    it('should start a new game session', () => {
      const startPosition = new Vector2(100, 200);
      scoringSystem.startGame(startPosition);
      
      expect(scoringSystem.getDistance()).toBe(0);
      expect(scoringSystem.getFlips()).toBe(0);
      expect(scoringSystem.getCoins()).toBe(0);
      expect(scoringSystem.getMultiplier()).toBe(1.0);
    });

    it('should end a game session and return final score', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      scoringSystem.recordFlip();
      scoringSystem.recordCoinCollection();
      
      const finalScore = scoringSystem.endGame();
      expect(finalScore.flips).toBe(1);
      expect(finalScore.coins).toBe(1);
      expect(finalScore.totalScore).toBeGreaterThan(0);
    });

    it('should reset scoring system', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      scoringSystem.recordFlip();
      scoringSystem.recordCoinCollection();
      
      scoringSystem.reset();
      
      const score = scoringSystem.getCurrentScore();
      expect(score.distance).toBe(0);
      expect(score.flips).toBe(0);
      expect(score.coins).toBe(0);
      expect(score.totalScore).toBe(0);
    });
  });

  describe('Distance Tracking', () => {
    it('should track distance when player moves forward', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      player.position.set(0, 0);
      
      // Move player forward
      player.position.set(100, 0);
      scoringSystem.update(player, 16);
      
      expect(scoringSystem.getDistance()).toBeCloseTo(100, 1);
    });

    it('should not count backward movement as distance', () => {
      scoringSystem.startGame(new Vector2(100, 0));
      player.position.set(100, 0);
      
      // Move player backward
      player.position.set(50, 0);
      scoringSystem.update(player, 16);
      
      expect(scoringSystem.getDistance()).toBe(0);
    });

    it('should accumulate distance over multiple updates', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      player.position.set(0, 0);
      
      // Move in steps
      player.position.set(50, 0);
      scoringSystem.update(player, 16);
      
      player.position.set(150, 0);
      scoringSystem.update(player, 16);
      
      expect(scoringSystem.getDistance()).toBeCloseTo(150, 1);
    });

    it('should convert distance to points correctly', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      player.position.set(0, 0);
      
      player.position.set(100, 0);
      scoringSystem.update(player, 16);
      
      const score = scoringSystem.getCurrentScore();
      expect(score.breakdown.distancePoints).toBe(100); // 1 point per unit
    });
  });

  describe('Flip Scoring', () => {
    it('should record flip and award points', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      
      scoringSystem.recordFlip();
      
      expect(scoringSystem.getFlips()).toBe(1);
      const score = scoringSystem.getCurrentScore();
      expect(score.breakdown.flipPoints).toBe(100); // Base flip points
    });

    it('should accumulate multiple flips', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      
      scoringSystem.recordFlip();
      scoringSystem.recordFlip();
      scoringSystem.recordFlip();
      
      expect(scoringSystem.getFlips()).toBe(3);
      const score = scoringSystem.getCurrentScore();
      expect(score.breakdown.flipPoints).toBe(300);
    });

    it('should boost multiplier on successful flip', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      const initialMultiplier = scoringSystem.getMultiplier();
      
      scoringSystem.recordFlip();
      
      expect(scoringSystem.getMultiplier()).toBeGreaterThan(initialMultiplier);
    });

    it('should not record flips when game is not active', () => {
      scoringSystem.recordFlip(); // Game not started
      
      expect(scoringSystem.getFlips()).toBe(0);
    });
  });

  describe('Coin Collection Scoring', () => {
    it('should record coin collection and award points', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      
      scoringSystem.recordCoinCollection();
      
      expect(scoringSystem.getCoins()).toBe(1);
      const score = scoringSystem.getCurrentScore();
      expect(score.breakdown.coinPoints).toBe(10); // Base coin points
    });

    it('should handle custom coin values', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      
      scoringSystem.recordCoinCollection(25);
      
      expect(scoringSystem.getCoins()).toBe(1);
      const score = scoringSystem.getCurrentScore();
      expect(score.breakdown.coinPoints).toBe(10); // Still uses base value from config
    });

    it('should accumulate multiple coin collections', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      
      scoringSystem.recordCoinCollection();
      scoringSystem.recordCoinCollection();
      scoringSystem.recordCoinCollection();
      
      expect(scoringSystem.getCoins()).toBe(3);
      const score = scoringSystem.getCurrentScore();
      expect(score.breakdown.coinPoints).toBe(30);
    });

    it('should boost multiplier on coin collection', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      const initialMultiplier = scoringSystem.getMultiplier();
      
      scoringSystem.recordCoinCollection();
      
      expect(scoringSystem.getMultiplier()).toBeGreaterThan(initialMultiplier);
    });

    it('should not record coins when game is not active', () => {
      scoringSystem.recordCoinCollection(); // Game not started
      
      expect(scoringSystem.getCoins()).toBe(0);
    });
  });

  describe('Score Calculation', () => {
    it('should calculate total score correctly', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      player.position.set(0, 0);
      
      // Add distance
      player.position.set(100, 0);
      scoringSystem.update(player, 16);
      
      // Add flips and coins
      scoringSystem.recordFlip();
      scoringSystem.recordCoinCollection();
      
      const score = scoringSystem.getCurrentScore();
      const expectedBase = 100 + 100 + 10; // distance + flip + coin
      expect(score.breakdown.distancePoints).toBe(100);
      expect(score.breakdown.flipPoints).toBe(100);
      expect(score.breakdown.coinPoints).toBe(10);
      expect(score.totalScore).toBeGreaterThanOrEqual(expectedBase); // May be higher due to multiplier
    });

    it('should apply multiplier to total score', () => {
      const config: Partial<ScoringSystemConfig> = { multiplierEnabled: true };
      const multiplierSystem = new ScoringSystem(config);
      
      multiplierSystem.startGame(new Vector2(0, 0));
      multiplierSystem.recordFlip(); // This boosts multiplier
      
      const score = multiplierSystem.getCurrentScore();
      const baseScore = score.breakdown.flipPoints;
      expect(score.totalScore).toBeGreaterThan(baseScore);
    });

    it('should not apply multiplier when disabled', () => {
      const config: Partial<ScoringSystemConfig> = { multiplierEnabled: false };
      const noMultiplierSystem = new ScoringSystem(config);
      
      noMultiplierSystem.startGame(new Vector2(0, 0));
      noMultiplierSystem.recordFlip();
      
      const score = noMultiplierSystem.getCurrentScore();
      const baseScore = score.breakdown.flipPoints;
      expect(score.totalScore).toBe(baseScore);
    });
  });

  describe('Multiplier System', () => {
    it('should start with multiplier of 1.0', () => {
      expect(scoringSystem.getMultiplier()).toBe(1.0);
    });

    it('should boost multiplier on successful actions', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      
      scoringSystem.recordFlip();
      expect(scoringSystem.getMultiplier()).toBe(1.5); // Base 1.0 + 0.5 boost
      
      scoringSystem.recordCoinCollection();
      expect(scoringSystem.getMultiplier()).toBe(1.7); // Previous + 0.2 boost
    });

    it('should cap multiplier at maximum value', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      
      // Record many flips to exceed max multiplier
      for (let i = 0; i < 20; i++) {
        scoringSystem.recordFlip();
      }
      
      expect(scoringSystem.getMultiplier()).toBeLessThanOrEqual(5.0);
    });

    it('should decay multiplier over time', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      scoringSystem.recordFlip(); // Boost multiplier
      
      const boostedMultiplier = scoringSystem.getMultiplier();
      
      // Simulate time passing without actions
      for (let i = 0; i < 100; i++) {
        scoringSystem.update(player, 100); // 100ms per update, 10 seconds total
      }
      
      expect(scoringSystem.getMultiplier()).toBeLessThan(boostedMultiplier);
      expect(scoringSystem.getMultiplier()).toBeGreaterThanOrEqual(1.0); // Should not go below 1.0
    });
  });

  describe('High Score System', () => {
    it('should start with empty high scores', () => {
      const highScores = scoringSystem.getHighScores();
      expect(highScores).toHaveLength(0);
    });

    it('should save high score when game ends', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      scoringSystem.recordFlip();
      scoringSystem.endGame();
      
      const highScores = scoringSystem.getHighScores();
      expect(highScores).toHaveLength(1);
      expect(highScores[0].score).toBeGreaterThan(0);
    });

    it('should sort high scores in descending order', () => {
      // Create multiple scores
      for (let i = 1; i <= 3; i++) {
        const system = new ScoringSystem();
        system.startGame(new Vector2(0, 0));
        
        // Create different scores
        for (let j = 0; j < i; j++) {
          system.recordFlip();
        }
        
        system.endGame();
      }
      
      const highScores = scoringSystem.getHighScores();
      expect(highScores.length).toBeGreaterThan(1);
      
      for (let i = 1; i < highScores.length; i++) {
        expect(highScores[i - 1].score).toBeGreaterThanOrEqual(highScores[i].score);
      }
    });

    it('should limit number of high scores stored', () => {
      const config: Partial<ScoringSystemConfig> = { maxHighScores: 3 };
      const limitedSystem = new ScoringSystem(config);
      
      // Create more scores than the limit
      for (let i = 1; i <= 5; i++) {
        const system = new ScoringSystem(config);
        system.startGame(new Vector2(0, 0));
        system.recordFlip();
        system.endGame();
      }
      
      const highScores = limitedSystem.getHighScores();
      expect(highScores.length).toBeLessThanOrEqual(3);
    });

    it('should identify if current score is a high score', () => {
      // Set up existing high score
      scoringSystem.startGame(new Vector2(0, 0));
      scoringSystem.recordFlip();
      scoringSystem.endGame();
      
      // Test with higher score
      const newSystem = new ScoringSystem();
      newSystem.startGame(new Vector2(0, 0));
      newSystem.recordFlip();
      newSystem.recordFlip(); // Higher score
      
      expect(newSystem.isHighScore()).toBe(true);
    });

    it('should get best score correctly', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      scoringSystem.recordFlip();
      scoringSystem.recordFlip();
      const finalScore = scoringSystem.endGame();
      
      expect(scoringSystem.getBestScore()).toBe(finalScore.totalScore);
    });

    it('should clear high scores', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      scoringSystem.recordFlip();
      scoringSystem.endGame();
      
      expect(scoringSystem.getHighScores()).toHaveLength(1);
      
      scoringSystem.clearHighScores();
      expect(scoringSystem.getHighScores()).toHaveLength(0);
    });

    it('should handle localStorage errors gracefully', () => {
      // Mock localStorage to throw error
      const originalSetItem = localStorageMock.setItem;
      localStorageMock.setItem = () => { throw new Error('Storage full'); };
      
      scoringSystem.startGame(new Vector2(0, 0));
      scoringSystem.recordFlip();
      
      // Should not throw error
      expect(() => scoringSystem.endGame()).not.toThrow();
      
      // Restore original method
      localStorageMock.setItem = originalSetItem;
    });
  });

  describe('Configuration Updates', () => {
    it('should update configuration', () => {
      const newConfig: Partial<ScoringSystemConfig> = {
        distancePointsPerUnit: 2,
        flipPointsBase: 200
      };
      
      scoringSystem.updateConfig(newConfig);
      const config = scoringSystem.getConfig();
      
      expect(config.distancePointsPerUnit).toBe(2);
      expect(config.flipPointsBase).toBe(200);
      expect(config.coinPointsBase).toBe(10); // Should remain unchanged
    });

    it('should apply new configuration to scoring', () => {
      scoringSystem.updateConfig({ flipPointsBase: 200 });
      
      scoringSystem.startGame(new Vector2(0, 0));
      scoringSystem.recordFlip();
      
      const score = scoringSystem.getCurrentScore();
      expect(score.breakdown.flipPoints).toBe(200);
    });
  });

  describe('Edge Cases', () => {
    it('should handle update when game is not active', () => {
      player.position.set(100, 0);
      
      expect(() => scoringSystem.update(player, 16)).not.toThrow();
      expect(scoringSystem.getDistance()).toBe(0);
    });

    it('should handle zero delta time', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      
      expect(() => scoringSystem.update(player, 0)).not.toThrow();
    });

    it('should handle negative delta time', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      
      expect(() => scoringSystem.update(player, -16)).not.toThrow();
    });

    it('should handle player at same position', () => {
      scoringSystem.startGame(new Vector2(0, 0));
      player.position.set(0, 0);
      
      scoringSystem.update(player, 16);
      scoringSystem.update(player, 16);
      
      expect(scoringSystem.getDistance()).toBe(0);
    });
  });
});
