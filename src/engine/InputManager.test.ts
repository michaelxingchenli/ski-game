/**
 * Unit tests for InputManager
 */

import { InputManager, InputCallbacks } from './InputManager';

// Mock performance.now for consistent timing tests
const mockPerformanceNow = jest.fn();
Object.defineProperty(global, 'performance', {
  value: { now: mockPerformanceNow },
  writable: true
});

// Mock setTimeout for long press testing
jest.useFakeTimers();

describe('InputManager', () => {
  let canvas: HTMLCanvasElement;
  let inputManager: InputManager;
  let callbacks: InputCallbacks;

  beforeEach(() => {
    // Create a mock canvas element
    canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 600;
    
    // Mock getBoundingClientRect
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

    // Set up callbacks
    callbacks = {
      onJump: jest.fn(),
      onFlipStart: jest.fn(),
      onFlipEnd: jest.fn()
    };

    // Reset performance.now mock to a consistent value
    mockPerformanceNow.mockReturnValue(0);

    inputManager = new InputManager(canvas);
    inputManager.setCallbacks(callbacks);
  });

  afterEach(() => {
    inputManager.destroy();
    jest.clearAllMocks();
    jest.clearAllTimers();
  });

  describe('Touch Input', () => {
    test('should trigger jump on short touch', () => {
      mockPerformanceNow.mockReturnValue(0);

      // Simulate touch start
      const touchStartEvent = new TouchEvent('touchstart', {
        touches: [{ clientX: 100, clientY: 100 } as Touch]
      });
      canvas.dispatchEvent(touchStartEvent);

      expect(inputManager.isPressed()).toBe(true);

      // Simulate short touch end (100ms)
      mockPerformanceNow.mockReturnValue(100);
      const touchEndEvent = new TouchEvent('touchend', { touches: [] });
      canvas.dispatchEvent(touchEndEvent);

      expect(callbacks.onJump).toHaveBeenCalledTimes(1);
      expect(callbacks.onFlipStart).not.toHaveBeenCalled();
      expect(inputManager.isPressed()).toBe(false);
    });

    test('should trigger flip on long touch', () => {
      mockPerformanceNow.mockReturnValue(0);

      // Simulate touch start
      const touchStartEvent = new TouchEvent('touchstart', {
        touches: [{ clientX: 100, clientY: 100 } as Touch]
      });
      canvas.dispatchEvent(touchStartEvent);

      // Fast-forward time to trigger long press
      mockPerformanceNow.mockReturnValue(350);
      jest.advanceTimersByTime(300);

      expect(callbacks.onFlipStart).toHaveBeenCalledTimes(1);
      expect(inputManager.isLongPress()).toBe(true);

      // End the touch
      const touchEndEvent = new TouchEvent('touchend', { touches: [] });
      canvas.dispatchEvent(touchEndEvent);

      expect(callbacks.onFlipEnd).toHaveBeenCalledTimes(1);
      expect(inputManager.isPressed()).toBe(false);
    });

    test('should cancel press on significant touch move', () => {
      mockPerformanceNow.mockReturnValue(0);

      // Start touch
      const touchStartEvent = new TouchEvent('touchstart', {
        touches: [{ clientX: 100, clientY: 100 } as Touch]
      });
      canvas.dispatchEvent(touchStartEvent);

      expect(inputManager.isPressed()).toBe(true);

      // Move touch significantly (more than threshold)
      const touchMoveEvent = new TouchEvent('touchmove', {
        touches: [{ clientX: 120, clientY: 120 } as Touch] // 20+ pixels away
      });
      canvas.dispatchEvent(touchMoveEvent);

      expect(inputManager.isPressed()).toBe(false);
    });

    test('should handle touch cancel', () => {
      mockPerformanceNow.mockReturnValue(0);

      // Start touch
      const touchStartEvent = new TouchEvent('touchstart', {
        touches: [{ clientX: 100, clientY: 100 } as Touch]
      });
      canvas.dispatchEvent(touchStartEvent);

      expect(inputManager.isPressed()).toBe(true);

      // Cancel touch
      const touchCancelEvent = new TouchEvent('touchcancel', { touches: [] });
      canvas.dispatchEvent(touchCancelEvent);

      expect(inputManager.isPressed()).toBe(false);
      expect(callbacks.onJump).not.toHaveBeenCalled();
    });
  });

  describe('Mouse Input', () => {
    test('should trigger jump on short mouse click', () => {
      mockPerformanceNow.mockReturnValue(0);

      // Simulate mouse down
      const mouseDownEvent = new MouseEvent('mousedown', {
        button: 0,
        clientX: 100,
        clientY: 100
      });
      canvas.dispatchEvent(mouseDownEvent);

      expect(inputManager.isPressed()).toBe(true);

      // Simulate short mouse up (150ms)
      mockPerformanceNow.mockReturnValue(150);
      const mouseUpEvent = new MouseEvent('mouseup', { button: 0 });
      canvas.dispatchEvent(mouseUpEvent);

      expect(callbacks.onJump).toHaveBeenCalledTimes(1);
      expect(callbacks.onFlipStart).not.toHaveBeenCalled();
      expect(inputManager.isPressed()).toBe(false);
    });

    test('should trigger flip on long mouse press', () => {
      mockPerformanceNow.mockReturnValue(0);

      // Simulate mouse down
      const mouseDownEvent = new MouseEvent('mousedown', {
        button: 0,
        clientX: 100,
        clientY: 100
      });
      canvas.dispatchEvent(mouseDownEvent);

      // Fast-forward time to trigger long press
      mockPerformanceNow.mockReturnValue(350);
      jest.advanceTimersByTime(300);

      expect(callbacks.onFlipStart).toHaveBeenCalledTimes(1);
      expect(inputManager.isLongPress()).toBe(true);

      // End the press
      const mouseUpEvent = new MouseEvent('mouseup', { button: 0 });
      canvas.dispatchEvent(mouseUpEvent);

      expect(callbacks.onFlipEnd).toHaveBeenCalledTimes(1);
      expect(inputManager.isPressed()).toBe(false);
    });

    test('should cancel press on mouse leave', () => {
      mockPerformanceNow.mockReturnValue(0);

      // Start mouse press
      const mouseDownEvent = new MouseEvent('mousedown', {
        button: 0,
        clientX: 100,
        clientY: 100
      });
      canvas.dispatchEvent(mouseDownEvent);

      expect(inputManager.isPressed()).toBe(true);

      // Mouse leaves canvas
      const mouseLeaveEvent = new MouseEvent('mouseleave');
      canvas.dispatchEvent(mouseLeaveEvent);

      expect(inputManager.isPressed()).toBe(false);
      expect(callbacks.onJump).not.toHaveBeenCalled();
    });

    test('should ignore non-left mouse buttons', () => {
      mockPerformanceNow.mockReturnValue(0);

      // Right mouse button
      const rightClickEvent = new MouseEvent('mousedown', { button: 2 });
      canvas.dispatchEvent(rightClickEvent);

      expect(inputManager.isPressed()).toBe(false);
      expect(callbacks.onJump).not.toHaveBeenCalled();
    });
  });

  describe('Keyboard Input', () => {
    test('should trigger jump on short space press', () => {
      mockPerformanceNow.mockReturnValue(0);

      // Simulate key down
      const keyDownEvent = new KeyboardEvent('keydown', { code: 'Space' });
      document.dispatchEvent(keyDownEvent);

      expect(inputManager.isPressed()).toBe(true);

      // Simulate short key up (100ms)
      mockPerformanceNow.mockReturnValue(100);
      const keyUpEvent = new KeyboardEvent('keyup', { code: 'Space' });
      document.dispatchEvent(keyUpEvent);

      expect(callbacks.onJump).toHaveBeenCalledTimes(1);
      expect(callbacks.onFlipStart).not.toHaveBeenCalled();
      expect(inputManager.isPressed()).toBe(false);
    });

    test('should trigger flip on long space press', () => {
      mockPerformanceNow.mockReturnValue(0);

      // Simulate key down
      const keyDownEvent = new KeyboardEvent('keydown', { code: 'Space' });
      document.dispatchEvent(keyDownEvent);

      // Fast-forward time to trigger long press
      mockPerformanceNow.mockReturnValue(350);
      jest.advanceTimersByTime(300);

      expect(callbacks.onFlipStart).toHaveBeenCalledTimes(1);
      expect(inputManager.isLongPress()).toBe(true);

      // End the press
      const keyUpEvent = new KeyboardEvent('keyup', { code: 'Space' });
      document.dispatchEvent(keyUpEvent);

      expect(callbacks.onFlipEnd).toHaveBeenCalledTimes(1);
      expect(inputManager.isPressed()).toBe(false);
    });

    test('should handle ArrowUp and KeyW as jump inputs', () => {
      mockPerformanceNow.mockReturnValue(0);

      // Test ArrowUp
      const arrowUpDown = new KeyboardEvent('keydown', { code: 'ArrowUp' });
      document.dispatchEvent(arrowUpDown);
      expect(inputManager.isPressed()).toBe(true);

      mockPerformanceNow.mockReturnValue(100);
      const arrowUpUp = new KeyboardEvent('keyup', { code: 'ArrowUp' });
      document.dispatchEvent(arrowUpUp);
      expect(callbacks.onJump).toHaveBeenCalledTimes(1);

      // Reset
      jest.clearAllMocks();
      mockPerformanceNow.mockReturnValue(200);

      // Test KeyW
      const keyWDown = new KeyboardEvent('keydown', { code: 'KeyW' });
      document.dispatchEvent(keyWDown);
      expect(inputManager.isPressed()).toBe(true);

      mockPerformanceNow.mockReturnValue(300);
      const keyWUp = new KeyboardEvent('keyup', { code: 'KeyW' });
      document.dispatchEvent(keyWUp);
      expect(callbacks.onJump).toHaveBeenCalledTimes(1);
    });

    test('should prevent key repeat for held keys', () => {
      mockPerformanceNow.mockReturnValue(0);

      // First key down
      const keyDownEvent1 = new KeyboardEvent('keydown', { code: 'Space' });
      document.dispatchEvent(keyDownEvent1);
      expect(inputManager.isPressed()).toBe(true);

      // Second key down (key repeat) - should be ignored
      const keyDownEvent2 = new KeyboardEvent('keydown', { code: 'Space' });
      document.dispatchEvent(keyDownEvent2);
      expect(inputManager.isPressed()).toBe(true); // Still pressed, but no duplicate handling
    });
  });

  describe('Input State Management', () => {
    test('should provide accurate input state', () => {
      const initialState = inputManager.getInputState();
      expect(initialState.isPressed).toBe(false);
      expect(initialState.isLongPress).toBe(false);
      expect(initialState.pressPosition).toBe(null);

      // Start a press
      const touchStartEvent = new TouchEvent('touchstart', {
        touches: [{ clientX: 150, clientY: 200 } as Touch]
      });
      canvas.dispatchEvent(touchStartEvent);

      const pressedState = inputManager.getInputState();
      expect(pressedState.isPressed).toBe(true);
      expect(pressedState.isLongPress).toBe(false);
      expect(pressedState.pressStartTime).toBeGreaterThanOrEqual(0);
      expect(pressedState.pressPosition).toEqual({ x: 150, y: 200 });
    });

    test('should handle multiple simultaneous touches correctly', () => {
      mockPerformanceNow.mockReturnValue(0);

      // Start with multiple touches - should only handle the first one
      const multiTouchEvent = new TouchEvent('touchstart', {
        touches: [
          { clientX: 100, clientY: 100 } as Touch,
          { clientX: 200, clientY: 200 } as Touch
        ]
      });
      canvas.dispatchEvent(multiTouchEvent);

      expect(inputManager.isPressed()).toBe(false); // Should ignore multi-touch
    });
  });

  describe('Cleanup', () => {
    test('should clean up event listeners on destroy', () => {
      const removeEventListenerSpy = jest.spyOn(canvas, 'removeEventListener');
      const documentRemoveEventListenerSpy = jest.spyOn(document, 'removeEventListener');

      inputManager.destroy();

      expect(removeEventListenerSpy).toHaveBeenCalledWith('touchstart', expect.any(Function));
      expect(removeEventListenerSpy).toHaveBeenCalledWith('mousedown', expect.any(Function));
      expect(documentRemoveEventListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
      expect(documentRemoveEventListenerSpy).toHaveBeenCalledWith('keyup', expect.any(Function));
    });
  });
});
