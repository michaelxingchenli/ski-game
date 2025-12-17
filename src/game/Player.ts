import { Vector2 } from '../utils/Vector2';
import { Rectangle } from '../utils/Rectangle';

/**
 * Player state enumeration for the skiing state machine
 */
export enum PlayerState {
  GROUNDED = "grounded",
  AIRBORNE = "airborne", 
  FLIPPING = "flipping",
  CRASHED = "crashed"
}

/**
 * Player entity representing the skiing character
 */
export class Player {
  public position: Vector2;
  public velocity: Vector2;
  public rotation: number; // in radians
  public state: PlayerState;
  public flipProgress: number; // 0-1 for flip animation progress
  public isFlipping: boolean;
  public groundContact: boolean;
  public bounds: Rectangle; // collision bounds
  
  // Player dimensions
  public readonly width: number = 20;
  public readonly height: number = 30;
  
  // Flip tracking
  public flipStartRotation: number = 0;
  public flipTargetRotation: number = 0;
  public flipStartTime: number = 0;
  public flipDuration: number = 800; // milliseconds for a complete flip
  
  // Landing angle tolerance for successful flips (in radians)
  public readonly landingAngleTolerance: number = Math.PI / 6; // 30 degrees

  constructor(x: number = 0, y: number = 0) {
    this.position = new Vector2(x, y);
    this.velocity = new Vector2(0, 0);
    this.rotation = 0;
    this.state = PlayerState.GROUNDED;
    this.flipProgress = 0;
    this.isFlipping = false;
    this.groundContact = true;
    this.bounds = new Rectangle(x - this.width / 2, y - this.height / 2, this.width, this.height);
  }

  /**
   * Update the player's collision bounds based on current position
   */
  public updateBounds(): void {
    this.bounds.set(
      this.position.x - this.width / 2,
      this.position.y - this.height / 2,
      this.width,
      this.height
    );
  }

  /**
   * Get the center position of the player
   */
  public getCenter(): Vector2 {
    return this.position.clone();
  }

  /**
   * Check if the player is in a valid landing orientation
   * @param slopeAngle The angle of the terrain slope
   * @returns true if landing angle is within tolerance
   */
  public isValidLandingAngle(slopeAngle: number = 0): boolean {
    // Normalize rotation to 0-2π range
    const normalizedRotation = ((this.rotation % (2 * Math.PI)) + (2 * Math.PI)) % (2 * Math.PI);
    
    // Calculate the difference between player rotation and slope angle
    const targetAngle = slopeAngle;
    const angleDifference = Math.abs(normalizedRotation - targetAngle);
    
    // Check if within tolerance (considering wrap-around at 2π)
    const wrappedDifference = Math.min(angleDifference, 2 * Math.PI - angleDifference);
    
    return wrappedDifference <= this.landingAngleTolerance;
  }

  /**
   * Reset the player to initial state
   */
  public reset(): void {
    this.position.set(0, 0);
    this.velocity.set(0, 0);
    this.rotation = 0;
    this.state = PlayerState.GROUNDED;
    this.flipProgress = 0;
    this.isFlipping = false;
    this.groundContact = true;
    this.flipStartRotation = 0;
    this.flipTargetRotation = 0;
    this.flipStartTime = 0;
    this.updateBounds();
  }

  /**
   * Clone the player state for testing or state management
   */
  public clone(): Player {
    const cloned = new Player(this.position.x, this.position.y);
    cloned.velocity = this.velocity.clone();
    cloned.rotation = this.rotation;
    cloned.state = this.state;
    cloned.flipProgress = this.flipProgress;
    cloned.isFlipping = this.isFlipping;
    cloned.groundContact = this.groundContact;
    cloned.flipStartRotation = this.flipStartRotation;
    cloned.flipTargetRotation = this.flipTargetRotation;
    cloned.flipStartTime = this.flipStartTime;
    cloned.updateBounds();
    return cloned;
  }
}
