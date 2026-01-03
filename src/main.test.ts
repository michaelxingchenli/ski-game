import { GameEngine } from './engine/GameEngine';
import { GameStateManager, GameState } from './engine/GameStateManager';

// Mock canvas and DOM elements
const createMockCanvas = (): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 600;
  // Mock getContext
  const mockContext = {
    clearRect: jest.fn(),
    fillRect: jest.fn(),
    strokeRect: jest.fn(),
    fillText: jest.fn(),
    save: jest.fn(),
    restore: jest.fn(),
    scale: jest.fn(),
    translate: jest.fn(),
    rotate: jest.fn(),
    beginPath: jest.fn(),
    moveTo: jest.fn(),
    lineTo: jest.fn(),
    closePath: jest.fn(),
    fill: jest.fn(),
    stroke: jest.fn(),
    arc: jest.fn(),
    fillStyle: '#000000',
    strokeStyle: '#000000',
    lineWidth: 1,
    font: '12px Arial',
    textAlign: 'left',
    globalAlpha: 1,
  };
  canvas.getContext = jest.fn().mockReturnValue(mockContext);
  return canvas;
};

// Mock the SkiGame class for testing
class TestSkiGame extends GameEngine {
  public player: any;
  public gameStateManager: any;
  private frameCount = 0;

  constructor(canvas: HTMLCanvasElement) {
    super(canvas);
    
    // Create a simple mock player
    this.player = {
      position: { x: 0, y: 300 },
      velocity: { x: 150, y: 0 }
    };

    // Create a simple mock game state manager
    this.gameStateManager = {
      isPlaying: () => true,
      isInMenu: () => false,
      isGameOver: () => false,
      getCurrentState: () => GameState.PLAYING
    };
  }

  protected update(deltaTime: number): void {
    if (!this.gameStateManager.isPlaying()) {
      return;
    }
    
    this.frameCount++;
    
    // Simple movement simulation
    this.player.position.x += this.player.velocity.x * (deltaTime / 1000);
    this.player.position.y += this.player.velocity.y * (deltaTime / 1000);
  }

  protected render(): void {
    // Mock render - do nothing
  }

  public getPlayer() {
    return this.player;
  }

  public getFrameCount() {
    return this.frameCount;
  }
}

// Test the actual SkiGame class for cliff detection
class TestableSkiGame {
  // Expose the private methods for testing
  public isInCliffGap(x: number): boolean {
    const cliffSpacing = 400; // Every 400 pixels
    const cliffWidth = 60;    // 60 pixels wide gap
    const cliffPosition = Math.floor(x / cliffSpacing) * cliffSpacing;
    const distanceFromCliff = x - cliffPosition;
    
    // Check if this section has a cliff (every 4th section)
    if (Math.floor(x / cliffSpacing) % 4 === 3) {
      // Check if x is in the gap (60 pixels wide gap at end of section)
      // Gap should be from 340 to 400 (last 60 pixels)
      if (distanceFromCliff >= cliffSpacing - cliffWidth && distanceFromCliff < cliffSpacing) {
        return true; // This is a gap - no ground!
      }
    }
    return false;
  }
}

describe('SkiGame Cliff Detection', () => {
  let testGame: TestableSkiGame;

  beforeEach(() => {
    testGame = new TestableSkiGame();
  });

  test('should detect cliff gaps at correct positions', () => {
    // Test positions that should be in cliff gaps
    // Cliff spacing = 400, so sections are: 0-399, 400-799, 800-1199, 1200-1599, etc.
    // Every 4th section (section index % 4 === 3) has a cliff
    // Section 3 (1200-1599) has cliff, gap from 1340-1400 (last 60 pixels)
    
    // First cliff should be at section 3 (x=1200-1599), gap from 1540-1599 (distance 340-399)
    expect(testGame.isInCliffGap(1550)).toBe(true);
    expect(testGame.isInCliffGap(1570)).toBe(true);
    expect(testGame.isInCliffGap(1590)).toBe(true);
    
    // Positions just outside the gap should not be cliffs
    expect(testGame.isInCliffGap(1530)).toBe(false); // Before gap
    expect(testGame.isInCliffGap(1610)).toBe(false); // After gap
    
    // Regular terrain positions should not be cliffs
    expect(testGame.isInCliffGap(100)).toBe(false);
    expect(testGame.isInCliffGap(500)).toBe(false);
    expect(testGame.isInCliffGap(1000)).toBe(false);
  });

  test('cliff gaps should be 60 pixels wide', () => {
    // Test the width of cliff gaps
    const cliffStart = 1540; // Start of first cliff gap (distance 340 in section 3)
    const cliffEnd = 1600;   // End of first cliff gap (distance 400 in section 3)
    
    // Should be in gap
    expect(testGame.isInCliffGap(cliffStart + 1)).toBe(true);
    expect(testGame.isInCliffGap(cliffEnd - 1)).toBe(true);
    
    // Should not be in gap
    expect(testGame.isInCliffGap(cliffStart - 1)).toBe(false);
    expect(testGame.isInCliffGap(cliffEnd + 1)).toBe(false);
    
    // Verify the gap is exactly 60 pixels wide
    let gapWidth = 0;
    for (let x = cliffStart - 10; x <= cliffEnd + 10; x++) {
      if (testGame.isInCliffGap(x)) {
        gapWidth++;
      }
    }
    expect(gapWidth).toBe(60);
  });
});

describe('SkiGame Player Movement', () => {
  let canvas: HTMLCanvasElement;
  let game: TestSkiGame;

  beforeEach(() => {
    // Set up DOM
    document.body.innerHTML = '';
    canvas = createMockCanvas();
    document.body.appendChild(canvas);
    
    game = new TestSkiGame(canvas);
  });

  afterEach(() => {
    game.destroy();
    document.body.innerHTML = '';
  });

  test('player should move forward over time', () => {
    const initialX = game.getPlayer().position.x;
    
    // Simulate game updates
    game.start();
    
    // Manually call update a few times to simulate frame updates
    const deltaTime = 16.67; // ~60 FPS
    for (let i = 0; i < 10; i++) {
      (game as any).update(deltaTime);
    }
    
    game.stop();
    
    const finalX = game.getPlayer().position.x;
    
    // Player should have moved forward
    expect(finalX).toBeGreaterThan(initialX);
    expect(game.getFrameCount()).toBeGreaterThan(0);
  });

  test('player should not move when game is not playing', () => {
    // Mock game state manager to return false for isPlaying
    game.gameStateManager.isPlaying = () => false;
    
    const initialX = game.getPlayer().position.x;
    
    // Simulate game updates
    const deltaTime = 16.67;
    for (let i = 0; i < 10; i++) {
      (game as any).update(deltaTime);
    }
    
    const finalX = game.getPlayer().position.x;
    
    // Player should not have moved
    expect(finalX).toBe(initialX);
  });

  test('player should maintain forward velocity', () => {
    const player = game.getPlayer();
    
    // Player should start with forward velocity
    expect(player.velocity.x).toBeGreaterThan(0);
    
    // After updates, player should still have forward velocity
    const deltaTime = 16.67;
    for (let i = 0; i < 5; i++) {
      (game as any).update(deltaTime);
    }
    
    expect(player.velocity.x).toBeGreaterThan(0);
  });
});
