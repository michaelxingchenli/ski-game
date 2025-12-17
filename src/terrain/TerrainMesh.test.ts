import { TerrainMesh } from './TerrainMesh';
import { TerrainGenerator } from './TerrainGenerator';
import { Vector2 } from '../utils/Vector2';

describe('TerrainMesh', () => {
  let mesh: TerrainMesh;
  let generator: TerrainGenerator;

  beforeEach(() => {
    mesh = new TerrainMesh();
    generator = new TerrainGenerator({
      segmentWidth: 200,
      pointsPerSegment: 5,
      obstacleChance: 0,
      collectibleChance: 0
    });
  });

  describe('generateFromSegments', () => {
    it('should generate triangles from terrain segments', () => {
      const segment1 = generator.generateSegment(0);
      const segment2 = generator.generateSegment(200);
      
      mesh.generateFromSegments([segment1, segment2]);
      
      const triangles = mesh.getTriangles();
      expect(triangles.length).toBeGreaterThan(0);
      
      // Each triangle should have 3 points and a normal
      triangles.forEach(triangle => {
        expect(triangle.p1).toBeInstanceOf(Vector2);
        expect(triangle.p2).toBeInstanceOf(Vector2);
        expect(triangle.p3).toBeInstanceOf(Vector2);
        expect(triangle.normal).toBeInstanceOf(Vector2);
      });
    });

    it('should handle empty segments array', () => {
      mesh.generateFromSegments([]);
      
      expect(mesh.getTriangles()).toHaveLength(0);
      expect(mesh.getBoundingBox()).toBeNull();
    });

    it('should calculate bounding box correctly', () => {
      const segment = generator.generateSegment(0);
      mesh.generateFromSegments([segment]);
      
      const boundingBox = mesh.getBoundingBox();
      expect(boundingBox).not.toBeNull();
      expect(boundingBox!.minX).toBeLessThanOrEqual(boundingBox!.maxX);
      expect(boundingBox!.minY).toBeLessThanOrEqual(boundingBox!.maxY);
    });
  });

  describe('getHeightAtX', () => {
    it('should return height at specified X coordinate', () => {
      const segment = generator.generateSegment(0);
      mesh.generateFromSegments([segment]);
      
      const height = mesh.getHeightAtX(100);
      expect(height).not.toBeNull();
      expect(typeof height).toBe('number');
      expect(isFinite(height!)).toBe(true);
    });

    it('should return null for X coordinates outside mesh bounds', () => {
      const segment = generator.generateSegment(0);
      mesh.generateFromSegments([segment]);
      
      const height = mesh.getHeightAtX(1000);
      expect(height).toBeNull();
    });
  });

  describe('isPointInsideTerrain', () => {
    it('should return false for points outside mesh bounds', () => {
      const segment = generator.generateSegment(0);
      mesh.generateFromSegments([segment]);
      
      const pointOutside = new Vector2(1000, 500);
      expect(mesh.isPointInsideTerrain(pointOutside)).toBe(false);
    });

    it('should handle point collision detection', () => {
      const segment = generator.generateSegment(0);
      mesh.generateFromSegments([segment]);
      
      // Test that the method runs without errors
      const result1 = mesh.isPointInsideTerrain(new Vector2(100, 0));
      const result2 = mesh.isPointInsideTerrain(new Vector2(100, 1000));
      
      expect(typeof result1).toBe('boolean');
      expect(typeof result2).toBe('boolean');
    });
  });

  describe('clear', () => {
    it('should clear all triangles and bounding box', () => {
      const segment = generator.generateSegment(0);
      mesh.generateFromSegments([segment]);
      
      expect(mesh.getTriangles().length).toBeGreaterThan(0);
      expect(mesh.getBoundingBox()).not.toBeNull();
      
      mesh.clear();
      
      expect(mesh.getTriangles()).toHaveLength(0);
      expect(mesh.getBoundingBox()).toBeNull();
    });
  });

  describe('getTriangleCount', () => {
    it('should return correct triangle count', () => {
      expect(mesh.getTriangleCount()).toBe(0);
      
      const segment = generator.generateSegment(0);
      mesh.generateFromSegments([segment]);
      
      const triangleCount = mesh.getTriangleCount();
      expect(triangleCount).toBeGreaterThan(0);
      expect(triangleCount).toBe(mesh.getTriangles().length);
    });
  });

  describe('multiple segments', () => {
    it('should handle multiple segments correctly', () => {
      const segment1 = generator.generateSegment(0);
      const segment2 = generator.generateSegment(200);
      const segment3 = generator.generateSegment(400);
      
      mesh.generateFromSegments([segment1, segment2, segment3]);
      
      const triangles = mesh.getTriangles();
      expect(triangles.length).toBeGreaterThan(0);
      
      const boundingBox = mesh.getBoundingBox();
      expect(boundingBox).not.toBeNull();
      expect(boundingBox!.maxX - boundingBox!.minX).toBeGreaterThanOrEqual(600);
    });

    it('should sort segments by X position', () => {
      const segment1 = generator.generateSegment(400);
      const segment2 = generator.generateSegment(0);
      const segment3 = generator.generateSegment(200);
      
      // Pass segments in wrong order
      mesh.generateFromSegments([segment1, segment2, segment3]);
      
      // Should still generate valid mesh
      const triangles = mesh.getTriangles();
      expect(triangles.length).toBeGreaterThan(0);
      
      const boundingBox = mesh.getBoundingBox();
      expect(boundingBox).not.toBeNull();
    });
  });
});
