import { Vector2 } from '../utils/Vector2';
import { Rectangle } from '../utils/Rectangle';

/**
 * Physics constants for the game
 */
export const PHYSICS_CONSTANTS = {
  GRAVITY: 980, // pixels per second squared (roughly Earth gravity scaled for game)
  TERMINAL_VELOCITY: 1200, // maximum falling speed
  GROUND_FRICTION: 0.98, // friction when sliding on ground
  AIR_RESISTANCE: 0.999, // air resistance when airborne
  JUMP_FORCE: 400, // initial upward velocity for jumps
  MIN_GROUND_SPEED: 100, // minimum forward speed when on ground
} as const;

/**
 * Terrain point interface for slope calculations
 */
export interface TerrainPoint {
  x: number;
  y: number;
  normal: Vector2; // Surface normal vector
}

/**
 * Physics engine for handling movement, gravity, and collision detection
 */
export class PhysicsEngine {
  private gravity: Vector2;
  private deltaTime: number;

  constructor() {
    this.gravity = new Vector2(0, PHYSICS_CONSTANTS.GRAVITY);
    this.deltaTime = 0;
  }

  /**
   * Update the physics engine with the current frame time
   */
  public update(deltaTime: number): void {
    this.deltaTime = deltaTime;
  }

  /**
   * Apply gravity to a velocity vector
   */
  public applyGravity(velocity: Vector2): Vector2 {
    const gravityForce = this.gravity.clone().multiply(this.deltaTime);
    velocity.add(gravityForce);
    
    // Apply terminal velocity limit
    if (velocity.y > PHYSICS_CONSTANTS.TERMINAL_VELOCITY) {
      velocity.y = PHYSICS_CONSTANTS.TERMINAL_VELOCITY;
    }
    
    return velocity;
  }

  /**
   * Calculate jump trajectory based on current speed and jump force
   */
  public calculateJumpTrajectory(currentVelocity: Vector2, jumpForce: number = PHYSICS_CONSTANTS.JUMP_FORCE): Vector2 {
    const jumpVelocity = currentVelocity.clone();
    
    // Add upward jump force
    jumpVelocity.y = -jumpForce;
    
    // Maintain forward momentum with slight boost
    jumpVelocity.x = Math.max(jumpVelocity.x, PHYSICS_CONSTANTS.MIN_GROUND_SPEED);
    
    return jumpVelocity;
  }

  /**
   * Apply air resistance to velocity
   */
  public applyAirResistance(velocity: Vector2): Vector2 {
    velocity.multiply(PHYSICS_CONSTANTS.AIR_RESISTANCE);
    return velocity;
  }

  /**
   * Apply ground friction to velocity
   */
  public applyGroundFriction(velocity: Vector2): Vector2 {
    velocity.multiply(PHYSICS_CONSTANTS.GROUND_FRICTION);
    
    // Ensure minimum forward speed on ground
    if (velocity.x < PHYSICS_CONSTANTS.MIN_GROUND_SPEED) {
      velocity.x = PHYSICS_CONSTANTS.MIN_GROUND_SPEED;
    }
    
    return velocity;
  }

  /**
   * Calculate slope angle from terrain points
   */
  public calculateSlopeAngle(p1: TerrainPoint, p2: TerrainPoint): number {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    
    if (Math.abs(dx) < 0.001) {
      return 0; // Vertical or near-vertical slope
    }
    
    return Math.atan2(dy, dx);
  }

  /**
   * Calculate surface normal from slope angle
   */
  public calculateSurfaceNormal(slopeAngle: number): Vector2 {
    // Surface normal is perpendicular to the slope
    const normalAngle = slopeAngle - Math.PI / 2;
    return new Vector2(Math.cos(normalAngle), Math.sin(normalAngle));
  }

