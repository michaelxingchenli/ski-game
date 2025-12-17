import { GameEngine } from './engine/GameEngine';

/**
 * Main entry point for the Downhill Ski Game
 */
class SkiGame extends GameEngine {
  private frameCount: number = 0;
  private jumpCount: number = 0;
  private flipCount: number = 0;
  private isFlipping: boolean = false;
  private lastAction: string = 'None';

  constructor(canvas: HTMLCanvasElement) {
    super(canvas);
  }

  protected update(_deltaTime: number): void {
    // Basic update logic - will be expanded in future tasks
    this.frameCount++;
  }

  protected onJump(): void {
    this.jumpCount++;
    this.lastAction = 'Jump';
    console.log('Jump action triggered!');
  }

  protected onFlipStart(): void {
    this.isFlipping = true;
    this.lastAction = 'Flip Start';
    console.log('Flip started!');
  }

  protected onFlipEnd(): void {
    if (this.isFlipping) {
      this.flipCount++;
      this.isFlipping = false;
      this.lastAction = 'Flip End';
      console.log('Flip completed!');
    }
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
    ctx.fillText('Downhill Ski Game', canvas.width / 2, canvas.height / 2 - 80);
    
    ctx.font = '16px Arial';
    ctx.fillText('Input System Active!', canvas.width / 2, canvas.height / 2 - 40);
    ctx.fillText(`Frame: ${this.frameCount}`, canvas.width / 2, canvas.height / 2 - 10);
    
    // Display input statistics
    ctx.fillText(`Jumps: ${this.jumpCount}`, canvas.width / 2, canvas.height / 2 + 20);
    ctx.fillText(`Flips: ${this.flipCount}`, canvas.width / 2, canvas.height / 2 + 50);
    ctx.fillText(`Last Action: ${this.lastAction}`, canvas.width / 2, canvas.height / 2 + 80);
    
    // Display current input state
    const inputState = this.inputManager.getInputState();
    const statusText = inputState.isPressed ? 
      (inputState.isLongPress ? 'FLIPPING' : 'PRESSED') : 'READY';
    ctx.fillText(`Status: ${statusText}`, canvas.width / 2, canvas.height / 2 + 110);
    
    ctx.font = '14px Arial';
    ctx.fillText('Tap/Click for jump • Hold for flip', canvas.width / 2, canvas.height / 2 + 140);
    ctx.fillText('Space/W/↑ also work', canvas.width / 2, canvas.height / 2 + 160);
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
