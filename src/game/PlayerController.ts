import { Player, PlayerState } from './Player';
import { PhysicsEngine, PHYSICS_CONSTANTS, TerrainPoint } from '../engine/PhysicsEngine';
import { Vector2 } from '../utils/Vector2';
import { ObstacleSystem } from './ObstacleSystem';
import { Obstacle } from '../terrain/TerrainGenerator';

/**
 * Player controller that manages skiing mechanics and state transitions
 */
export class PlayerController {
  private player: Player;
  private physicsEngine: PhysicsEngine;
  private obstacleSystem: ObstacleSystem | null = null;
  private currentTime: number = 0;
  
  // Jump mechanics
  private jumpInputTime: number = 0;
  private maxJumpHoldTime: number = 500; // milliseconds
  private minJumpForce: number = PHYSICS_CONSTANTS.JUMP_FORCE * 0.7;
  private maxJumpForce: number = PHYSICS_CONSTANTS.JUMP_FORCE * 1.3;
  
  // Flip mechanics
  private flipRotationSpeed: number = 2 * Math.PI / 800; // radians per millisecond (full rotation in 800ms)

  constructor(player: Player, physicsEngine: PhysicsEngine, obstacleSystem?: ObstacleSystem) {
    this.player = player;
    this.physicsEngine = physicsEngine;
    this.obstacleSystem = obstacleSystem || null;
  }

  /**
   * Update the player controller
   * @param deltaTime Time elapsed since last update in milliseconds
   * @param terrainPoints Current terrain points for collision detection
   */
  public update(deltaTime: number, terrainPoints: TerrainPoint[] = []): void {
    this.currentTime += deltaTime;
    
    // Update physics engine
    this.physicsEngine.update(deltaTime);
    
    // Handle state-specific updates
    switch (this.player.state) {
      case PlayerState.GROUNDED:
        this.updateGroundedState(deltaTime, terrainPoints);
        break;
      case PlayerState.AIRBORNE:
        this.updateAirborneState(deltaTime, terrainPoints);
        break;
      case PlayerState.FLIPPING:
        this.updateFlippingState(deltaTime, terrainPoints);
        break;
      case PlayerState.CRASHED:
        this.updateCrashedState(deltaTime);
        break;
    }
    
    // Update player position based on velocity
    this.player.position = this.physicsEngine.integrate(this.player.position, this.player.velocity);
    
    // Update collision bounds
    this.player.updateBounds();
    
    // Check for obstacle collisions after position update (only if not already crashed)
    if (this.player.state !== PlayerState.CRASHED) {
      this.checkObstacleCollisions();
    }
    
    // Validate physics calculations
    this.player.velocity = this.physicsEngine.validateVector(this.player.velocity);
    this.player.position = this.physicsEngine.validateVector(this.player.position);
  }

  /**
   * Handle jump input with variable height based on timing
   */
  public handleJumpInput(): void {
    if (this.player.state === PlayerState.GROUNDED) {
      this.jumpInputTime = this.currentTime;
      this.initiateJump();
    }
  }

  /**
   * Handle flip start input
   */
  public handleFlipStart(): void {
    if (this.player.state === PlayerState.AIRBORNE) {
      this.initiateFlip();
    }
  }

  /**
   * Handle flip end input
   */
  public handleFlipEnd(): void {
    // Flip continues until landing - this is mainly for input cleanup
    if (this.player.state === PlayerState.FLIPPING) {
      // Could add early flip termination logic here if needed
    }
  }

  /**
   * Update grounded state
   */
  private updateGroundedState(deltaTime: number, terrainPoints: TerrainPoint[]): void {
    // Apply ground friction
    this.physicsEngine.applyGroundFriction(this.player.velocity);
    
    // Adjust to terrain
    const terrainResult = this.physicsEngine.adjustToTerrain(
      this.player.position, 
      this.player.velocity, 
      terrainPoints
    );
    
    this.player.position = terrainResult.adjustedPosition;
    this.player.velocity = terrainResult.adjustedVelocity;
    this.player.groundContact = terrainResult.onGround;
    
    // Update rotation to match slope
    this.player.rotation = terrainResult.slopeAngle;
    
    // Check if we've left the ground
    if (!terrainResult.onGround && this.player.velocity.y > 0) {
      this.transitionToAirborne();
    }
  }

