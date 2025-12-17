import { TerrainStreamer } from './TerrainStreamer';
import { TerrainGenerator } from './TerrainGenerator';
import { Vector2 } from '../utils/Vector2';

describe('TerrainStreamer', () => {
  let generator: TerrainGenerator;
  let streamer: TerrainStreamer;

  beforeEach(() => {
    generator = new TerrainGenerator({
      segmentWidth: 200,
      pointsPerSegment: 10,
      obstacleChance: 0,
      collectibleChance: 0
    });
    
    streamer = new TerrainStreamer(generator, {
      generateAheadDistance: 600,
      cleanupBehindDistance: 300,
      segmentWidth: 200
    });
  });

  describe('initialize', () => {
    it('should generate initial terrain segments', () => {
      streamer.initialize(0);
      
      const segments = streamer.getAllSegments();
      expect(segments.length).toBeGreaterThan(0);
      
      // Should generate enough segments to cover the ahead distance
      const maxX = Math.max(...segments.map(s => s.endX));
      expect(maxX).toBeGreaterThanOrEqual(600);
    });

    it('should set the last generated X correctly', () => {
      streamer.initialize(100);
      
      expect(streamer.getLastGeneratedX()).toBeGreaterThan(100);
    });
  });

  describe('update', () => {
    it('should generate terrain ahead of player', () => {
      streamer.initialize(0);
      
      // Move player forward significantly
      streamer.update(new Vector2(800, 0));
      
      // Should have terrain ahead of player
      const maxX = Math.max(...streamer.getAllSegments().map(s => s.endX));
      expect(maxX).toBeGreaterThanOrEqual(800 + 600); // player position + ahead distance
      
      // Should have generated terrain up to the required distance
      expect(streamer.getLastGeneratedX()).toBeGreaterThanOrEqual(800 + 600);
    });

    it('should clean up terrain behind player', () => {
      streamer.initialize(0);
      
      // Generate a lot of terrain
      streamer.update(new Vector2(1000, 0));
      
      // Check that old terrain is cleaned up
      const segments = streamer.getAllSegments();
      const minX = Math.min(...segments.map(s => s.startX));
      
      // Should not have terrain too far behind player
      expect(minX).toBeGreaterThanOrEqual(1000 - 300 - 200); // player - cleanup distance - segment width
    });
  });

  describe('getVisibleSegments', () => {
    it('should return segments within the specified range', () => {
      streamer.initialize(0);
      streamer.update(new Vector2(400, 0));
      
      const visibleSegments = streamer.getVisibleSegments(200, 600);
      
      visibleSegments.forEach(segment => {
        expect(segment.endX).toBeGreaterThanOrEqual(200);
        expect(segment.startX).toBeLessThanOrEqual(600);
      });
    });
  });

  describe('getTerrainHeight', () => {
    it('should return terrain height at specified X coordinate', () => {
      streamer.initialize(0);
      
      const height = streamer.getTerrainHeight(100);
      expect(typeof height).toBe('number');
      expect(isFinite(height)).toBe(true);
    });

    it('should return 0 for coordinates without terrain', () => {
      streamer.initialize(0);
      
      const height = streamer.getTerrainHeight(10000);
      expect(height).toBe(0);
    });
  });

  describe('ensureTerrainUpTo', () => {
    it('should generate terrain up to the specified X coordinate', () => {
      streamer.initialize(0);
      
      streamer.ensureTerrainUpTo(1500);
      
      expect(streamer.getLastGeneratedX()).toBeGreaterThanOrEqual(1500);
      
      const segments = streamer.getAllSegments();
      const maxX = Math.max(...segments.map(s => s.endX));
      expect(maxX).toBeGreaterThanOrEqual(1500);
    });
  });

  describe('reset', () => {
    it('should reset the streamer state', () => {
      streamer.initialize(0);
      streamer.update(new Vector2(500, 0));
      
      expect(streamer.getAllSegments().length).toBeGreaterThan(0);
      expect(streamer.getLastGeneratedX()).toBeGreaterThan(0);
      
      streamer.reset();
      
      expect(streamer.getAllSegments().length).toBe(0);
      expect(streamer.getLastGeneratedX()).toBe(0);
    });
  });

  describe('configuration', () => {
    it('should use provided configuration', () => {
      const config = streamer.getConfig();
      
      expect(config.generateAheadDistance).toBe(600);
      expect(config.cleanupBehindDistance).toBe(300);
      expect(config.segmentWidth).toBe(200);
    });

    it('should update configuration', () => {
      streamer.updateConfig({ generateAheadDistance: 800 });
      
      const config = streamer.getConfig();
      expect(config.generateAheadDistance).toBe(800);
    });
  });
});
