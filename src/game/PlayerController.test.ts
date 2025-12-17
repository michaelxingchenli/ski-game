import { PlayerController } from './PlayerController';
import { Player, PlayerState } from './Player';
import { PhysicsEngine, TerrainPoint } from '../engine/PhysicsEngine';
import { Vector2 } from '../utils/Vector2';

describe('PlayerController', () => {
  let player: Player;
  let physicsEngine: PhysicsEngine;
  let controller: PlayerController;

  beforeEach(() => {
    player = new Player(0, 0);
    physicsEngine = new PhysicsEngine();
    controller = new PlayerController(player, physicsEngine);
  });

  describe('constructor', () => {
    it('should initialize with player and physics engine', () => {
      expect(controller.getPlayer()).toBe(player);
    });
  });

  describe('handleJumpInput', () => {
    it('should initiate jump when player is grounded', () => {
      player.state = PlayerState.GROUNDED;
      player.velocity.set(100, 0);
      
      controller.handleJumpInput();
      
      expect(player.state).toBe(PlayerState.AIRBORNE);
      expect(player.velocity.y).toBeLessThan(0); // Should have upward velocity
      expect(player.groundContact).toBe(false);
    });

    it('should not jump when player is not grounded', () => {
      player.state = PlayerState.AIRBORNE;
      const initialVelocity = player.velocity.clone();
      
      controller.handleJumpInput();
      
      expect(player.velocity.x).toBe(initialVelocity.x);
      expect(player.velocity.y).toBe(initialVelocity.y);
    });
  });

  describe('handleFlipStart', () => {
    it('should initiate flip when player is airborne', () => {
      player.state = PlayerState.AIRBORNE;
      
      controller.handleFlipStart();
      
      expect(player.state).toBe(PlayerState.FLIPPING);
      expect(player.isFlipping).toBe(true);
      expect(player.flipProgress).toBe(0);
    });

    it('should not flip when player is grounded', () => {
      player.state = PlayerState.GROUNDED;
      
      controller.handleFlipStart();
      
      expect(player.state).toBe(PlayerState.GROUNDED);
      expect(player.isFlipping).toBe(false);
    });
  });

  describe('update', () => {
    it('should update player position based on velocity', () => {
      player.velocity.set(100, 0);
      const initialPosition = player.position.clone();
      
      controller.update(16); // 16ms frame time
      
      expect(player.position.x).toBeGreaterThan(initialPosition.x);
    });

    it('should update collision bounds', () => {
      player.position.set(100, 200);
      player.velocity.set(50, 0);
      
      controller.update(16);
      
      // Bounds should be updated to match new position
      const expectedX = player.position.x - player.width / 2;
      const expectedY = player.position.y - player.height / 2;
      expect(player.bounds.x).toBeCloseTo(expectedX, 1);
      expect(player.bounds.y).toBeCloseTo(expectedY, 1);
    });
  });

  describe('state transitions', () => {
    it('should transition from grounded to airborne when leaving ground', () => {
      player.state = PlayerState.GROUNDED;
      player.velocity.set(100, 50); // Moving up and forward
      
      // Create terrain that doesn't support the player
      const terrainPoints: TerrainPoint[] = [
        { x: 0, y: 100, normal: new Vector2(0, -1) }, // Ground is below player
      ];
      
      controller.update(16, terrainPoints);
      
      expect(player.state).toBe(PlayerState.AIRBORNE);
    });

    it('should transition from airborne to grounded on valid landing', () => {
      player.state = PlayerState.AIRBORNE;
      player.position.set(0, 90); // Just above ground
      player.velocity.set(100, 10); // Moving down
      player.rotation = 0; // Upright
      
      // Create terrain at ground level
      const terrainPoints: TerrainPoint[] = [
        { x: 0, y: 100, normal: new Vector2(0, -1) },
      ];
      
      controller.update(16, terrainPoints);
      
      expect(player.state).toBe(PlayerState.GROUNDED);
      expect(player.groundContact).toBe(true);
    });

    it('should transition to crashed on invalid landing', () => {
      player.state = PlayerState.AIRBORNE;
      player.position.set(0, 90);
      player.velocity.set(100, 10);
      player.rotation = Math.PI; // Upside down
      
      const terrainPoints: TerrainPoint[] = [
        { x: 0, y: 100, normal: new Vector2(0, -1) },
      ];
      
      controller.update(16, terrainPoints);
      
      expect(player.state).toBe(PlayerState.CRASHED);
    });
  });

  describe('flip mechanics', () => {
    it('should complete flip rotation over time', () => {
      player.state = PlayerState.FLIPPING;
      player.isFlipping = true;
      player.flipStartTime = 0;
      player.flipStartRotation = 0;
      player.flipTargetRotation = 2 * Math.PI;
      
      // Update halfway through flip duration
      controller.update(400); // 400ms of 800ms flip duration
      
      expect(player.flipProgress).toBeCloseTo(0.5, 1);
      expect(player.rotation).toBeCloseTo(Math.PI, 1); // Halfway rotation
    });

    it('should handle successful flip landing', () => {
      // Start with airborne player
      player.state = PlayerState.AIRBORNE;
      player.position.set(0, 50);
      player.velocity.set(100, 0);
      
      // Initiate flip
      controller.handleFlipStart();
      expect(player.state).toBe(PlayerState.FLIPPING);
      
      // Simulate most of the flip duration (720ms out of 800ms)
      for (let i = 0; i < 45; i++) { // 45 * 16ms = 720ms
        controller.update(16, []);
      }
      
      // Now player should be near the end of flip, position them near ground
      player.position.set(0, 95);
      player.velocity.set(100, 5); // Moving down slowly
      
      const terrainPoints: TerrainPoint[] = [
        { x: 0, y: 100, normal: new Vector2(0, -1) },
      ];
      
      // Final update should land successfully
      controller.update(16, terrainPoints);
      
      expect(player.state).toBe(PlayerState.GROUNDED);
      expect(player.isFlipping).toBe(false);
    });

    it('should crash on incomplete flip landing', () => {
      player.state = PlayerState.FLIPPING;
      player.position.set(0, 90);
      player.velocity.set(100, 10);
      player.flipProgress = 0.3; // Incomplete flip
      
      const terrainPoints: TerrainPoint[] = [
        { x: 0, y: 100, normal: new Vector2(0, -1) },
      ];
      
      controller.update(16, terrainPoints);
      
      expect(player.state).toBe(PlayerState.CRASHED);
    });
  });

  describe('state checking methods', () => {
    it('should correctly identify crashed state', () => {
      player.state = PlayerState.CRASHED;
      expect(controller.isCrashed()).toBe(true);
      
      player.state = PlayerState.GROUNDED;
      expect(controller.isCrashed()).toBe(false);
    });

    it('should correctly identify flipping state', () => {
      player.state = PlayerState.FLIPPING;
      expect(controller.isFlipping()).toBe(true);
      
      player.state = PlayerState.AIRBORNE;
      expect(controller.isFlipping()).toBe(false);
    });

    it('should correctly identify grounded state', () => {
      player.state = PlayerState.GROUNDED;
      expect(controller.isGrounded()).toBe(true);
      
      player.state = PlayerState.AIRBORNE;
      expect(controller.isGrounded()).toBe(false);
    });
  });

  describe('reset', () => {
    it('should reset player and controller state', () => {
      // Modify state
      player.position.set(500, 600);
      player.state = PlayerState.CRASHED;
      
      controller.reset();
      
      expect(player.position.x).toBe(0);
      expect(player.position.y).toBe(0);
      expect(player.state).toBe(PlayerState.GROUNDED);
    });
  });
});