  /**
   * Update airborne state
   */
  private updateAirborneState(deltaTime: number, terrainPoints: TerrainPoint[]): void {
    // Apply gravity and air resistance
    this.physicsEngine.applyGravity(this.player.velocity);
    this.physicsEngine.applyAirResistance(this.player.velocity);
    
    // Check for ground contact
    const terrainResult = this.physicsEngine.adjustToTerrain(
      this.player.position, 
      this.player.velocity, 
      terrainPoints
    );
    
    if (terrainResult.onGround && this.player.velocity.y >= 0) {
      this.handleLanding(terrainResult.slopeAngle);
    }
  }

  /**
   * Update flipping state
   */
  private updateFlippingState(deltaTime: number, terrainPoints: TerrainPoint[]): void {
    // Apply gravity and air resistance
    this.physicsEngine.applyGravity(this.player.velocity);
    this.physicsEngine.applyAirResistance(this.player.velocity);
    
    // Update flip rotation
    const flipElapsed = this.currentTime - this.player.flipStartTime;
    this.player.flipProgress = Math.min(flipElapsed / this.player.flipDuration, 1.0);
    
    // Calculate current rotation based on flip progress
    const rotationDelta = this.player.flipTargetRotation - this.player.flipStartRotation;
    this.player.rotation = this.player.flipStartRotation + (rotationDelta * this.player.flipProgress);
    
    // Check for ground contact
    const terrainResult = this.physicsEngine.adjustToTerrain(
      this.player.position, 
      this.player.velocity, 
      terrainPoints
    );
    
    if (terrainResult.onGround && this.player.velocity.y >= 0) {
      this.handleFlipLanding(terrainResult.slopeAngle);
    }
  }

  /**
   * Update crashed state
   */
  private updateCrashedState(_deltaTime: number): void {
    // Apply gravity to make player fall
    this.physicsEngine.applyGravity(this.player.velocity);
    
    // Gradually slow down horizontal movement
    this.player.velocity.x *= 0.95;
  }

  /**
   * Initiate a jump with variable height based on input timing
   */
  private initiateJump(): void {
    // Calculate jump force based on how long the input was held
    // (This is a simplified version - in a real implementation, you might track hold duration)
    const jumpForce = this.calculateJumpForce();
    
    // Apply jump velocity
    this.player.velocity = this.physicsEngine.calculateJumpTrajectory(this.player.velocity, jumpForce);
    
    // Transition to airborne state
    this.transitionToAirborne();
  }

  /**
   * Calculate jump force based on input timing
   */
  private calculateJumpForce(): number {
    // For now, return base jump force
    // In a more complex implementation, this could vary based on input hold time
    return PHYSICS_CONSTANTS.JUMP_FORCE;
  }

  /**
   * Initiate a flip rotation
   */
  private initiateFlip(): void {
    this.player.state = PlayerState.FLIPPING;
    this.player.isFlipping = true;
    this.player.flipStartTime = this.currentTime;
    this.player.flipStartRotation = this.player.rotation;
    this.player.flipTargetRotation = this.player.rotation + 2 * Math.PI; // Full 360-degree rotation
    this.player.flipProgress = 0;
  }

  /**
   * Transition to airborne state
   */
  private transitionToAirborne(): void {
    this.player.state = PlayerState.AIRBORNE;
    this.player.groundContact = false;
  }

