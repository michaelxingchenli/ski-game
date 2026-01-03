import { PlayerController } from './PlayerController';
import { Player, PlayerState } from './Player';
import { PhysicsEngine, TerrainPoint } from '../engine/PhysicsEngine';
import { Vector2 } from '../utils/Vector2';
import { ObstacleSystem } from './ObstacleSystem';
import { Rectangle } from '../utils/Rectangle';
import * as fc from 'fast-check';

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

  describe('obstacle collision', () => {
    let obstacleSystem: ObstacleSystem;

    beforeEach(() => {
      obstacleSystem = new ObstacleSystem({ collisionEnabled: true });
      controller.setObstacleSystem(obstacleSystem);
    });

    it('should have obstacle system set correctly', () => {
      expect(controller.getObstacleSystem()).toBe(obstacleSystem);
    });

    it('should call obstacle collision check during update', () => {
      // Create a spy on the checkCollisions method
      const checkCollisionsSpy = jest.spyOn(obstacleSystem, 'checkCollisions');
      
      player.state = PlayerState.GROUNDED;
      controller.update(16);
      
      expect(checkCollisionsSpy).toHaveBeenCalledWith(player.bounds);
      
      checkCollisionsSpy.mockRestore();
    });

    it('should crash when colliding with obstacle', () => {
      // Create a simple test by directly adding an obstacle to the system
      const testObstacle = {
        id: 'test_obstacle',
        position: new Vector2(0, 100),
        type: 'tree' as any,
        bounds: new Rectangle(-10, 80, 20, 40), // Obstacle bounds
        sprite: 'tree'
      };
      
      // Manually add obstacle to the system's active obstacles
      const activeObstacles = (obstacleSystem as any).activeObstacles;
      activeObstacles.set('test_obstacle', testObstacle);
      
      // Position player to overlap with obstacle bounds
      player.position.set(0, 100);
      player.state = PlayerState.AIRBORNE; // Use airborne to avoid terrain adjustment
      player.updateBounds();
      

      
      // Verify bounds overlap before testing
      expect(player.bounds.intersects(testObstacle.bounds)).toBe(true);
      
      // Test collision detection directly
      const collision = obstacleSystem.checkCollisions(player.bounds);
      expect(collision).toBe(testObstacle);
      
      // Mock the collision check to return the obstacle
      const checkCollisionsSpy = jest.spyOn(obstacleSystem, 'checkCollisions').mockReturnValue(testObstacle);
      
      controller.update(16);
      
      expect(player.state).toBe(PlayerState.CRASHED);
      
      checkCollisionsSpy.mockRestore();
    });

    it('should not crash when collision detection is disabled', () => {
      const disabledSystem = new ObstacleSystem({ 
        collisionEnabled: false, 
        obstacleChance: 1.0 
      });
      controller.setObstacleSystem(disabledSystem);
      
      const mockGetHeight = () => 100;
      const obstacles = disabledSystem.createObstaclesForSegment('test', -50, 50, mockGetHeight);
      
      if (obstacles.length > 0) {
        const obstacle = obstacles[0];
        player.position.set(obstacle.position.x, obstacle.position.y);
        player.state = PlayerState.GROUNDED;
        player.updateBounds();
        
        controller.update(16);
        
        expect(player.state).toBe(PlayerState.GROUNDED);
      } else {
        // If no obstacles, just verify collision is disabled
        expect(disabledSystem.getConfig().collisionEnabled).toBe(false);
      }
    });

    it('should not check collisions when already crashed', () => {
      player.state = PlayerState.CRASHED;
      const initialVelocity = player.velocity.clone();
      
      // Create obstacle
      const mockGetHeight = () => 100;
      obstacleSystem.createObstaclesForSegment('test', -10, 10, mockGetHeight);
      
      player.position.set(0, 100);
      player.updateBounds();
      
      controller.update(16);
      
      // Should remain crashed and not apply additional collision effects
      expect(player.state).toBe(PlayerState.CRASHED);
    });

    it('should apply collision physics effects', () => {
      // Create a test obstacle directly
      const testObstacle = {
        id: 'test_obstacle_2',
        position: new Vector2(50, 100),
        type: 'rock' as any,
        bounds: new Rectangle(30, 75, 40, 25), // Rock bounds
        sprite: 'rock'
      };
      
      // Manually add obstacle to the system
      const activeObstacles = (obstacleSystem as any).activeObstacles;
      activeObstacles.set('test_obstacle_2', testObstacle);
      
      // Position player to collide with obstacle
      player.position.set(50, 100);
      player.velocity.set(100, 0);
      player.state = PlayerState.AIRBORNE; // Use airborne to avoid terrain adjustment
      player.updateBounds();
      
      const initialVelocity = player.velocity.clone();
      
      // Verify collision will occur
      expect(player.bounds.intersects(testObstacle.bounds)).toBe(true);
      
      // Mock the collision check to return the obstacle
      const checkCollisionsSpy = jest.spyOn(obstacleSystem, 'checkCollisions').mockReturnValue(testObstacle);
      
      controller.update(16);
      
      expect(player.state).toBe(PlayerState.CRASHED);
      // Velocity should be modified by collision
      expect(player.velocity.x).not.toBe(initialVelocity.x);
      expect(player.velocity.y).not.toBe(initialVelocity.y);
      
      checkCollisionsSpy.mockRestore();
    });

    it('should set and get obstacle system correctly', () => {
      const newObstacleSystem = new ObstacleSystem();
      controller.setObstacleSystem(newObstacleSystem);
      
      expect(controller.getObstacleSystem()).toBe(newObstacleSystem);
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

  describe('Property-Based Tests', () => {
    /**
     * **Feature: downhill-ski-game, Property 2: Flip Initiation**
     * For any valid game state, long press input should initiate flip rotation when the player is airborne
     * **Validates: Requirements 1.2**
     */
    it('should initiate flip when player is airborne (property test)', () => {
      fc.assert(
        fc.property(
          // Generate arbitrary airborne player states
          fc.record({
            position: fc.record({
              x: fc.float({ min: -1000, max: Math.fround(1000) }),
              y: fc.float({ min: -500, max: Math.fround(500) })
            }),
            velocity: fc.record({
              x: fc.float({ min: -500, max: Math.fround(500) }),
              y: fc.float({ min: -200, max: Math.fround(200) })
            }),
            rotation: fc.float({ min: 0, max: Math.fround(2 * Math.PI) })
          }),
          (playerData) => {
            // Setup: Create fresh player and controller for each test
            const testPlayer = new Player(playerData.position.x, playerData.position.y);
            const testPhysicsEngine = new PhysicsEngine();
            const testController = new PlayerController(testPlayer, testPhysicsEngine);
            
            // Set player to airborne state with generated properties
            testPlayer.state = PlayerState.AIRBORNE;
            testPlayer.velocity.set(playerData.velocity.x, playerData.velocity.y);
            testPlayer.rotation = playerData.rotation;
            testPlayer.groundContact = false;
            testPlayer.isFlipping = false;
            
            // Capture initial state
            const initialRotation = testPlayer.rotation;
            const initialVelocity = testPlayer.velocity.clone();
            const initialPosition = testPlayer.position.clone();
            
            // Action: Handle flip start input
            testController.handleFlipStart();
            
            // Assertions: Verify flip was initiated
            expect(testPlayer.state).toBe(PlayerState.FLIPPING);
            expect(testPlayer.isFlipping).toBe(true);
            expect(testPlayer.flipProgress).toBe(0);
            expect(testPlayer.flipStartRotation).toBe(initialRotation);
            expect(testPlayer.flipTargetRotation).toBe(initialRotation + 2 * Math.PI);
            
            // Verify position and velocity are preserved during flip initiation
            expect(testPlayer.position.x).toBeCloseTo(initialPosition.x, 5);
            expect(testPlayer.position.y).toBeCloseTo(initialPosition.y, 5);
            expect(testPlayer.velocity.x).toBeCloseTo(initialVelocity.x, 5);
            expect(testPlayer.velocity.y).toBeCloseTo(initialVelocity.y, 5);
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * Property test to verify flip is NOT initiated when player is not airborne
     */
    it('should NOT initiate flip when player is not airborne (property test)', () => {
      fc.assert(
        fc.property(
          // Generate non-airborne states
          fc.oneof(
            fc.constant(PlayerState.GROUNDED),
            fc.constant(PlayerState.CRASHED),
            fc.constant(PlayerState.FLIPPING)
          ),
          fc.record({
            position: fc.record({
              x: fc.float({ min: -1000, max: Math.fround(1000) }),
              y: fc.float({ min: -500, max: Math.fround(500) })
            }),
            velocity: fc.record({
              x: fc.float({ min: -500, max: Math.fround(500) }),
              y: fc.float({ min: -200, max: Math.fround(200) })
            }),
            rotation: fc.float({ min: 0, max: Math.fround(2 * Math.PI) })
          }),
          (nonAirborneState, playerData) => {
            // Setup: Create fresh player and controller for each test
            const testPlayer = new Player(playerData.position.x, playerData.position.y);
            const testPhysicsEngine = new PhysicsEngine();
            const testController = new PlayerController(testPlayer, testPhysicsEngine);
            
            // Set player to non-airborne state
            testPlayer.state = nonAirborneState;
            testPlayer.velocity.set(playerData.velocity.x, playerData.velocity.y);
            testPlayer.rotation = playerData.rotation;
            
            // For grounded state, set appropriate ground contact
            if (nonAirborneState === PlayerState.GROUNDED) {
              testPlayer.groundContact = true;
            }
            
            // Capture initial state
            const initialState = testPlayer.state;
            const initialIsFlipping = testPlayer.isFlipping;
            
            // Action: Attempt to handle flip start input
            testController.handleFlipStart();
            
            // Assertions: Verify flip was NOT initiated
            expect(testPlayer.state).toBe(initialState);
            expect(testPlayer.isFlipping).toBe(initialIsFlipping);
            
            // If not already flipping, should remain not flipping
            if (nonAirborneState !== PlayerState.FLIPPING) {
              expect(testPlayer.isFlipping).toBe(false);
              expect(testPlayer.flipProgress).toBe(0);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
