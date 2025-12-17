import { PhysicsEngine, PHYSICS_CONSTANTS, TerrainPoint } from './PhysicsEngine';
import { Vector2 } from '../utils/Vector2';
import { Rectangle } from '../utils/Rectangle';

describe('PhysicsEngine', () => {
  let physics: PhysicsEngine;

  beforeEach(() => {
    physics = new PhysicsEngine();
    physics.update(1/60); // 60 FPS
  });

  describe('gravity application', () => {
    it('should apply gravity to velocity', () => {
      const velocity = new Vector2(100, 0);
      physics.applyGravity(velocity);
      
      expect(velocity.x).toBe(100); // Horizontal velocity unchanged
      expect(velocity.y).toBeGreaterThan(0); // Downward velocity added
    });

    it('should respect terminal velocity', () => {
      const velocity = new Vector2(0, PHYSICS_CONSTANTS.TERMINAL_VELOCITY + 100);
      physics.applyGravity(velocity);
      
      expect(velocity.y).toBe(PHYSICS_CONSTANTS.TERMINAL_VELOCITY);
    });
  });

  describe('jump trajectory calculation', () => {
    it('should calculate jump trajectory with upward velocity', () => {
      const currentVelocity = new Vector2(200, 50);
      const jumpVelocity = physics.calculateJumpTrajectory(currentVelocity);
      
      expect(jumpVelocity.x).toBeGreaterThanOrEqual(PHYSICS_CONSTANTS.MIN_GROUND_SPEED);
      expect(jumpVelocity.y).toBe(-PHYSICS_CONSTANTS.JUMP_FORCE);
    });

    it('should maintain minimum forward speed on jump', () => {
      const slowVelocity = new Vector2(50, 0);
      const jumpVelocity = physics.calculateJumpTrajectory(slowVelocity);
      
      expect(jumpVelocity.x).toBe(PHYSICS_CONSTANTS.MIN_GROUND_SPEED);
    });

    it('should use custom jump force when provided', () => {
      const velocity = new Vector2(200, 0);
      const customJumpForce = 600;
      const jumpVelocity = physics.calculateJumpTrajectory(velocity, customJumpForce);
      
      expect(jumpVelocity.y).toBe(-customJumpForce);
    });
  });

  describe('resistance and friction', () => {
    it('should apply air resistance', () => {
      const velocity = new Vector2(100, 100);
      const originalMagnitude = velocity.magnitude();
      
      physics.applyAirResistance(velocity);
      
      expect(velocity.magnitude()).toBeLessThan(originalMagnitude);
    });

    it('should apply ground friction while maintaining minimum speed', () => {
      const velocity = new Vector2(200, 0);
      physics.applyGroundFriction(velocity);
      
      expect(velocity.x).toBeGreaterThanOrEqual(PHYSICS_CONSTANTS.MIN_GROUND_SPEED);
    });

    it('should boost slow ground velocity to minimum speed', () => {
      const velocity = new Vector2(50, 0);
      physics.applyGroundFriction(velocity);
      
      expect(velocity.x).toBe(PHYSICS_CONSTANTS.MIN_GROUND_SPEED);
    });
  });

  describe('slope calculations', () => {
    it('should calculate slope angle correctly', () => {
      const p1: TerrainPoint = { x: 0, y: 0, normal: Vector2.zero() };
      const p2: TerrainPoint = { x: 100, y: 100, normal: Vector2.zero() };
      
      const angle = physics.calculateSlopeAngle(p1, p2);
      expect(angle).toBeCloseTo(Math.PI / 4, 5); // 45 degrees
    });

    it('should handle vertical slopes', () => {
      const p1: TerrainPoint = { x: 0, y: 0, normal: Vector2.zero() };
      const p2: TerrainPoint = { x: 0, y: 100, normal: Vector2.zero() };
      
      const angle = physics.calculateSlopeAngle(p1, p2);
      expect(angle).toBe(0); // Should return 0 for vertical slopes
    });

    it('should calculate surface normal from slope angle', () => {
      const slopeAngle = Math.PI / 4; // 45 degrees
      const normal = physics.calculateSurfaceNormal(slopeAngle);
      
      expect(normal.magnitude()).toBeCloseTo(1, 5); // Should be unit vector
    });
  });

  describe('terrain following', () => {
    it('should detect when player is on ground', () => {
      const position = new Vector2(50, 100);
      const velocity = new Vector2(200, 0);
      const terrainPoints: TerrainPoint[] = [
        { x: 0, y: 105, normal: new Vector2(0, -1) },
        { x: 100, y: 105, normal: new Vector2(0, -1) }
      ];

      const result = physics.adjustToTerrain(position, velocity, terrainPoints);
      expect(result.onGround).toBe(true);
    });

    it('should detect when player is airborne', () => {
      const position = new Vector2(50, 50);
      const velocity = new Vector2(200, -100);
      const terrainPoints: TerrainPoint[] = [
        { x: 0, y: 105, normal: new Vector2(0, -1) },
        { x: 100, y: 105, normal: new Vector2(0, -1) }
      ];

      const result = physics.adjustToTerrain(position, velocity, terrainPoints);
      expect(result.onGround).toBe(false);
    });

    it('should handle empty terrain points', () => {
      const position = new Vector2(50, 100);
      const velocity = new Vector2(200, 0);
      const terrainPoints: TerrainPoint[] = [];

      const result = physics.adjustToTerrain(position, velocity, terrainPoints);
      expect(result.onGround).toBe(false);
      expect(result.slopeAngle).toBe(0);
    });
  });

  describe('collision detection', () => {
    it('should detect rectangle collision', () => {
      const rect1 = new Rectangle(0, 0, 10, 10);
      const rect2 = new Rectangle(5, 5, 10, 10);
      
      expect(physics.checkRectangleCollision(rect1, rect2)).toBe(true);
    });

    it('should detect point-rectangle collision', () => {
      const point = new Vector2(5, 5);
      const rect = new Rectangle(0, 0, 10, 10);
      
      expect(physics.checkPointRectangleCollision(point, rect)).toBe(true);
    });

    it('should detect circle-rectangle collision', () => {
      const center = new Vector2(15, 5);
      const radius = 6;
      const rect = new Rectangle(0, 0, 10, 10);
      
      expect(physics.checkCircleRectangleCollision(center, radius, rect)).toBe(true);
    });

    it('should not detect circle-rectangle collision when too far', () => {
      const center = new Vector2(20, 5);
      const radius = 5;
      const rect = new Rectangle(0, 0, 10, 10);
      
      expect(physics.checkCircleRectangleCollision(center, radius, rect)).toBe(false);
    });
  });

  describe('integration and utilities', () => {
    it('should integrate position and velocity', () => {
      const position = new Vector2(100, 200);
      const velocity = new Vector2(60, 120); // 60 pixels/second, 120 pixels/second
      
      const newPosition = physics.integrate(position, velocity);
      
      expect(newPosition.x).toBeCloseTo(101, 1); // 100 + 60 * (1/60)
      expect(newPosition.y).toBeCloseTo(202, 1); // 200 + 120 * (1/60)
    });

    it('should validate vectors and fix NaN values', () => {
      const invalidVector = new Vector2(NaN, Infinity);
      const validVector = physics.validateVector(invalidVector);
      
      expect(validVector.x).toBe(0);
      expect(validVector.y).toBe(0);
    });

    it('should clamp values correctly', () => {
      expect(physics.clamp(5, 0, 10)).toBe(5);
      expect(physics.clamp(-5, 0, 10)).toBe(0);
      expect(physics.clamp(15, 0, 10)).toBe(10);
    });
  });
});
