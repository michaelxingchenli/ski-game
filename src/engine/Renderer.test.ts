import { Renderer, Camera, ParticleSystem } from './Renderer';
import { Vector2 } from '../utils/Vector2';
import { Rectangle } from '../utils/Rectangle';
import { Player, PlayerState } from '../game/Player';
import { TerrainSegment, ObstacleType } from '../terrain/TerrainGenerator';
import { Collectible } from '../game/CollectibleSystem';

// Mock canvas and context
const mockCanvas = {
  width: 800,
  height: 600,
  getContext: jest.fn()
} as unknown as HTMLCanvasElement;

const mockContext = {
  clearRect: jest.fn(),
  fillRect: jest.fn(),
  strokeRect: jest.fn(),
  beginPath: jest.fn(),
  moveTo: jest.fn(),
  lineTo: jest.fn(),
  closePath: jest.fn(),
  arc: jest.fn(),
  ellipse: jest.fn(),
  fill: jest.fn(),
  stroke: jest.fn(),
  save: jest.fn(),
  restore: jest.fn(),
  translate: jest.fn(),
  rotate: jest.fn(),
  createLinearGradient: jest.fn(() => ({
    addColorStop: jest.fn()
  })),
  set fillStyle(value: string) {},
  set strokeStyle(value: string) {},
  set lineWidth(value: number) {},
  set font(value: string) {},
  set textAlign(value: string) {},
  set globalAlpha(value: number) {},
  fillText: jest.fn()
} as unknown as CanvasRenderingContext2D;

beforeEach(() => {
  (mockCanvas.getContext as jest.Mock).mockReturnValue(mockContext);
  jest.clearAllMocks();
});

describe('Camera', () => {
  let camera: Camera;
  let viewport: Rectangle;

  beforeEach(() => {
    viewport = new Rectangle(0, 0, 800, 600);
    camera = new Camera(viewport);
  });

  test('should initialize with correct default values', () => {
    expect(camera.position.x).toBe(0);
    expect(camera.position.y).toBe(0);
    expect(camera.target.x).toBe(0);
    expect(camera.target.y).toBe(0);
  });

  test('should update position to follow target', () => {
    const target = new Vector2(100, 50);
    camera.update(target, 16.67); // ~60fps

    // Should move towards target with offset
    expect(camera.target.x).toBe(target.x - 200); // offsetX
    expect(camera.target.y).toBe(target.y - 100); // offsetY
  });

  test('should convert world coordinates to screen coordinates', () => {
    camera.setPosition(new Vector2(100, 50));
    const worldPos = new Vector2(150, 75);
    const screenPos = camera.worldToScreen(worldPos);

    expect(screenPos.x).toBe(50); // 150 - 100
    expect(screenPos.y).toBe(25); // 75 - 50
  });

  test('should convert screen coordinates to world coordinates', () => {
    camera.setPosition(new Vector2(100, 50));
    const screenPos = new Vector2(50, 25);
    const worldPos = camera.screenToWorld(screenPos);

    expect(worldPos.x).toBe(150); // 50 + 100
    expect(worldPos.y).toBe(75); // 25 + 50
  });

  test('should check visibility correctly', () => {
    camera.setPosition(new Vector2(0, 0));
    
    // Point inside viewport
    expect(camera.isVisible(new Vector2(400, 300))).toBe(true);
    
    // Point outside viewport
    expect(camera.isVisible(new Vector2(1000, 300))).toBe(false);
    
    // Point outside with margin
    expect(camera.isVisible(new Vector2(850, 300), 100)).toBe(true);
  });

  test('should check rectangle visibility correctly', () => {
    camera.setPosition(new Vector2(0, 0));
    
    // Rectangle inside viewport
    const insideRect = new Rectangle(100, 100, 50, 50);
    expect(camera.isRectVisible(insideRect)).toBe(true);
    
    // Rectangle outside viewport
    const outsideRect = new Rectangle(1000, 100, 50, 50);
    expect(camera.isRectVisible(outsideRect)).toBe(false);
    
    // Rectangle partially visible
    const partialRect = new Rectangle(750, 100, 100, 50);
    expect(camera.isRectVisible(partialRect)).toBe(true);
  });

  test('should get world viewport correctly', () => {
    camera.setPosition(new Vector2(100, 50));
    const worldViewport = camera.getWorldViewport();

    expect(worldViewport.x).toBe(100);
    expect(worldViewport.y).toBe(50);
    expect(worldViewport.width).toBe(800);
    expect(worldViewport.height).toBe(600);
  });
});

