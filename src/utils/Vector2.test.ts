import { Vector2 } from './Vector2';

describe('Vector2', () => {
  describe('construction', () => {
    it('should create vector with default values', () => {
      const v = new Vector2();
      expect(v.x).toBe(0);
      expect(v.y).toBe(0);
    });

    it('should create vector with specified values', () => {
      const v = new Vector2(3, 4);
      expect(v.x).toBe(3);
      expect(v.y).toBe(4);
    });

    it('should create vector using static methods', () => {
      const v1 = Vector2.create(5, 6);
      expect(v1.x).toBe(5);
      expect(v1.y).toBe(6);

      const v2 = Vector2.zero();
      expect(v2.x).toBe(0);
      expect(v2.y).toBe(0);
    });
  });

  describe('basic operations', () => {
    it('should clone vector', () => {
      const v1 = new Vector2(3, 4);
      const v2 = v1.clone();
      
      expect(v2.x).toBe(v1.x);
      expect(v2.y).toBe(v1.y);
      expect(v2).not.toBe(v1); // Different objects
    });

    it('should set vector components', () => {
      const v = new Vector2();
      v.set(7, 8);
      
      expect(v.x).toBe(7);
      expect(v.y).toBe(8);
    });

    it('should add vectors', () => {
      const v1 = new Vector2(1, 2);
      const v2 = new Vector2(3, 4);
      
      v1.add(v2);
      
      expect(v1.x).toBe(4);
      expect(v1.y).toBe(6);
    });

    it('should subtract vectors', () => {
      const v1 = new Vector2(5, 7);
      const v2 = new Vector2(2, 3);
      
      v1.subtract(v2);
      
      expect(v1.x).toBe(3);
      expect(v1.y).toBe(4);
    });

    it('should multiply by scalar', () => {
      const v = new Vector2(2, 3);
      v.multiply(2);
      
      expect(v.x).toBe(4);
      expect(v.y).toBe(6);
    });
  });

  describe('magnitude and normalization', () => {
    it('should calculate magnitude correctly', () => {
      const v = new Vector2(3, 4);
      expect(v.magnitude()).toBe(5); // 3-4-5 triangle
    });

    it('should normalize vector', () => {
      const v = new Vector2(3, 4);
      v.normalize();
      
      expect(v.magnitude()).toBeCloseTo(1, 5);
      expect(v.x).toBeCloseTo(0.6, 5);
      expect(v.y).toBeCloseTo(0.8, 5);
    });

    it('should handle zero vector normalization', () => {
      const v = new Vector2(0, 0);
      v.normalize();
      
      expect(v.x).toBe(0);
      expect(v.y).toBe(0);
    });
  });

  describe('distance calculation', () => {
    it('should calculate distance between vectors', () => {
      const v1 = new Vector2(0, 0);
      const v2 = new Vector2(3, 4);
      
      expect(v1.distanceTo(v2)).toBe(5);
      expect(v2.distanceTo(v1)).toBe(5);
    });

    it('should calculate zero distance for same position', () => {
      const v1 = new Vector2(5, 5);
      const v2 = new Vector2(5, 5);
      
      expect(v1.distanceTo(v2)).toBe(0);
    });
  });
});
