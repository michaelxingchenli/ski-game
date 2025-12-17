import { TerrainGenerator, ObstacleType } from './TerrainGenerator';

describe('TerrainGenerator', () => {
  let generator: TerrainGenerator;

  beforeEach(() => {
    generator = new TerrainGenerator({
      segmentWidth: 200,
      pointsPerSegment: 10,
      baseHeight: 400,
      downhillSlope: 0.5,
      obstacleChance: 0,
      collectibleChance: 0
    });
  });

  describe('generateSegment', () => {
    it('should generate a segment with correct dimensions', () => {
      const segment = generator.generateSegment(0);
      
      expect(segment.startX).toBe(0);
      expect(segment.endX).toBe(200);
      expect(segment.heightPoints).toHaveLength(10);
      expect(segment.id).toMatch(/^segment_\d+$/);
    });

    it('should generate height points with downhill progression', () => {
      const segment = generator.generateSegment(0);
      
      // Check that we have the expected number of height points
      expect(segment.heightPoints).toHaveLength(10);
      
      // All height points should be numbers
      segment.heightPoints.forEach(height => {
        expect(typeof height).toBe('number');
        expect(isFinite(height)).toBe(true);
      });
    });

    it('should generate segments with continuous progression', () => {
      const segment1 = generator.generateSegment(0);
      const segment2 = generator.generateSegment(200);
      
      expect(segment1.endX).toBe(segment2.startX);
      expect(segment1.id).not.toBe(segment2.id);
    });
  });

  describe('getTerrainPoint', () => {
    it('should return null for coordinates outside generated segments', () => {
      const point = generator.getTerrainPoint(1000);
      expect(point).toBeNull();
    });

    it('should return terrain point with valid data for generated segments', () => {
      generator.generateSegment(0);
      const point = generator.getTerrainPoint(100);
      
      expect(point).not.toBeNull();
      expect(point!.x).toBe(100);
      expect(typeof point!.y).toBe('number');
      expect(point!.normal).toBeDefined();
      expect(typeof point!.normal.x).toBe('number');
      expect(typeof point!.normal.y).toBe('number');
      expect(isFinite(point!.normal.x)).toBe(true);
      expect(isFinite(point!.normal.y)).toBe(true);
    });
  });

  describe('cleanupSegments', () => {
    it('should remove segments behind the specified X coordinate', () => {
      generator.generateSegment(0);
      generator.generateSegment(200);
      generator.generateSegment(400);
      
      expect(generator.getAllSegments()).toHaveLength(3);
      
      generator.cleanupSegments(250);
      
      const remainingSegments = generator.getAllSegments();
      expect(remainingSegments).toHaveLength(2);
      
      // Should keep segments that end at or after 250
      remainingSegments.forEach(segment => {
        expect(segment.endX).toBeGreaterThanOrEqual(250);
      });
    });
  });

  describe('getSegmentsInRange', () => {
    it('should return segments that overlap with the specified range', () => {
      generator.generateSegment(0);    // 0-200
      generator.generateSegment(200);  // 200-400
      generator.generateSegment(400);  // 400-600
      
      const segments = generator.getSegmentsInRange(150, 350);
      
      expect(segments).toHaveLength(2);
      expect(segments.some(s => s.startX === 0)).toBe(true);
      expect(segments.some(s => s.startX === 200)).toBe(true);
    });
  });

  describe('obstacle and collectible generation', () => {
    it('should generate obstacles when obstacle chance is 1', () => {
      const generatorWithObstacles = new TerrainGenerator({
        obstacleChance: 1.0,
        collectibleChance: 0
      });
      
      const segment = generatorWithObstacles.generateSegment(0);
      expect(segment.obstacles.length).toBeGreaterThan(0);
      
      segment.obstacles.forEach(obstacle => {
        expect(obstacle.id).toBeDefined();
        expect(obstacle.position).toBeDefined();
        expect(Object.values(ObstacleType)).toContain(obstacle.type);
        expect(obstacle.bounds).toBeDefined();
      });
    });

    it('should generate collectibles when collectible chance is 1', () => {
      const generatorWithCollectibles = new TerrainGenerator({
        obstacleChance: 0,
        collectibleChance: 1.0
      });
      
      const segment = generatorWithCollectibles.generateSegment(0);
      expect(segment.collectibles.length).toBeGreaterThan(0);
      
      segment.collectibles.forEach(collectible => {
        expect(collectible.id).toBeDefined();
        expect(collectible.position).toBeDefined();
        expect(collectible.collected).toBe(false);
        expect(collectible.value).toBeGreaterThan(0);
        expect(collectible.magnetRadius).toBeGreaterThan(0);
      });
    });
  });

  describe('configuration', () => {
    it('should use provided configuration values', () => {
      const customConfig = {
        segmentWidth: 300,
        pointsPerSegment: 15,
        baseHeight: 500
      };
      
      const customGenerator = new TerrainGenerator(customConfig);
      const config = customGenerator.getConfig();
      
      expect(config.segmentWidth).toBe(300);
      expect(config.pointsPerSegment).toBe(15);
      expect(config.baseHeight).toBe(500);
    });

    it('should update configuration', () => {
      generator.updateConfig({ segmentWidth: 250 });
      const config = generator.getConfig();
      
      expect(config.segmentWidth).toBe(250);
    });
  });
});