describe('ParticleSystem', () => {
  let particleSystem: ParticleSystem;

  beforeEach(() => {
    particleSystem = new ParticleSystem();
  });

  test('should create coin collection particles', () => {
    const position = new Vector2(100, 100);
    particleSystem.createCoinCollectionEffect(position);

    expect(particleSystem.getParticleCount()).toBe(8);
  });

  test('should create crash effect particles', () => {
    const position = new Vector2(100, 100);
    particleSystem.createCrashEffect(position);

    expect(particleSystem.getParticleCount()).toBe(12);
  });

  test('should create flip success particles', () => {
    const position = new Vector2(100, 100);
    particleSystem.createFlipSuccessEffect(position);

    expect(particleSystem.getParticleCount()).toBe(6);
  });

  test('should update particles over time', () => {
    const position = new Vector2(100, 100);
    particleSystem.createCoinCollectionEffect(position);
    
    const initialCount = particleSystem.getParticleCount();
    expect(initialCount).toBe(8);

    // Update particles for a long time to make them expire
    particleSystem.update(2000); // 2 seconds

    // Particles should have expired
    expect(particleSystem.getParticleCount()).toBe(0);
  });

  test('should clear all particles', () => {
    const position = new Vector2(100, 100);
    particleSystem.createCoinCollectionEffect(position);
    
    expect(particleSystem.getParticleCount()).toBeGreaterThan(0);
    
    particleSystem.clear();
    expect(particleSystem.getParticleCount()).toBe(0);
  });

  test('should limit maximum particle count', () => {
    const position = new Vector2(100, 100);
    
    // Create many particle effects
    for (let i = 0; i < 20; i++) {
      particleSystem.createCrashEffect(position);
    }

    // Update to trigger particle limiting
    particleSystem.update(16.67);

    // Should not exceed maximum (100 particles)
    expect(particleSystem.getParticleCount()).toBeLessThanOrEqual(100);
  });
});

