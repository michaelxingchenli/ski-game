import { Rectangle } from './Rectangle';
import { Vector2 } from './Vector2';

describe('Rectangle', () => {
  describe('construction', () => {
    it('should create rectangle with default values', () => {
      const rect = new Rectangle();
      expect(rect.x).toBe(0);
      expect(rect.y).toBe(0);
      expect(rect.width).toBe(0);
      expect(rect.height).toBe(0);
    });

    it('should create rectangle with specified values', () => {
      const rect = new Rectangle(10, 20, 30, 40);
      expect(rect.x).toBe(10);
      expect(rect.y).toBe(20);
      expect(rect.width).toBe(30);
      expect(rect.height).toBe(40);
    });

    it('should create rectangle from center point', () => {
      const center = new Vector2(50, 60);
      const rect = Rectangle.fromCenter(center, 20, 30);
      
      expect(rect.x).toBe(40); // 50 - 20/2
      expect(rect.y).toBe(45); // 60 - 30/2
      expect(rect.width).toBe(20);
      expect(rect.height).toBe(30);
    });

    it('should create rectangle from two points', () => {
      const p1 = new Vector2(10, 20);
      const p2 = new Vector2(50, 80);
      const rect = Rectangle.fromPoints(p1, p2);
      
      expect(rect.x).toBe(10);
      expect(rect.y).toBe(20);
      expect(rect.width).toBe(40);
      expect(rect.height).toBe(60);
    });
  });

  describe('properties', () => {
    const rect = new Rectangle(10, 20, 30, 40);

    it('should calculate edges correctly', () => {
      expect(rect.left).toBe(10);
      expect(rect.right).toBe(40); // 10 + 30
      expect(rect.top).toBe(20);
      expect(rect.bottom).toBe(60); // 20 + 40
    });

    it('should calculate center correctly', () => {
      const center = rect.center;
      expect(center.x).toBe(25); // 10 + 30/2
      expect(center.y).toBe(40); // 20 + 40/2
    });
  });

  describe('collision detection', () => {
    const rect1 = new Rectangle(0, 0, 10, 10);

    it('should detect intersection with overlapping rectangle', () => {
      const rect2 = new Rectangle(5, 5, 10, 10);
      expect(rect1.intersects(rect2)).toBe(true);
      expect(rect2.intersects(rect1)).toBe(true);
    });

    it('should not detect intersection with non-overlapping rectangle', () => {
      const rect2 = new Rectangle(15, 15, 10, 10);
      expect(rect1.intersects(rect2)).toBe(false);
      expect(rect2.intersects(rect1)).toBe(false);
    });

    it('should detect edge touching as non-intersecting', () => {
      const rect2 = new Rectangle(10, 0, 10, 10);
      expect(rect1.intersects(rect2)).toBe(false);
    });

    it('should detect point containment', () => {
      const pointInside = new Vector2(5, 5);
      const pointOutside = new Vector2(15, 15);
      const pointOnEdge = new Vector2(10, 5);
      
      expect(rect1.contains(pointInside)).toBe(true);
      expect(rect1.contains(pointOutside)).toBe(false);
      expect(rect1.contains(pointOnEdge)).toBe(true);
    });

    it('should detect rectangle containment', () => {
      const smallRect = new Rectangle(2, 2, 4, 4);
      const largeRect = new Rectangle(-5, -5, 20, 20);
      const overlappingRect = new Rectangle(5, 5, 10, 10);
      
      expect(rect1.containsRect(smallRect)).toBe(true);
      expect(rect1.containsRect(largeRect)).toBe(false);
      expect(rect1.containsRect(overlappingRect)).toBe(false);
    });
  });

  describe('manipulation', () => {
    it('should clone rectangle', () => {
      const rect1 = new Rectangle(10, 20, 30, 40);
      const rect2 = rect1.clone();
      
      expect(rect2.x).toBe(rect1.x);
      expect(rect2.y).toBe(rect1.y);
      expect(rect2.width).toBe(rect1.width);
      expect(rect2.height).toBe(rect1.height);
      expect(rect2).not.toBe(rect1);
    });

    it('should set rectangle properties', () => {
      const rect = new Rectangle();
      rect.set(5, 10, 15, 20);
      
      expect(rect.x).toBe(5);
      expect(rect.y).toBe(10);
      expect(rect.width).toBe(15);
      expect(rect.height).toBe(20);
    });

    it('should translate rectangle', () => {
      const rect = new Rectangle(10, 20, 30, 40);
      rect.translate(5, -10);
      
      expect(rect.x).toBe(15);
      expect(rect.y).toBe(10);
      expect(rect.width).toBe(30);
      expect(rect.height).toBe(40);
    });
  });
});
