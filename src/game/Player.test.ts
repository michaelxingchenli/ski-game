import { Player, PlayerState } from './Player';
import { Vector2 } from '../utils/Vector2';

describe('Player', () => {
  let player: Player;

  beforeEach(() => {
    player = new Player(100, 200);
  });

  describe('constructor', () => {
    it('should initialize player with correct default values', () => {
      const newPlayer = new Player();
      expect(newPlayer.position.x).toBe(0);
      expect(newPlayer.position.y).toBe(0);
      expect(newPlayer.velocity.x).toBe(0);
      expect(newPlayer.velocity.y).toBe(0);
      expect(newPlayer.rotation).toBe(0);
      expect(newPlayer.state).toBe(PlayerState.GROUNDED);
      expect(newPlayer.isFlipping).toBe(false);
      expect(newPlayer.groundContact).toBe(true);
    });

    it('should initialize player with provided position', () => {
      expect(player.position.x).toBe(100);
      expect(player.position.y).toBe(200);
    });

    it('should initialize bounds correctly', () => {
      expect(player.bounds.x).toBe(100 - player.width / 2);
      expect(player.bounds.y).toBe(200 - player.height / 2);
      expect(player.bounds.width).toBe(player.width);
      expect(player.bounds.height).toBe(player.height);
    });
  });

  describe('updateBounds', () => {
    it('should update bounds based on current position', () => {
      player.position.set(150, 250);
      player.updateBounds();
      
      expect(player.bounds.x).toBe(150 - player.width / 2);
      expect(player.bounds.y).toBe(250 - player.height / 2);
    });
  });

  describe('getCenter', () => {
    it('should return the center position', () => {
      const center = player.getCenter();
      expect(center.x).toBe(100);
      expect(center.y).toBe(200);
      expect(center).not.toBe(player.position); // Should be a clone
    });
  });

  describe('isValidLandingAngle', () => {
    it('should return true for upright landing (0 rotation)', () => {
      player.rotation = 0;
      expect(player.isValidLandingAngle(0)).toBe(true);
    });

    it('should return true for landing within tolerance', () => {
      player.rotation = Math.PI / 8; // 22.5 degrees
      expect(player.isValidLandingAngle(0)).toBe(true);
    });

    it('should return false for landing outside tolerance', () => {
      player.rotation = Math.PI / 2; // 90 degrees
      expect(player.isValidLandingAngle(0)).toBe(false);
    });

    it('should handle slope angles correctly', () => {
      const slopeAngle = Math.PI / 6; // 30 degrees
      player.rotation = slopeAngle + Math.PI / 8; // Within tolerance of slope
      expect(player.isValidLandingAngle(slopeAngle)).toBe(true);
    });

    it('should handle rotation wrap-around correctly', () => {
      player.rotation = 2 * Math.PI - Math.PI / 8; // Close to 0 but wrapped
      expect(player.isValidLandingAngle(0)).toBe(true);
    });
  });

  describe('reset', () => {
    it('should reset all player properties to initial state', () => {
      // Modify player state
      player.position.set(500, 600);
      player.velocity.set(100, -200);
      player.rotation = Math.PI;
      player.state = PlayerState.CRASHED;
      player.isFlipping = true;
      player.groundContact = false;
      player.flipProgress = 0.5;

      // Reset
      player.reset();

      // Check all properties are reset
      expect(player.position.x).toBe(0);
      expect(player.position.y).toBe(0);
      expect(player.velocity.x).toBe(0);
      expect(player.velocity.y).toBe(0);
      expect(player.rotation).toBe(0);
      expect(player.state).toBe(PlayerState.GROUNDED);
      expect(player.isFlipping).toBe(false);
      expect(player.groundContact).toBe(true);
      expect(player.flipProgress).toBe(0);
    });
  });

  describe('clone', () => {
    it('should create an exact copy of the player', () => {
      // Set up player state
      player.velocity.set(50, -100);
      player.rotation = Math.PI / 4;
      player.state = PlayerState.AIRBORNE;
      player.isFlipping = true;
      player.flipProgress = 0.3;

      const cloned = player.clone();

      // Check all properties are copied
      expect(cloned.position.x).toBe(player.position.x);
      expect(cloned.position.y).toBe(player.position.y);
      expect(cloned.velocity.x).toBe(player.velocity.x);
      expect(cloned.velocity.y).toBe(player.velocity.y);
      expect(cloned.rotation).toBe(player.rotation);
      expect(cloned.state).toBe(player.state);
      expect(cloned.isFlipping).toBe(player.isFlipping);
      expect(cloned.flipProgress).toBe(player.flipProgress);

      // Check they are separate instances
      expect(cloned).not.toBe(player);
      expect(cloned.position).not.toBe(player.position);
      expect(cloned.velocity).not.toBe(player.velocity);
    });
  });
});
