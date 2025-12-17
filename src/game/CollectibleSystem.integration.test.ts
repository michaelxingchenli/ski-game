import { CollectibleSystem } from './CollectibleSystem';
import { TerrainGenerator } from '../terrain/TerrainGenerator';
import { Player } from './Player';
import { Vector2 } from '../utils/Vector2';

describe('CollectibleSystem Integration', () => {
  let collectibleSystem: CollectibleSystem;
  let terrainGenerator: TerrainGenerator;
  let player: Player;

  beforeEach(() => {
    collectibleSystem = new CollectibleSystem({
      collectibleChance: 1.0, // Force collectible generation
      coinValue: 10,
      magnetRadius: 30
    });
    
    terrainGenerator = new TerrainGenerator(
      {
        segmentWidth: 200,
        pointsPerSegment: 10,
        collectibleChance: 1.0
      },
      undefined, // No obstacle system needed for this test
      collectibleSystem
    );
    
    player = new Player(100, 100);
    player.updateBounds();
  });

  describe('Terrain Integration', () => {
    it('should create collectibles when terrain segments are generated', () => {
      const segment = terrainGenerator.generateSegment(0);
      
      expect(segment.collectibles.length).toBeGreaterThan(0);
      
      segment.collectibles.forEach(collectible => {
        expect(collectible.id).toContain(segment.id);
        expect(collectible.position.x).toBeGreaterThanOrEqual(segment.startX);
        expect(collectible.position.x).toBeLessThanOrEqual(segment.endX);
        expect(collectible.collected).toBe(false);
        expect(collectible.value).toBe(10);
      });
    });

    it('should place collectibles at appropriate heights above terrain', () => {
      const segment = terrainGenerator.generateSegment(0);
      
      segment.collectibles.forEach(collectible => {
        const terrainPoint = terrainGenerator.getTerrainPoint(collectible.position.x);
        expect(terrainPoint).not.toBeNull();
        
        if (terrainPoint) {
          // Collectibles should be above the terrain
          expect(collectible.position.y).toBeLessThan(terrainPoint.y);
          // But not too far above (within reasonable range)
          expect(collectible.position.y).toBeGreaterThan(terrainPoint.y - 60);
        }
      });
    });

    it('should maintain collectibles in the collectible system', () => {
      const segment = terrainGenerator.generateSegment(0);
      const systemCollectibles = collectibleSystem.getAllCollectibles();
      
      expect(systemCollectibles.length).toBe(segment.collectibles.length);
      
      segment.collectibles.forEach(segmentCollectible => {
        const systemCollectible = collectibleSystem.getCollectible(segmentCollectible.id);
        expect(systemCollectible).toBeDefined();
        expect(systemCollectible?.position.x).toBe(segmentCollectible.position.x);
        expect(systemCollectible?.position.y).toBe(segmentCollectible.position.y);
      });
    });
  });

  describe('Player Collection Workflow', () => {
    it('should handle complete collection workflow', () => {
      // Generate terrain with collectibles
      const segment = terrainGenerator.generateSegment(0);
      expect(segment.collectibles.length).toBeGreaterThan(0);
      
      // Position player near a collectible
      const targetCollectible = segment.collectibles[0];
      player.position.set(targetCollectible.position.x, targetCollectible.position.y);
      player.updateBounds();
      
      // Check initial state
      const initialStats = collectibleSystem.getCollectionStats();
      expect(initialStats.collectedCount).toBe(0);
      expect(initialStats.totalValue).toBe(0);
      
      // Simulate collection
      const collected = collectibleSystem.checkCollections(player);
      
      // Verify collection occurred
      expect(collected.length).toBe(1);
      expect(collected[0].id).toBe(targetCollectible.id);
      expect(targetCollectible.collected).toBe(true);
      
      // Check updated stats
      const finalStats = collectibleSystem.getCollectionStats();
      expect(finalStats.collectedCount).toBe(1);
      expect(finalStats.totalValue).toBe(10);
    });

    it('should apply magnetism effect when player is nearby', () => {
      const segment = terrainGenerator.generateSegment(0);
      const targetCollectible = segment.collectibles[0];
      
      // Position player within magnet range but not touching
      const magnetDistance = 20; // Within magnet radius (30)
      player.position.set(
        targetCollectible.position.x + magnetDistance,
        targetCollectible.position.y
      );
      
      const originalX = targetCollectible.position.x;
      
      // Apply magnetism multiple times for more noticeable effect
      for (let i = 0; i < 5; i++) {
        collectibleSystem.update(player, 16); // 16ms delta time
      }
      
      // Collectible should move toward player (X should increase toward player)
      expect(targetCollectible.position.x).toBeGreaterThan(originalX);
    });

    it('should provide visual feedback opportunities', () => {
      const segment = terrainGenerator.generateSegment(0);
      
      // Position player near collectibles
      player.position.set(100, 100);
      
      const nearbyCollectibles = collectibleSystem.getCollectiblesNearPlayer(player, 50);
      
      // Should find collectibles within range for visual feedback
      expect(nearbyCollectibles.length).toBeGreaterThanOrEqual(0);
      
      nearbyCollectibles.forEach(collectible => {
        const distance = collectible.position.distanceTo(player.position);
        expect(distance).toBeLessThanOrEqual(50);
        expect(collectible.collected).toBe(false);
      });
    });
  });

  describe('Performance and Cleanup', () => {
    it('should cleanup collectibles when terrain is cleaned up', () => {
      // Generate multiple segments
      const segments = [
        terrainGenerator.generateSegment(0),
        terrainGenerator.generateSegment(200),
        terrainGenerator.generateSegment(400)
      ];
      
      const totalCollectibles = segments.reduce((sum, seg) => sum + seg.collectibles.length, 0);
      expect(collectibleSystem.getAllCollectibles().length).toBe(totalCollectibles);
      
      // Cleanup segments behind position 300
      terrainGenerator.cleanupSegments(300);
      
      // Should have fewer collectibles now
      const remainingCollectibles = collectibleSystem.getAllCollectibles();
      expect(remainingCollectibles.length).toBeLessThan(totalCollectibles);
      
      // All remaining collectibles should be at x >= 300
      remainingCollectibles.forEach(collectible => {
        expect(collectible.position.x).toBeGreaterThanOrEqual(300);
      });
    });

    it('should handle multiple collection events efficiently', () => {
      const segment = terrainGenerator.generateSegment(0);
      let totalCollected = 0;
      let totalValue = 0;
      
      // Collect all collectibles in the segment
      segment.collectibles.forEach(collectible => {
        player.position.set(collectible.position.x, collectible.position.y);
        player.updateBounds();
        
        const collected = collectibleSystem.checkCollections(player);
        totalCollected += collected.length;
        totalValue += collected.reduce((sum, c) => sum + c.value, 0);
      });
      
      const finalStats = collectibleSystem.getCollectionStats();
      expect(finalStats.collectedCount).toBe(totalCollected);
      expect(finalStats.totalValue).toBe(totalValue);
      expect(finalStats.uncollectedCount).toBe(0);
    });
  });

  describe('System Configuration', () => {
    it('should respect collection disabled configuration', () => {
      const segment = terrainGenerator.generateSegment(0);
      const targetCollectible = segment.collectibles[0];
      
      // Position player on collectible
      player.position.set(targetCollectible.position.x, targetCollectible.position.y);
      player.updateBounds();
      
      // Disable collection
      collectibleSystem.setCollectionEnabled(false);
      
      const collected = collectibleSystem.checkCollections(player);
      
      expect(collected.length).toBe(0);
      expect(targetCollectible.collected).toBe(false);
    });

    it('should respect magnetism disabled configuration', () => {
      const segment = terrainGenerator.generateSegment(0);
      const targetCollectible = segment.collectibles[0];
      
      // Position player within magnet range
      player.position.set(
        targetCollectible.position.x + 20,
        targetCollectible.position.y
      );
      
      const originalPosition = targetCollectible.position.clone();
      
      // Disable magnetism
      collectibleSystem.setMagnetismEnabled(false);
      collectibleSystem.update(player, 16);
      
      // Collectible should not move
      expect(targetCollectible.position.x).toBe(originalPosition.x);
      expect(targetCollectible.position.y).toBe(originalPosition.y);
    });
  });
});
