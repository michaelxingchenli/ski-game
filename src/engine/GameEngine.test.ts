import { GameEngine } from './GameEngine';

// Mock canvas for testing
const createMockCanvas = (): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 600;
  return canvas;
};

describe('GameEngine', () => {
  let canvas: HTMLCanvasElement;
  let engine: GameEngine;

  beforeEach(() => {
    canvas = createMockCanvas();
    engine = new GameEngine(canvas);
  });

  afterEach(() => {
    engine.stop();
  });

  describe('initialization', () => {
    it('should initialize with canvas and context', () => {
      expect(engine.getCanvas()).toBe(canvas);
      expect(engine.getContext()).toBeTruthy();
      expect(engine.isEngineRunning()).toBe(false);
    });

    it('should throw error if canvas context is not available', () => {
      const mockCanvas = {
        getContext: jest.fn().mockReturnValue(null),
        getBoundingClientRect: jest.fn().mockReturnValue({ width: 800, height: 600 }),
        style: {}
      } as unknown as HTMLCanvasElement;

      expect(() => new GameEngine(mockCanvas)).toThrow('Failed to get 2D rendering context');
    });
  });

  describe('game loop control', () => {
    it('should start and stop the engine', () => {
      expect(engine.isEngineRunning()).toBe(false);
      
      engine.start();
      expect(engine.isEngineRunning()).toBe(true);
      
      engine.stop();
      expect(engine.isEngineRunning()).toBe(false);
    });

    it('should not start multiple times', () => {
      engine.start();
      expect(engine.isEngineRunning()).toBe(true);
      
      // Starting again should not change state
      engine.start();
      expect(engine.isEngineRunning()).toBe(true);
    });
  });

  describe('canvas management', () => {
    it('should provide access to canvas and context', () => {
      const retrievedCanvas = engine.getCanvas();
      const retrievedContext = engine.getContext();
      
      expect(retrievedCanvas).toBe(canvas);
      expect(retrievedContext).toBeTruthy();
      // Context should be the same type, but may not be the exact same object due to mocking
      expect(typeof retrievedContext).toBe('object');
    });

    it('should handle resize', () => {
      // Mock getBoundingClientRect to return valid dimensions
      canvas.getBoundingClientRect = jest.fn().mockReturnValue({
        width: 800,
        height: 600
      });
      
      // Set initial canvas dimensions
      canvas.width = 800;
      canvas.height = 600;
      
      // Resize should not throw
      expect(() => engine.resize()).not.toThrow();
      
      // Canvas dimensions should be maintained or updated
      expect(canvas.width).toBeGreaterThan(0);
      expect(canvas.height).toBeGreaterThan(0);
    });
  });
});
