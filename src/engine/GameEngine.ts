import { InputManager, InputCallbacks } from './InputManager';
import { Renderer } from './Renderer';

/**
 * Core game engine that manages the main game loop and coordinates all subsystems
 */
export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  protected inputManager: InputManager;
  protected renderer: Renderer;
  private isRunning: boolean = false;
  private lastTime: number = 0;
  private targetFPS: number = 60;
  private frameTime: number = 1000 / this.targetFPS;
  private animationFrameId: number | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to get 2D rendering context');
    }
    this.ctx = context;
    
    // Set up canvas properties
    this.setupCanvas();
    
    // Initialize input manager and renderer
    this.inputManager = new InputManager(canvas);
    this.renderer = new Renderer(canvas);
    this.setupInputCallbacks();
  }

  private setupCanvas(): void {
    // Set canvas size to match display size
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = rect.width * window.devicePixelRatio;
    this.canvas.height = rect.height * window.devicePixelRatio;
    
    // Scale context to match device pixel ratio
    this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    
    // Set canvas CSS size
    this.canvas.style.width = rect.width + 'px';
    this.canvas.style.height = rect.height + 'px';
  }

  /**
   * Start the game engine and begin the main game loop
   */
  public start(): void {
    if (this.isRunning) {
      return;
    }
    
    this.isRunning = true;
    this.lastTime = performance.now();
    this.gameLoop();
  }

  /**
   * Stop the game engine and halt the main game loop
   */
  public stop(): void {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Clean up resources and event listeners
   */
  public destroy(): void {
    this.stop();
    this.inputManager.destroy();
  }

  /**
   * Main game loop that handles timing and calls update/render
   */
  private gameLoop = (): void => {
    if (!this.isRunning) {
      return;
    }

    const currentTime = performance.now();
    const deltaTime = currentTime - this.lastTime;

    // Only update if enough time has passed (frame rate limiting)
    if (deltaTime >= this.frameTime) {
      this.update(deltaTime);
      this.render();
      this.lastTime = currentTime - (deltaTime % this.frameTime);
    }

    this.animationFrameId = requestAnimationFrame(this.gameLoop);
  };

  /**
   * Update game logic - to be overridden by game implementations
   * @param deltaTime Time elapsed since last update in milliseconds
   */
  protected update(_deltaTime: number): void {
    // Base implementation - override in subclasses
  }

  /**
   * Render game graphics - to be overridden by game implementations
   */
  protected render(): void {
    // Clear the canvas
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Base implementation - override in subclasses
  }

  /**
   * Get the canvas element
   */
  public getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  /**
   * Get the 2D rendering context
   */
  public getContext(): CanvasRenderingContext2D {
    return this.ctx;
  }

  /**
   * Check if the engine is currently running
   */
  public isEngineRunning(): boolean {
    return this.isRunning;
  }

  /**
   * Resize the canvas and update the rendering context
   */
  public resize(): void {
    this.setupCanvas();
    this.renderer.resize(this.canvas.width, this.canvas.height);
  }

  /**
   * Set up input callbacks - to be overridden by game implementations
   */
  protected setupInputCallbacks(): void {
    // Base implementation - override in subclasses
    const callbacks: InputCallbacks = {
      onJump: () => this.onJump(),
      onFlipStart: () => this.onFlipStart(),
      onFlipEnd: () => this.onFlipEnd()
    };
    
    this.inputManager.setCallbacks(callbacks);
  }

  /**
   * Handle jump input - to be overridden by game implementations
   */
  protected onJump(): void {
    // Base implementation - override in subclasses
  }

  /**
   * Handle flip start input - to be overridden by game implementations
   */
  protected onFlipStart(): void {
    // Base implementation - override in subclasses
  }

  /**
   * Handle flip end input - to be overridden by game implementations
   */
  protected onFlipEnd(): void {
    // Base implementation - override in subclasses
  }

  /**
   * Get the input manager
   */
  public getInputManager(): InputManager {
    return this.inputManager;
  }

  /**
   * Get the renderer
   */
  public getRenderer(): Renderer {
    return this.renderer;
  }
}
