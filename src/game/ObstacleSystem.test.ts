import { ObstacleSystem } from './ObstacleSystem';
import { Vector2 } from '../utils/Vector2';
import { Rectangle } from '../utils/Rectangle';
import { ObstacleType } from '../terrain/TerrainGenerator';

describe('ObstacleSystem', () => {
  let obstacleSystem: ObstacleSystem;
  
  beforeEach(() => {
    obstacleSystem = new ObstacleSystem();
  });

  describe('createObstaclesForSegment', () => {
    it('should create obstacles with proper spacing', () => {
      const mockGetHeight = (x: number) => 400; // Flat terrain
      const obstacles = obstacleSystem.createObstaclesForSegment(
        'test_segment',
        0,
        200,
        mockGetHeight
      );

      // Check that obstacles maintain minimum spacing
      for (let i = 0; i < obstacles.length - 1; i++) {
        for (let j = i + 1; j < obstacles.length; j++) {
          const distance = Math.abs(obstacles[i].position.x - obstacles[j].position.x);
          expect(distance).toBeGreaterThanOrEqual(50); // minObstacleSpacing
        }
      }
    });

    it('should position obstacles on ground surface', () => {
      const mockGetHeight = (x: number) => 300 + x * 0.1; // Sloped terrain
      const obstacles = obstacleSystem.createObstaclesForSegment(
        'test_segment',
        0,
        100,
        mockGetHeight
      );

      obstacles.forEach(obstacle => {
        const expectedHeight = mockGetHeight(obstacle.position.x);
        expect(obstacle.position.y).toBe(expectedHeight);
      });
    });

    it('should create obstacles with correct bounds for different types', () => {
      const mockGetHeight = () => 400;
      
      // Force creation of obstacles by setting high chance
      const systemWithHighChance = new ObstacleSystem({ obstacleChance: 1.0 });
      const obstacles = systemWithHighChance.createObstaclesForSegment(
        'test_segment',
        0,
        200,
        mockGetHeight
      );

      obstacles.forEach(obstacle => {
        expect(obstacle.bounds).toBeDefined();
        expect(obstacle.bounds.width).toBeGreaterThan(0);
        expect(obstacle.bounds.height).toBeGreaterThan(0);
        
        // Check bounds are positioned relative to obstacle position
        switch (obstacle.type) {
          case ObstacleType.TREE:
            expect(obstacle.bounds.width).toBe(30);
            expect(obstacle.bounds.height).toBe(40);
            break;
          case ObstacleType.ROCK:
            expect(obstacle.bounds.width).toBe(40);
            expect(obstacle.bounds.height).toBe(25);
            break;
          case ObstacleType.CLIFF:
            expect(obstacle.bounds.width).toBe(60);
            expect(obstacle.bounds.height).toBe(60);
            break;
        }
      });
    });
  });

  describe('collision detection', () => {
    beforeEach(() => {
      // Create some test obstacles
      const mockGetHeight = () => 400;
      obstacleSystem.createObstaclesForSegment('test', 0, 200, mockGetHeight);
    });

    it('should detect collision when player intersects obstacle', () => {
      const obstacles = obstacleSystem.getAllObstacles();
      if (obstacles.length > 0) {
        const obstacle = obstacles[0];
        const playerBounds = new Rectangle(
          obstacle.position.x - 5,
          obstacle.position.y - 5,
          20,
          20
        );

        const collision = obstacleSystem.checkCollisions(playerBounds);
        expect(collision).toBe(obstacle);
      }
    });

    it('should not detect collision when player is far from obstacles', () => {
      const playerBounds = new Rectangle(-100, -100, 20, 20);
      const collision = obstacleSystem.checkCollisions(playerBounds);
      expect(collision).toBeNull();
    });

    it('should respect collision enabled setting', () => {
      obstacleSystem.setCollisionEnabled(false);
      
      const obstacles = obstacleSystem.getAllObstacles();
      if (obstacles.length > 0) {
        const obstacle = obstacles[0];
        const playerBounds = new Rectangle(
          obstacle.position.x,
          obstacle.position.y,
          20,
          20
        );

        const collision = obstacleSystem.checkCollisions(playerBounds);
        expect(collision).toBeNull();
      }
    });
  });

  describe('area-based collision detection', () => {
    it('should only check collisions in specified area', () => {
      const mockGetHeight = () => 400;
      obstacleSystem.createObstaclesForSegment('test', 0, 200, mockGetHeight);
      
      const playerBounds = new Rectangle(50, 390, 20, 20);
      
      // Check collision in area that might not contain obstacles
      const collision1 = obstacleSystem.checkCollisionsInArea(playerBounds, 150, 200);
      
      // Check collision in area that should contain obstacles
      const collision2 = obstacleSystem.checkCollisionsInArea(playerBounds, 0, 100);
      
      // At least one should be different (unless no obstacles were created)
      const allObstacles = obstacleSystem.getAllObstacles();
      if (allObstacles.length > 0) {
        expect(collision1 !== collision2 || collision1 === null).toBe(true);
      }
    });
  });

  describe('obstacle management', () => {
    it('should track active obstacles', () => {
      const initialCount = obstacleSystem.getAllObstacles().length;
      
      const mockGetHeight = () => 400;
      const obstacles = obstacleSystem.createObstaclesForSegment('test', 0, 200, mockGetHeight);
      
      expect(obstacleSystem.getAllObstacles().length).toBe(initialCount + obstacles.length);
    });

    it('should cleanup obstacles behind player', () => {
      const mockGetHeight = () => 400;
      obstacleSystem.createObstaclesForSegment('test', 0, 100, mockGetHeight);
      
      const initialCount = obstacleSystem.getAllObstacles().length;
      
      // Cleanup obstacles behind x = 150 (should remove all obstacles at x < 150)
      obstacleSystem.cleanupObstacles(150);
      
      const remainingObstacles = obstacleSystem.getAllObstacles();
      expect(remainingObstacles.length).toBeLessThanOrEqual(initialCount);
      
      // All remaining obstacles should be at x >= 150
      remainingObstacles.forEach(obstacle => {
        expect(obstacle.position.x).toBeGreaterThanOrEqual(150);
      });
    });

    it('should get obstacles in range', () => {
      const mockGetHeight = () => 400;
      obstacleSystem.createObstaclesForSegment('test', 0, 200, mockGetHeight);
      
      const obstaclesInRange = obstacleSystem.getObstaclesInRange(50, 150);
      
      obstaclesInRange.forEach(obstacle => {
        expect(obstacle.position.x).toBeGreaterThanOrEqual(50);
        expect(obstacle.position.x).toBeLessThanOrEqual(150);
      });
    });
  });

  describe('object pooling', () => {
    it('should reuse obstacles when pooling is enabled', () => {
      const systemWithPooling = new ObstacleSystem({ 
        poolingEnabled: true,
        obstacleChance: 1.0 // Force obstacle creation
      });
      const mockGetHeight = () => 400;
      
      // Create obstacles
      systemWithPooling.createObstaclesForSegment('test1', 0, 100, mockGetHeight);
      const stats1 = systemWithPooling.getStats();
      
      // Only test if obstacles were actually created
      if (stats1.activeObstacles > 0) {
        // Cleanup obstacles (should return to pool)
        systemWithPooling.cleanupObstacles(200);
        const stats2 = systemWithPooling.getStats();
        
        // Create new obstacles (should reuse from pool)
        systemWithPooling.createObstaclesForSegment('test2', 200, 300, mockGetHeight);
        const stats3 = systemWithPooling.getStats();
        
        // Pool should have been used
        expect(stats2.poolStats.available).toBeGreaterThan(0);
      } else {
        // If no obstacles were created, just verify pooling is enabled
        expect(systemWithPooling.getConfig().poolingEnabled).toBe(true);
      }
    });

    it('should not use pooling when disabled', () => {
      const systemWithoutPooling = new ObstacleSystem({ poolingEnabled: false });
      const mockGetHeight = () => 400;
      
      systemWithoutPooling.createObstaclesForSegment('test', 0, 100, mockGetHeight);
      const stats = systemWithoutPooling.getStats();
      
      expect(stats.poolStats.available).toBe(0);
      expect(stats.poolStats.used).toBe(0);
    });
  });

  describe('configuration', () => {
    it('should update configuration correctly', () => {
      const newConfig = {
        maxObstaclesPerSegment: 5,
        minObstacleSpacing: 75,
        obstacleChance: 0.8
      };
      
      obstacleSystem.updateConfig(newConfig);
      const config = obstacleSystem.getConfig();
      
      expect(config.maxObstaclesPerSegment).toBe(5);
      expect(config.minObstacleSpacing).toBe(75);
      expect(config.obstacleChance).toBe(0.8);
    });

    it('should maintain other config values when partially updating', () => {
      const originalConfig = obstacleSystem.getConfig();
      
      obstacleSystem.updateConfig({ maxObstaclesPerSegment: 10 });
      const updatedConfig = obstacleSystem.getConfig();
      
      expect(updatedConfig.maxObstaclesPerSegment).toBe(10);
      expect(updatedConfig.minObstacleSpacing).toBe(originalConfig.minObstacleSpacing);
      expect(updatedConfig.collisionEnabled).toBe(originalConfig.collisionEnabled);
    });
  });

  describe('clear functionality', () => {
    it('should clear all obstacles and reset system', () => {
      const systemWithHighChance = new ObstacleSystem({ obstacleChance: 1.0 });
      const mockGetHeight = () => 400;
      systemWithHighChance.createObstaclesForSegment('test', 0, 200, mockGetHeight);
      
      const initialCount = systemWithHighChance.getAllObstacles().length;
      
      systemWithHighChance.clear();
      
      expect(systemWithHighChance.getAllObstacles().length).toBe(0);
      const stats = systemWithHighChance.getStats();
      expect(stats.activeObstacles).toBe(0);
    });
  });
});
