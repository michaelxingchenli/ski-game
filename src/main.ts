import { GameEngine } from './engine/GameEngine';

/**
 * Main entry point for the Downhill Ski Game
 */
class SkiGame extends GameEngine {
  private frameCount: number = 0;

  constructor(canvas: HTMLCanvasElement) {
    super(canvas);
  }

  protected update(_deltaTime: number): void {
    // Basic update logic - will be expanded in future tasks
    this.frameCount++;
  }

  protected render(): void {
    // Clear canvas with sky gradient background
    const ctx = this.getContext();
    const canvas = this.getCanvas();
    
    // Create gradient background
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#87CEEB'); // Sky blue
    gradient.addColorStop(1, '#E0F6FF'); // Light blue
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw simple placeholder text
    ctx.fillStyle = '#333';
    ctx.font = '24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Downhill Ski Game', canvas.width / 2, canvas.height / 2 - 50);
    
    ctx.font = '16px Arial';
    ctx.fillText('Game Engine Running!', canvas.width / 2, canvas.height / 2);
    ctx.fillText(`Frame: ${this.frameCount}`, canvas.width / 2, canvas.height / 2 + 30);
    
    ctx.font = '14px Arial';
    ctx.fillText('Press Space to jump (coming soon)', canvas.width / 2, canvas.height / 2 + 60);
  }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
  if (!canvas) {
    console.error('Canvas element not found');
    return;
  }

  try {
    const game = new SkiGame(canvas);
    
    // Handle window resize
    window.addEventListener('resize', () => {
      game.resize();
    });
    
    // Start the game
    game.start();
    
    console.log('Downhill Ski Game initialized successfully!');
  } catch (error) {
    console.error('Failed to initialize game:', error);
  }
});