describe('Renderer', () => {
  let renderer: Renderer;

  beforeEach(() => {
    renderer = new Renderer(mockCanvas);
  });

  test('should initialize with default configuration', () => {
    const config = renderer.getConfig();
    
    expect(config.enableParticles).toBe(true);
    expect(config.enableViewportCulling).toBe(true);
    expect(config.debugMode).toBe(false);
    expect(config.skyGradientTop).toBe('#87CEEB');
    expect(config.skyGradientBottom).toBe('#E0F6FF');
  });

  test('should update camera and particles', () => {
    const playerPosition = new Vector2(100, 50);
    renderer.update(playerPosition, 16.67);

    // Camera should be updated (tested separately)
    const camera = renderer.getCamera();
    expect(camera).toBeDefined();
  });

  test('should clear canvas with gradient background', () => {
    renderer.clear();

    expect(mockContext.createLinearGradient).toHaveBeenCalled();
    expect(mockContext.fillRect).toHaveBeenCalledWith(0, 0, 800, 600);
  });

  test('should render player with correct state colors', () => {
    const player = new Player(100, 100);
    
    // Test different player states
    player.state = PlayerState.GROUNDED;
    renderer.renderPlayer(player);
    expect(mockContext.fillRect).toHaveBeenCalled();

    player.state = PlayerState.AIRBORNE;
    renderer.renderPlayer(player);
    expect(mockContext.fillRect).toHaveBeenCalled();

    player.state = PlayerState.FLIPPING;
    renderer.renderPlayer(player);
    expect(mockContext.fillRect).toHaveBeenCalled();

    player.state = PlayerState.CRASHED;
    renderer.renderPlayer(player);
    expect(mockContext.fillRect).toHaveBeenCalled();
  });

  test('should render terrain segments', () => {
    const segment: TerrainSegment = {
      id: 'test-segment',
      startX: 0,
      endX: 200,
      heightPoints: [400, 390, 380, 370, 360],
      obstacles: [],
      collectibles: []
    };

    renderer.renderTerrain([segment]);

    expect(mockContext.beginPath).toHaveBeenCalled();
    expect(mockContext.moveTo).toHaveBeenCalled();
    expect(mockContext.lineTo).toHaveBeenCalled();
    expect(mockContext.fill).toHaveBeenCalled();
  });

  test('should render obstacles with different types', () => {
    const obstacles = [
      {
        id: 'tree-1',
        position: new Vector2(100, 100),
        type: ObstacleType.TREE,
        bounds: new Rectangle(85, 60, 30, 40),
        sprite: 'tree'
      },
      {
        id: 'rock-1',
        position: new Vector2(200, 100),
        type: ObstacleType.ROCK,
        bounds: new Rectangle(180, 75, 40, 25),
        sprite: 'rock'
      }
    ];

    renderer.renderObstacles(obstacles);

    // Should render both obstacles
    expect(mockContext.save).toHaveBeenCalled();
    expect(mockContext.restore).toHaveBeenCalled();
    expect(mockContext.translate).toHaveBeenCalled();
  });

  test('should render collectibles', () => {
    const collectibles: Collectible[] = [
      {
        id: 'coin-1',
        position: new Vector2(100, 100),
        collected: false,
        value: 10,
        magnetRadius: 25,
        bounds: new Rectangle(92, 92, 16, 16),
        sprite: 'coin'
      },
      {
        id: 'coin-2',
        position: new Vector2(200, 100),
        collected: true, // Should not render collected coins
        value: 10,
        magnetRadius: 25,
        bounds: new Rectangle(192, 92, 16, 16),
        sprite: 'coin'
      }
    ];

    renderer.renderCollectibles(collectibles);

    // Should only render uncollected coins
    expect(mockContext.arc).toHaveBeenCalled();
  });

  test('should create particle effects', () => {
    const position = new Vector2(100, 100);
    const particleSystem = renderer.getParticleSystem();

    renderer.createCoinCollectionEffect(position);
    expect(particleSystem.getParticleCount()).toBe(8);

    renderer.createCrashEffect(position);
    expect(particleSystem.getParticleCount()).toBe(20); // 8 + 12

    renderer.createFlipSuccessEffect(position);
    expect(particleSystem.getParticleCount()).toBe(26); // 20 + 6
  });

  test('should update configuration', () => {
    const newConfig = {
      debugMode: true,
      enableParticles: false
    };

    renderer.updateConfig(newConfig);
    const config = renderer.getConfig();

    expect(config.debugMode).toBe(true);
    expect(config.enableParticles).toBe(false);
    expect(config.enableViewportCulling).toBe(true); // Should keep existing values
  });

  test('should resize correctly', () => {
    renderer.resize(1024, 768);

    expect(mockCanvas.width).toBe(1024);
    expect(mockCanvas.height).toBe(768);
  });

  test('should get rendering statistics', () => {
    const position = new Vector2(100, 100);
    renderer.createCoinCollectionEffect(position);
    
    const stats = renderer.getStats();
    
    expect(stats.particleCount).toBe(8);
    expect(stats.cameraPosition).toEqual(new Vector2(0, 0));
    expect(stats.viewportCulling).toBe(true);
  });

  test('should enable debug mode', () => {
    renderer.setDebugMode(true);
    const config = renderer.getConfig();
    
    expect(config.debugMode).toBe(true);
  });

  test('should render debug information when debug mode is enabled', () => {
    renderer.setDebugMode(true);
    
    const debugInfo = {
      fps: 60,
      playerX: 100,
      playerY: 50
    };
    
    renderer.renderDebug(debugInfo);
    
    expect(mockContext.fillText).toHaveBeenCalledWith('fps: 60', 10, 20);
    expect(mockContext.fillText).toHaveBeenCalledWith('playerX: 100', 10, 40);
    expect(mockContext.fillText).toHaveBeenCalledWith('playerY: 50', 10, 60);
  });

  test('should skip rendering when viewport culling is enabled and objects are outside viewport', () => {
    renderer.updateConfig({ enableViewportCulling: true });
    
    // Create player far outside viewport
    const player = new Player(10000, 10000);
    
    // Mock the camera to return false for visibility
    const camera = renderer.getCamera();
    jest.spyOn(camera, 'isVisible').mockReturnValue(false);
    
    renderer.renderPlayer(player);
    
    // Should not render anything for invisible player
    expect(mockContext.translate).not.toHaveBeenCalled();
  });
});
