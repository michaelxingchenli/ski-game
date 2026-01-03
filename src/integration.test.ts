/**
 * Integration test to verify long press flip functionality
 */

import { InputManager } from './engine/InputManager';
import { PlayerController } from './game/PlayerController';
import { Player, PlayerState } from './game/Player';
import { PhysicsEngine } from './engine/PhysicsEngine';

// Mock performance.now for consistent timing
const mockPerformanceNow = jest.fn();
Object.defineProperty(global, 'performance', {
  value: { now: mockPerformanceNow },
  writable: true
});

// Mock setTimeout for long press testing
jest.useFakeTimers();

describe('Long Press Flip Integration Test', () => {
  let canvas: HTMLCanvasElement;
  let player: Player;
  let physicsEngine: PhysicsEngine;
  let playerController: PlayerController;
  let inputManager: InputManager;

  beforeEach(() => {
    // Create mock canvas
    canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 600;
    
    canvas.getBoundingClientRect = jest.fn(() => ({
      left: 0,
      top: 0,
      width: 800,
      height: 600,
      right: 800,
      bottom: 600,
      x: 0,
      y: 0,
      toJSON: () => {}
    }));

    // Create game systems
    player = new Player(100, 200);
    physicsEngine = new PhysicsEngine();
    playerController = new PlayerController(player, physicsEngine);
    inputManager = new InputManager(canvas);

    // Set player to airborne state (required for flip)
    player.state = PlayerState.AIRBORNE;
    player.velocity.set(150, -50);
    player.groundContact = false;
    player.isFlipping = false;

    mockPerformanceNow.mockReturnValue(0);
  });

  afterEach(() => {
    inputManager.destroy();
    jest.clearAllMocks();
    jest.clearAllTimers();
  });

  it('should complete the full long press flip flow', () => {
    // Set up callbacks that connect InputManager to PlayerController
    const jumpCallback = jest.fn(() => {
      playerController.handleJumpInput();
    });
    
    const flipStartCallback = jest.fn(() => {
      playerController.handleFlipStart();
    });
    
    const flipEndCallback = jest.fn(() => {
      playerController.handleFlipEnd();
    });

    inputManager.setCallbacks({
      onJump: jumpCallback,
      onFlipStart: flipStartCallback,
      onFlipEnd: flipEndCallback
    });

    // Verify initial state
    expect(player.state).toBe(PlayerState.AIRBORNE);
    expect(player.isFlipping).toBe(false);

    // Simulate long press (keyboard)
    mockPerformanceNow.mockReturnValue(0);
    const keyDownEvent = new KeyboardEvent('keydown', { code: 'Space' });
    document.dispatchEvent(keyDownEvent);

    // Verify press is detected
    expect(inputManager.isPressed()).toBe(true);
    expect(inputManager.isLongPress()).toBe(false);

    // Fast-forward time to trigger long press (300ms threshold)
    mockPerformanceNow.mockReturnValue(350);
    jest.advanceTimersByTime(300);

    // Verify long press is detected and flip start callback is called
    expect(inputManager.isLongPress()).toBe(true);
    expect(flipStartCallback).toHaveBeenCalledTimes(1);
    
    // Verify player controller handled the flip start
    expect(player.state).toBe(PlayerState.FLIPPING);
    expect(player.isFlipping).toBe(true);
    expect(player.flipProgress).toBe(0);
    expect(player.flipStartRotation).toBeDefined();
    expect(player.flipTargetRotation).toBe(player.flipStartRotation + 2 * Math.PI);

    // End the long press
    const keyUpEvent = new KeyboardEvent('keyup', { code: 'Space' });
    document.dispatchEvent(keyUpEvent);

    // Verify flip end callback is called
    expect(flipEndCallback).toHaveBeenCalledTimes(1);
    expect(inputManager.isPressed()).toBe(false);
    expect(inputManager.isLongPress()).toBe(false);

    // Jump callback should not have been called for long press
    expect(jumpCallback).not.toHaveBeenCalled();
  });

  it('should handle short press correctly (jump, not flip)', () => {
    const jumpCallback = jest.fn(() => {
      playerController.handleJumpInput();
    });
    
    const flipStartCallback = jest.fn(() => {
      playerController.handleFlipStart();
    });

    inputManager.setCallbacks({
      onJump: jumpCallback,
      onFlipStart: flipStartCallback,
      onFlipEnd: jest.fn()
    });

    // Simulate short press
    mockPerformanceNow.mockReturnValue(0);
    const keyDownEvent = new KeyboardEvent('keydown', { code: 'Space' });
    document.dispatchEvent(keyDownEvent);

    // End press quickly (before long press threshold)
    mockPerformanceNow.mockReturnValue(100);
    const keyUpEvent = new KeyboardEvent('keyup', { code: 'Space' });
    document.dispatchEvent(keyUpEvent);

    // Verify jump callback was called, not flip
    expect(jumpCallback).toHaveBeenCalledTimes(1);
    expect(flipStartCallback).not.toHaveBeenCalled();
    
    // Player should remain airborne (can't jump when already airborne)
    expect(player.state).toBe(PlayerState.AIRBORNE);
    expect(player.isFlipping).toBe(false);
  });

  it('should work with touch input as well', () => {
    const flipStartCallback = jest.fn(() => {
      playerController.handleFlipStart();
    });

    inputManager.setCallbacks({
      onJump: jest.fn(),
      onFlipStart: flipStartCallback,
      onFlipEnd: jest.fn()
    });

    // Simulate long touch
    mockPerformanceNow.mockReturnValue(0);
    const touchStartEvent = new TouchEvent('touchstart', {
      touches: [{ clientX: 100, clientY: 100 } as Touch]
    });
    canvas.dispatchEvent(touchStartEvent);

    // Fast-forward to trigger long press
    mockPerformanceNow.mockReturnValue(350);
    jest.advanceTimersByTime(300);

    // Verify flip was initiated
    expect(flipStartCallback).toHaveBeenCalledTimes(1);
    expect(player.state).toBe(PlayerState.FLIPPING);
    expect(player.isFlipping).toBe(true);
  });
});

export {};