  /**
   * Handle normal landing (not from flip)
   */
  private handleLanding(slopeAngle: number): void {
    // Check if landing angle is valid
    if (this.player.isValidLandingAngle(slopeAngle)) {
      // Successful landing
      this.player.state = PlayerState.GROUNDED;
      this.player.groundContact = true;
      this.player.rotation = slopeAngle; // Match terrain slope
    } else {
      // Crash due to bad landing angle
      this.transitionToCrashed();
    }
  }

  /**
   * Handle landing from a flip
   */
  private handleFlipLanding(slopeAngle: number): void {
    // Check if flip was completed and landing angle is valid
    const flipCompleted = this.player.flipProgress >= 0.8; // Allow some tolerance
    const validLanding = this.player.isValidLandingAngle(slopeAngle);
    
    if (flipCompleted && validLanding) {
      // Successful flip landing
      this.player.state = PlayerState.GROUNDED;
      this.player.groundContact = true;
      this.player.isFlipping = false;
      this.player.flipProgress = 0;
      this.player.rotation = slopeAngle; // Match terrain slope
      
      // Flip success callback could be added here for scoring
      this.onFlipSuccess();
    } else {
      // Crash due to incomplete flip or bad landing
      this.transitionToCrashed();
    }
  }

  /**
   * Transition to crashed state
   */
  private transitionToCrashed(): void {
    this.player.state = PlayerState.CRASHED;
    this.player.groundContact = false;
    this.player.isFlipping = false;
    this.player.flipProgress = 0;
    
    // Add some crash physics (bounce, spin, etc.)
    this.player.velocity.y = Math.min(this.player.velocity.y, -100); // Bounce up slightly
    this.player.velocity.x *= 0.5; // Reduce forward momentum
  }

  /**
   * Check for collisions with obstacles and handle crashes
   */
  private checkObstacleCollisions(): void {
    if (!this.obstacleSystem) {
      return;
    }

    const collision = this.obstacleSystem.checkCollisions(this.player.bounds);
    if (collision) {
      this.handleObstacleCollision(collision);
    }
  }

  /**
   * Handle collision with an obstacle
   */
  private handleObstacleCollision(obstacle: Obstacle): void {
    // Immediately transition to crashed state
    this.transitionToCrashed();
    
    // Add collision-specific physics effects
    const collisionDirection = new Vector2(
      this.player.position.x - obstacle.position.x,
      this.player.position.y - obstacle.position.y
    ).normalize();
    
    // Apply collision impulse
    const collisionForce = 200;
    this.player.velocity.x += collisionDirection.x * collisionForce;
    this.player.velocity.y += Math.abs(collisionDirection.y) * collisionForce * 0.5; // Bounce up
    
    // Add some rotation for dramatic effect
    this.player.rotation += Math.PI * 0.5; // 90 degree spin
  }

  /**
   * Handle successful flip completion
   */
  private onFlipSuccess(): void {
    // This method can be extended to trigger scoring, effects, etc.
    // For now, it's a placeholder for flip success logic
  }

  /**
   * Get the current player instance
   */
  public getPlayer(): Player {
    return this.player;
  }

  /**
   * Check if the player is crashed
   */
  public isCrashed(): boolean {
    return this.player.state === PlayerState.CRASHED;
  }

  /**
   * Check if the player is performing a flip
   */
  public isFlipping(): boolean {
    return this.player.state === PlayerState.FLIPPING;
  }

  /**
   * Check if the player is on the ground
   */
  public isGrounded(): boolean {
    return this.player.state === PlayerState.GROUNDED;
  }

  /**
   * Set the obstacle system for collision detection
   */
  public setObstacleSystem(obstacleSystem: ObstacleSystem): void {
    this.obstacleSystem = obstacleSystem;
  }

  /**
   * Get the current obstacle system
   */
  public getObstacleSystem(): ObstacleSystem | null {
    return this.obstacleSystem;
  }

  /**
   * Reset the player controller to initial state
   */
  public reset(): void {
    this.player.reset();
    this.currentTime = 0;
    this.jumpInputTime = 0;
  }
}
