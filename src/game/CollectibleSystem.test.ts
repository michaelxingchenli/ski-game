import { CollectibleSystem, Collectible, CollectibleSystemConfig } from './CollectibleSystem';
import { Player, PlayerState } from './Player';
import { Vector2 } from '../utils/Vector2';

describe('CollectibleSystem', () => {
  let collectibleSystem: CollectibleSystem;
  let player: Player;

  beforeEach(() => {
    collectibleSystem = new CollectibleSystem();
    player = new Player(100, 100);
    player.updateBounds();
  });

  describe('Configuration', () => {
    it('should use default configuration when none provided', () => {
      const config = collectibleSystem.getConfig();
      expect(config.collectionEnabled).toBe(true);
      expect(config.poolingEnabled).toBe(true);
      expect(config.magnetismEnabled).toBe(true);
      expect(config.collectibleChance).toBe(0.3);
      expect(config.coinValue).toBe(10);
    });

    it('should accept custom configuration', () => {
      const customConfig: Partial<CollectibleSystemConfig> = {
        coinValue: 20,
        magnetRadius: 50,
        collectibleChance: 0.5
      };
      
      const system = new CollectibleSystem(customConfig);
      const config = system.getConfig();
      
      expect(config.coinValue).toBe(20);
      expect(config.magnetRadius).toBe(50);
      expect(config.collectibleChance).toBe(0.5);
    });

    it('should update configuration', () => {
      collectibleSystem.updateConfig({ coinValue: 25 });
      expect(collectibleSystem.getConfig().coinValue).toBe(25);
    });
  });

  describe('Collectible Creation', () => {
    const mockGetHeightAtX = (x: number) => 200 - x * 0.1; // Simple downhill slope

    it('should create collectibles for a segment', () => {
      const collectibles = collectibleSystem.createCollectiblesForSegment(
        'test_segment',
        0,
        200,
        mockGetHeightAtX
      );

      // Should create collectibles based on chance and configuration
      expect(Array.isArray(collectibles)).toBe(true);
      
      if (collectibles.length > 0) {
        collectibles.forEach(collectible => {
          expect(collectible.id).toContain('test_segment');
          expect(collectible.position.x).toBeGreaterThanOrEqual(0);
          expect(collectible.position.x).toBeLessThanOrEqual(200);
          expect(collectible.collected).toBe(false);
          expect(collectible.value).toBe(10);
          expect(collectible.magnetRadius).toBe(25);
        });
      }
    });

    it('should maintain minimum spacing between collectibles', () => {
      // Force collectible creation by setting high chance
      collectibleSystem.updateConfig({ collectibleChance: 1.0, minCollectibleSpacing: 50 });
      
      const collectibles = collectibleSystem.createCollectiblesForSegment(
        'spacing_test',
        0,
        300,
        mockGetHeightAtX
      );

      if (collectibles.length > 1) {
        for (let i = 1; i < collectibles.length; i++) {
          const distance = Math.abs(collectibles[i].position.x - collectibles[i-1].position.x);
          expect(distance).toBeGreaterThanOrEqual(50);
        }
      }
    });

    it('should place collectibles at appropriate heights above ground', () => {
      collectibleSystem.updateConfig({ collectibleChance: 1.0 });
      
      const collectibles = collectibleSystem.createCollectiblesForSegment(
        'height_test',
        0,
        100,
        mockGetHeightAtX
      );

      collectibles.forEach(collectible => {
        const groundHeight = mockGetHeightAtX(collectible.position.x);
        expect(collectible.position.y).toBeLessThan(groundHeight); // Above ground (lower Y value)
        expect(collectible.position.y).toBeGreaterThan(groundHeight - 60); // Within reasonable range
      });
    });
  });

  describe('Collection Detection', () => {
    let testCollectible: Collectible;

    beforeEach(() => {
      testCollectible = {
        id: 'test_coin',
        position: new Vector2(100, 100),
        collected: false,
        value: 10,
        magnetRadius: 25,
        bounds: { x: 92, y: 92, width: 16, height: 16, intersects: jest.fn() } as any,
        sprite: 'coin'
      };
      
      collectibleSystem['activeCollectibles'].set('test_coin', testCollectible);
    });

    it('should detect collection when player touches coin', () => {
      // Mock intersection to return true
      testCollectible.bounds.intersects = jest.fn().mockReturnValue(true);
      
      const collected = collectibleSystem.checkCollections(player);
      
      expect(collected).toHaveLength(1);
      expect(collected[0]).toBe(testCollectible);
      expect(testCollectible.collected).toBe(true);
    });

    it('should not collect when player does not touch coin', () => {
      // Mock intersection to return false
      testCollectible.bounds.intersects = jest.fn().mockReturnValue(false);
      
      const collected = collectibleSystem.checkCollections(player);
      
      expect(collected).toHaveLength(0);
      expect(testCollectible.collected).toBe(false);
    });

    it('should not collect already collected coins', () => {
      testCollectible.collected = true;
      testCollectible.bounds.intersects = jest.fn().mockReturnValue(true);
      
      const collected = collectibleSystem.checkCollections(player);
      
      expect(collected).toHaveLength(0);
    });

    it('should update collection statistics', () => {
      testCollectible.bounds.intersects = jest.fn().mockReturnValue(true);
      
      const statsBefore = collectibleSystem.getCollectionStats();
      collectibleSystem.checkCollections(player);
      const statsAfter = collectibleSystem.getCollectionStats();
      
      expect(statsAfter.collectedCount).toBe(statsBefore.collectedCount + 1);
      expect(statsAfter.totalValue).toBe(statsBefore.totalValue + testCollectible.value);
    });
  });

  describe('Magnetism Effect', () => {
    let testCollectible: Collectible;

    beforeEach(() => {
      testCollectible = {
        id: 'magnet_coin',
        position: new Vector2(120, 100), // 20 units away from player
        collected: false,
        value: 10,
        magnetRadius: 25,
        bounds: { x: 112, y: 92, width: 16, height: 16, intersects: jest.fn().mockReturnValue(false), set: jest.fn() } as any,
        sprite: 'coin'
      };
      
      collectibleSystem['activeCollectibles'].set('magnet_coin', testCollectible);
    });

    it('should apply magnetism when player is within range', () => {
      const originalPosition = testCollectible.position.clone();
      
      collectibleSystem.update(player, 16); // 16ms delta time
      
      // Coin should move closer to player
      expect(testCollectible.position.x).toBeLessThan(originalPosition.x);
    });

    it('should not apply magnetism when player is out of range', () => {
      testCollectible.position.set(200, 100); // Far from player
      const originalPosition = testCollectible.position.clone();
      
      collectibleSystem.update(player, 16);
      
      // Coin should not move
      expect(testCollectible.position.x).toBe(originalPosition.x);
      expect(testCollectible.position.y).toBe(originalPosition.y);
    });

    it('should not apply magnetism when disabled', () => {
      collectibleSystem.setMagnetismEnabled(false);
      const originalPosition = testCollectible.position.clone();
      
      collectibleSystem.update(player, 16);
      
      // Coin should not move
      expect(testCollectible.position.x).toBe(originalPosition.x);
      expect(testCollectible.position.y).toBe(originalPosition.y);
    });
  });

  describe('Range Queries', () => {
    beforeEach(() => {
      // Add test collectibles at different positions
      const collectibles = [
        { id: 'coin1', x: 50, collected: false },
        { id: 'coin2', x: 150, collected: false },
        { id: 'coin3', x: 250, collected: true },
        { id: 'coin4', x: 350, collected: false }
      ];

      collectibles.forEach(({ id, x, collected }) => {
        const collectible: Collectible = {
          id,
          position: new Vector2(x, 100),
          collected,
          value: 10,
          magnetRadius: 25,
          bounds: { x: x - 8, y: 92, width: 16, height: 16, intersects: jest.fn() } as any,
          sprite: 'coin'
        };
        collectibleSystem['activeCollectibles'].set(id, collectible);
      });
    });

    it('should return collectibles in specified range', () => {
      const collectibles = collectibleSystem.getCollectiblesInRange(100, 300);
      
      expect(collectibles).toHaveLength(2);
      expect(collectibles.map(c => c.id)).toContain('coin2');
      expect(collectibles.map(c => c.id)).toContain('coin3');
    });

    it('should return uncollected collectibles only', () => {
      const uncollected = collectibleSystem.getUncollectedCollectibles();
      
      expect(uncollected).toHaveLength(3);
      expect(uncollected.map(c => c.id)).toEqual(['coin1', 'coin2', 'coin4']);
    });

    it('should return collectibles near player', () => {
      player.position.set(160, 100);
      const nearbyCollectibles = collectibleSystem.getCollectiblesNearPlayer(player, 50);
      
      expect(nearbyCollectibles).toHaveLength(1);
      expect(nearbyCollectibles[0].id).toBe('coin2');
    });
  });

  describe('Cleanup and Memory Management', () => {
    beforeEach(() => {
      // Add collectibles at different positions
      for (let i = 0; i < 5; i++) {
        const collectible: Collectible = {
          id: `cleanup_coin_${i}`,
          position: new Vector2(i * 100, 100),
          collected: false,
          value: 10,
          magnetRadius: 25,
          bounds: { x: i * 100 - 8, y: 92, width: 16, height: 16, intersects: jest.fn() } as any,
          sprite: 'coin'
        };
        collectibleSystem['activeCollectibles'].set(collectible.id, collectible);
      }
    });

    it('should cleanup collectibles behind specified position', () => {
      expect(collectibleSystem.getAllCollectibles()).toHaveLength(5);
      
      collectibleSystem.cleanupCollectibles(250); // Remove coins at x < 250
      
      const remaining = collectibleSystem.getAllCollectibles();
      expect(remaining).toHaveLength(2);
      expect(remaining.every(c => c.position.x >= 250)).toBe(true);
    });

    it('should clear all collectibles and reset stats', () => {
      // Simulate some collections
      collectibleSystem['collectedCount'] = 5;
      collectibleSystem['totalValue'] = 50;
      
      collectibleSystem.clear();
      
      expect(collectibleSystem.getAllCollectibles()).toHaveLength(0);
      expect(collectibleSystem.getCollectionStats().collectedCount).toBe(0);
      expect(collectibleSystem.getCollectionStats().totalValue).toBe(0);
    });

    it('should reset stats without clearing collectibles', () => {
      collectibleSystem['collectedCount'] = 3;
      collectibleSystem['totalValue'] = 30;
      
      collectibleSystem.resetStats();
      
      expect(collectibleSystem.getAllCollectibles()).toHaveLength(5);
      expect(collectibleSystem.getCollectionStats().collectedCount).toBe(0);
      expect(collectibleSystem.getCollectionStats().totalValue).toBe(0);
    });
  });

  describe('System Statistics', () => {
    it('should provide accurate system statistics', () => {
      // Add some collectibles
      for (let i = 0; i < 3; i++) {
        const collectible: Collectible = {
          id: `stats_coin_${i}`,
          position: new Vector2(i * 50, 100),
          collected: i === 0, // First one collected
          value: 10,
          magnetRadius: 25,
          bounds: { x: i * 50 - 8, y: 92, width: 16, height: 16, intersects: jest.fn() } as any,
          sprite: 'coin'
        };
        collectibleSystem['activeCollectibles'].set(collectible.id, collectible);
      }
      
      collectibleSystem['collectedCount'] = 1;
      collectibleSystem['totalValue'] = 10;
      
      const stats = collectibleSystem.getStats();
      
      expect(stats.activeCollectibles).toBe(3);
      expect(stats.collectedCount).toBe(1);
      expect(stats.totalValue).toBe(10);
    });

    it('should provide collection statistics', () => {
      const collectibles = collectibleSystem.getAllCollectibles();
      collectibleSystem['collectedCount'] = 2;
      collectibleSystem['totalValue'] = 20;
      
      const collectionStats = collectibleSystem.getCollectionStats();
      
      expect(collectionStats.collectedCount).toBe(2);
      expect(collectionStats.totalValue).toBe(20);
      expect(collectionStats.activeCount).toBe(collectibles.length);
    });
  });

  describe('Configuration Toggles', () => {
    it('should disable collection when configured', () => {
      const testCollectible: Collectible = {
        id: 'disabled_coin',
        position: new Vector2(100, 100),
        collected: false,
        value: 10,
        magnetRadius: 25,
        bounds: { x: 92, y: 92, width: 16, height: 16, intersects: jest.fn().mockReturnValue(true) } as any,
        sprite: 'coin'
      };
      
      collectibleSystem['activeCollectibles'].set('disabled_coin', testCollectible);
      collectibleSystem.setCollectionEnabled(false);
      
      const collected = collectibleSystem.checkCollections(player);
      
      expect(collected).toHaveLength(0);
      expect(testCollectible.collected).toBe(false);
    });

    it('should toggle pooling enabled state', () => {
      collectibleSystem.setPoolingEnabled(false);
      expect(collectibleSystem.getConfig().poolingEnabled).toBe(false);
      
      collectibleSystem.setPoolingEnabled(true);
      expect(collectibleSystem.getConfig().poolingEnabled).toBe(true);
    });

    it('should toggle magnetism enabled state', () => {
      collectibleSystem.setMagnetismEnabled(false);
      expect(collectibleSystem.getConfig().magnetismEnabled).toBe(false);
      
      collectibleSystem.setMagnetismEnabled(true);
      expect(collectibleSystem.getConfig().magnetismEnabled).toBe(true);
    });
  });
});