  /**
   * Adjust player orientation to match terrain slope
   */
  public adjustToTerrain(position: Vector2, velocity: Vector2, terrainPoints: TerrainPoint[]): {
    adjustedPosition: Vector2;
    adjustedVelocity: Vector2;
    slopeAngle: number;
    onGround: boolean;
  } {
    // Find the closest terrain points
    const closestPoint = this.findClosestTerrainPoint(position, terrainPoints);
    
    if (!closestPoint) {
      return {
        adjustedPosition: position.clone(),
        adjustedVelocity: velocity.clone(),
        slopeAngle: 0,
        onGround: false
      };
    }

    // Check if player is close enough to ground
    const groundThreshold = 10; // pixels
    const distanceToGround = Math.abs(position.y - closestPoint.y);
    const onGround = distanceToGround <= groundThreshold && velocity.y >= 0;

    let adjustedPosition = position.clone();
    let adjustedVelocity = velocity.clone();
    let slopeAngle = 0;

    if (onGround) {
      // Snap to ground
      adjustedPosition.y = closestPoint.y;
      
      // Calculate slope angle
      const nextPoint = this.findNextTerrainPoint(closestPoint, terrainPoints);
      if (nextPoint) {
        slopeAngle = this.calculateSlopeAngle(closestPoint, nextPoint);
        
        // Adjust velocity to follow slope
        const slopeDirection = new Vector2(Math.cos(slopeAngle), Math.sin(slopeAngle));
        const speed = adjustedVelocity.magnitude();
        adjustedVelocity = slopeDirection.multiply(speed);
        
        // Apply ground friction
        this.applyGroundFriction(adjustedVelocity);
      }
    }

    return {
      adjustedPosition,
      adjustedVelocity,
      slopeAngle,
      onGround
    };
  }

  /**
   * Check collision between two rectangles
   */
  public checkRectangleCollision(rect1: Rectangle, rect2: Rectangle): boolean {
    return rect1.intersects(rect2);
  }

  /**
   * Check collision between a point and a rectangle
   */
  public checkPointRectangleCollision(point: Vector2, rect: Rectangle): boolean {
    return rect.contains(point);
  }

  /**
   * Check collision between a circle and a rectangle
   */
  public checkCircleRectangleCollision(center: Vector2, radius: number, rect: Rectangle): boolean {
    // Find the closest point on the rectangle to the circle center
    const closestX = Math.max(rect.left, Math.min(center.x, rect.right));
    const closestY = Math.max(rect.top, Math.min(center.y, rect.bottom));
    
    // Calculate distance from circle center to closest point
    const distance = center.distanceTo(new Vector2(closestX, closestY));
    
    return distance <= radius;
  }

  /**
   * Integrate position and velocity over time
   */
  public integrate(position: Vector2, velocity: Vector2): Vector2 {
    const displacement = velocity.clone().multiply(this.deltaTime);
    return position.clone().add(displacement);
  }

  /**
   * Find the closest terrain point to a given position
   */
  private findClosestTerrainPoint(position: Vector2, terrainPoints: TerrainPoint[]): TerrainPoint | null {
    if (terrainPoints.length === 0) return null;

    let closest = terrainPoints[0];
    let minDistance = position.distanceTo(new Vector2(closest.x, closest.y));

    for (let i = 1; i < terrainPoints.length; i++) {
      const point = terrainPoints[i];
      const distance = position.distanceTo(new Vector2(point.x, point.y));
      
      if (distance < minDistance) {
        minDistance = distance;
        closest = point;
      }
    }

    return closest;
  }

  /**
   * Find the next terrain point in sequence
   */
  private findNextTerrainPoint(currentPoint: TerrainPoint, terrainPoints: TerrainPoint[]): TerrainPoint | null {
    const currentIndex = terrainPoints.findIndex(p => p.x === currentPoint.x && p.y === currentPoint.y);
    
    if (currentIndex === -1 || currentIndex === terrainPoints.length - 1) {
      return null;
    }
    
    return terrainPoints[currentIndex + 1];
  }

  /**
   * Validate physics calculations to prevent NaN or infinite values
   */
  public validateVector(vector: Vector2): Vector2 {
    if (!isFinite(vector.x) || isNaN(vector.x)) {
      vector.x = 0;
    }
    if (!isFinite(vector.y) || isNaN(vector.y)) {
      vector.y = 0;
    }
    return vector;
  }

  /**
   * Clamp a value between min and max
   */
  public clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }
}
