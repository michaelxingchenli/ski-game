import { Vector2 } from '../utils/Vector2';
import { Rectangle } from '../utils/Rectangle';
import { Player, PlayerState } from '../game/Player';
import { TerrainSegment } from '../terrain/TerrainGenerator';
import { Obstacle, ObstacleType } from '../terrain/TerrainGenerator';
import { Collectible } from '../game/CollectibleSystem';

/**
 * Camera configuration for smooth following and positioning
 */
export interface CameraConfig {
  followSpeed: number;
  offsetX: number;
  offsetY: number;
  smoothing: number;
  bounds?: Rectangle;
}

/**
 * Camera system for smooth player following and viewport management
 */
export class Camera {
  public position: Vector2;
  public target: Vector2;
  private config: CameraConfig;
  private viewport: Rectangle;

  constructor(viewport: Rectangle, config: Partial<CameraConfig> = {}) {
    this.viewport = viewport;
    this.position = new Vector2(0, 0);
    this.target = new Vector2(0, 0);
    
    this.config = {
      followSpeed: 2.0,
      offsetX: -200, // Keep player slightly left of center
      offsetY: -100, // Keep player slightly above center
      smoothing: 0.1,
      ...config
    };
  }

  /**
   * Update camera to follow target with smooth interpolation
   */
  public update(target: Vector2, deltaTime: number): void {
    // Set target position with offset
    this.target.set(
      target.x + this.config.offsetX,
      target.y + this.config.offsetY
    );

    // Apply bounds if configured
    if (this.config.bounds) {
      this.target.x = Math.max(this.config.bounds.left, 
        Math.min(this.config.bounds.right - this.viewport.width, this.target.x));
      this.target.y = Math.max(this.config.bounds.top,
        Math.min(this.config.bounds.bottom - this.viewport.height, this.target.y));
    }

    // Smooth interpolation to target
    const lerpFactor = Math.min(1.0, this.config.smoothing * deltaTime * 0.01);
    this.position.x += (this.target.x - this.position.x) * lerpFactor;
    this.position.y += (this.target.y - this.position.y) * lerpFactor;
  }

  /**
   * Convert world coordinates to screen coordinates
   */
  public worldToScreen(worldPos: Vector2): Vector2 {
    return new Vector2(
      worldPos.x - this.position.x,
      worldPos.y - this.position.y
    );
  }

  /**
   * Convert screen coordinates to world coordinates
   */
  public screenToWorld(screenPos: Vector2): Vector2 {
    return new Vector2(
      screenPos.x + this.position.x,
      screenPos.y + this.position.y
    );
  }

  /**
   * Get the current viewport in world coordinates
   */
  public getWorldViewport(): Rectangle {
    return new Rectangle(
      this.position.x,
      this.position.y,
      this.viewport.width,
      this.viewport.height
    );
  }

  /**
   * Check if a world position is visible in the current viewport
   */
  public isVisible(worldPos: Vector2, margin: number = 0): boolean {
    const viewport = this.getWorldViewport();
    return worldPos.x >= viewport.left - margin &&
           worldPos.x <= viewport.right + margin &&
           worldPos.y >= viewport.top - margin &&
           worldPos.y <= viewport.bottom + margin;
  }

  /**
   * Check if a rectangle is visible in the current viewport
   */
  public isRectVisible(worldRect: Rectangle, margin: number = 0): boolean {
    const viewport = this.getWorldViewport();
    const expandedViewport = new Rectangle(
      viewport.x - margin,
      viewport.y - margin,
      viewport.width + 2 * margin,
      viewport.height + 2 * margin
    );
    return worldRect.intersects(expandedViewport);
  }

  /**
   * Update camera configuration
   */
  public updateConfig(newConfig: Partial<CameraConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Get current camera configuration
   */
  public getConfig(): CameraConfig {
    return { ...this.config };
  }

  /**
   * Set camera position directly (for initialization)
   */
  public setPosition(position: Vector2): void {
    this.position.set(position.x, position.y);
    this.target.set(position.x, position.y);
  }
}

/**
 * Particle effect for visual feedback
 */
export interface Particle {
  position: Vector2;
  velocity: Vector2;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  alpha: number;
}

/**
 * Particle system for visual effects
 */
export class ParticleSystem {
  private particles: Particle[] = [];
  private maxParticles: number = 100;

  /**
   * Create coin collection particles
   */
  public createCoinCollectionEffect(position: Vector2): void {
    const particleCount = 8;
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const speed = 50 + Math.random() * 30;
      
      this.particles.push({
        position: position.clone(),
        velocity: new Vector2(
          Math.cos(angle) * speed,
          Math.sin(angle) * speed - 20
        ),
        life: 0.8 + Math.random() * 0.4,
        maxLife: 0.8 + Math.random() * 0.4,
        color: '#FFD700',
        size: 3 + Math.random() * 2,
        alpha: 1.0
      });
    }
  }

  /**
   * Create crash impact particles
   */
  public createCrashEffect(position: Vector2): void {
    const particleCount = 12;
    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 80 + Math.random() * 40;
      
      this.particles.push({
        position: position.clone(),
        velocity: new Vector2(
          Math.cos(angle) * speed,
          Math.sin(angle) * speed - 30
        ),
        life: 1.0 + Math.random() * 0.5,
        maxLife: 1.0 + Math.random() * 0.5,
        color: '#FF4444',
        size: 4 + Math.random() * 3,
        alpha: 1.0
      });
    }
  }

  /**
   * Create flip success particles
   */
  public createFlipSuccessEffect(position: Vector2): void {
    const particleCount = 6;
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const speed = 40 + Math.random() * 20;
      
      this.particles.push({
        position: position.clone(),
        velocity: new Vector2(
          Math.cos(angle) * speed,
          Math.sin(angle) * speed - 15
        ),
        life: 0.6 + Math.random() * 0.3,
        maxLife: 0.6 + Math.random() * 0.3,
        color: '#00FF88',
        size: 2 + Math.random() * 2,
        alpha: 1.0
      });
    }
  }

  /**
   * Update all particles
   */
  public update(deltaTime: number): void {
    const dt = deltaTime * 0.001; // Convert to seconds
    
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const particle = this.particles[i];
      
      // Update position
      particle.position.add(new Vector2(
        particle.velocity.x * dt,
        particle.velocity.y * dt
      ));
      
      // Apply gravity
      particle.velocity.y += 200 * dt;
      
      // Update life
      particle.life -= dt;
      particle.alpha = particle.life / particle.maxLife;
      
      // Remove dead particles
      if (particle.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
    
    // Limit particle count
    if (this.particles.length > this.maxParticles) {
      this.particles.splice(0, this.particles.length - this.maxParticles);
    }
  }

  /**
   * Render all particles
   */
  public render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    ctx.save();
    
    for (const particle of this.particles) {
      const screenPos = camera.worldToScreen(particle.position);
      
      // Skip particles outside viewport
      if (!camera.isVisible(particle.position, 50)) {
        continue;
      }
      
      ctx.globalAlpha = particle.alpha;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(screenPos.x, screenPos.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    
    ctx.restore();
  }

  /**
   * Clear all particles
   */
  public clear(): void {
    this.particles.length = 0;
  }

  /**
   * Get particle count
   */
  public getParticleCount(): number {
    return this.particles.length;
  }
}

/**
 * Renderer configuration
 */
export interface RendererConfig {
  enableParticles: boolean;
  enableViewportCulling: boolean;
  debugMode: boolean;
  backgroundColor: string;
  skyGradientTop: string;
  skyGradientBottom: string;
}

/**
 * Main renderer class for Canvas-based 2D graphics
 */
export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private camera: Camera;
  private particleSystem: ParticleSystem;
  private config: RendererConfig;

  constructor(canvas: HTMLCanvasElement, config: Partial<RendererConfig> = {}) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to get 2D rendering context');
    }
    this.ctx = context;

    this.config = {
      enableParticles: true,
      enableViewportCulling: true,
      debugMode: false,
      backgroundColor: '#87CEEB',
      skyGradientTop: '#87CEEB',
      skyGradientBottom: '#E0F6FF',
      ...config
    };

    // Initialize camera and particle system
    const viewport = new Rectangle(0, 0, canvas.width, canvas.height);
    this.camera = new Camera(viewport);
    this.particleSystem = new ParticleSystem();
  }

  /**
   * Update renderer systems
   */
  public update(playerPosition: Vector2, deltaTime: number): void {
    // Update camera to follow player
    this.camera.update(playerPosition, deltaTime);
    
    // Update particle system
    if (this.config.enableParticles) {
      this.particleSystem.update(deltaTime);
    }
  }

  /**
   * Clear the canvas and render background
   */
  public clear(): void {
    // Create sky gradient background
    const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
    gradient.addColorStop(0, this.config.skyGradientTop);
    gradient.addColorStop(1, this.config.skyGradientBottom);
    
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * Render terrain segments
   */
  public renderTerrain(segments: TerrainSegment[]): void {
    if (segments.length === 0) return;

    this.ctx.save();
    this.ctx.fillStyle = '#8B4513'; // Brown terrain color
    this.ctx.strokeStyle = '#654321';
    this.ctx.lineWidth = 2;

    for (const segment of segments) {
      // Viewport culling
      if (this.config.enableViewportCulling) {
        const segmentRect = new Rectangle(segment.startX, 0, segment.endX - segment.startX, this.canvas.height);
        if (!this.camera.isRectVisible(segmentRect, 100)) {
          continue;
        }
      }

      this.renderTerrainSegment(segment);
    }

    this.ctx.restore();
  }

  /**
   * Render a single terrain segment
   */
  private renderTerrainSegment(segment: TerrainSegment): void {
    if (segment.heightPoints.length < 2) return;

    const pointSpacing = (segment.endX - segment.startX) / (segment.heightPoints.length - 1);
    
    // Create terrain path
    this.ctx.beginPath();
    
    // Start from bottom left of segment
    const startScreen = this.camera.worldToScreen(new Vector2(segment.startX, this.canvas.height));
    this.ctx.moveTo(startScreen.x, startScreen.y);
    
    // Draw to first terrain point
    const firstPoint = this.camera.worldToScreen(new Vector2(segment.startX, segment.heightPoints[0]));
    this.ctx.lineTo(firstPoint.x, firstPoint.y);
    
    // Draw terrain surface
    for (let i = 1; i < segment.heightPoints.length; i++) {
      const x = segment.startX + i * pointSpacing;
      const y = segment.heightPoints[i];
      const screenPos = this.camera.worldToScreen(new Vector2(x, y));
      this.ctx.lineTo(screenPos.x, screenPos.y);
    }
    
    // Close path to bottom right
    const endScreen = this.camera.worldToScreen(new Vector2(segment.endX, this.canvas.height));
    this.ctx.lineTo(endScreen.x, endScreen.y);
    this.ctx.closePath();
    
    // Fill and stroke terrain
    this.ctx.fill();
    this.ctx.stroke();
  }

  /**
   * Render player with state-based sprite
   */
  public renderPlayer(player: Player): void {
    // Viewport culling
    if (this.config.enableViewportCulling && !this.camera.isVisible(player.position, 50)) {
      return;
    }

    const screenPos = this.camera.worldToScreen(player.position);
    
    this.ctx.save();
    this.ctx.translate(screenPos.x, screenPos.y);
    this.ctx.rotate(player.rotation);
    
    // Choose color based on player state
    let playerColor = '#0066CC'; // Default blue
    switch (player.state) {
      case PlayerState.AIRBORNE:
        playerColor = '#00AA00'; // Green when airborne
        break;
      case PlayerState.FLIPPING:
        playerColor = '#FF6600'; // Orange when flipping
        break;
      case PlayerState.CRASHED:
        playerColor = '#CC0000'; // Red when crashed
        break;
    }
    
    // Draw player as a simple rectangle (sprite placeholder)
    this.ctx.fillStyle = playerColor;
    this.ctx.fillRect(-player.width / 2, -player.height / 2, player.width, player.height);
    
    // Draw player outline
    this.ctx.strokeStyle = '#000000';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(-player.width / 2, -player.height / 2, player.width, player.height);
    
    // Draw direction indicator
    this.ctx.fillStyle = '#FFFFFF';
    this.ctx.fillRect(player.width / 4, -2, player.width / 4, 4);
    
    this.ctx.restore();

    // Debug: render collision bounds
    if (this.config.debugMode) {
      this.renderDebugBounds(player.bounds, '#00FF00');
    }
  }

  /**
   * Render obstacles with type-based sprites
   */
  public renderObstacles(obstacles: Obstacle[]): void {
    for (const obstacle of obstacles) {
      // Viewport culling
      if (this.config.enableViewportCulling && !this.camera.isVisible(obstacle.position, 50)) {
        continue;
      }

      this.renderObstacle(obstacle);
    }
  }

  /**
   * Render a single obstacle
   */
  private renderObstacle(obstacle: Obstacle): void {
    const screenPos = this.camera.worldToScreen(obstacle.position);
    
    this.ctx.save();
    this.ctx.translate(screenPos.x, screenPos.y);
    
    // Render based on obstacle type
    switch (obstacle.type) {
      case ObstacleType.TREE:
        this.renderTree();
        break;
      case ObstacleType.ROCK:
        this.renderRock();
        break;
      case ObstacleType.CLIFF:
        this.renderCliff();
        break;
    }
    
    this.ctx.restore();

    // Debug: render collision bounds
    if (this.config.debugMode) {
      this.renderDebugBounds(obstacle.bounds, '#FF0000');
    }
  }

  /**
   * Render tree sprite
   */
  private renderTree(): void {
    // Tree trunk
    this.ctx.fillStyle = '#8B4513';
    this.ctx.fillRect(-5, -10, 10, 20);
    
    // Tree foliage
    this.ctx.fillStyle = '#228B22';
    this.ctx.beginPath();
    this.ctx.arc(0, -25, 15, 0, Math.PI * 2);
    this.ctx.fill();
    
    // Tree outline
    this.ctx.strokeStyle = '#000000';
    this.ctx.lineWidth = 1;
    this.ctx.stroke();
  }

  /**
   * Render rock sprite
   */
  private renderRock(): void {
    this.ctx.fillStyle = '#696969';
    this.ctx.beginPath();
    this.ctx.ellipse(0, 0, 20, 12, 0, 0, Math.PI * 2);
    this.ctx.fill();
    
    // Rock outline
    this.ctx.strokeStyle = '#000000';
    this.ctx.lineWidth = 1;
    this.ctx.stroke();
  }

  /**
   * Render cliff sprite
   */
  private renderCliff(): void {
    this.ctx.fillStyle = '#A0A0A0';
    this.ctx.fillRect(-30, -60, 60, 60);
    
    // Cliff outline
    this.ctx.strokeStyle = '#000000';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(-30, -60, 60, 60);
  }

  /**
   * Render collectibles
   */
  public renderCollectibles(collectibles: Collectible[]): void {
    for (const collectible of collectibles) {
      if (collectible.collected) continue;
      
      // Viewport culling
      if (this.config.enableViewportCulling && !this.camera.isVisible(collectible.position, 50)) {
        continue;
      }

      this.renderCollectible(collectible);
    }
  }

  /**
   * Render a single collectible
   */
  private renderCollectible(collectible: Collectible): void {
    const screenPos = this.camera.worldToScreen(collectible.position);
    
    this.ctx.save();
    this.ctx.translate(screenPos.x, screenPos.y);
    
    // Animate coin rotation
    const time = Date.now() * 0.005;
    this.ctx.rotate(time);
    
    // Draw coin
    this.ctx.fillStyle = '#FFD700';
    this.ctx.beginPath();
    this.ctx.arc(0, 0, 8, 0, Math.PI * 2);
    this.ctx.fill();
    
    // Coin outline
    this.ctx.strokeStyle = '#FFA500';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
    
    // Inner circle
    this.ctx.fillStyle = '#FFFF00';
    this.ctx.beginPath();
    this.ctx.arc(0, 0, 4, 0, Math.PI * 2);
    this.ctx.fill();
    
    this.ctx.restore();

    // Debug: render collision bounds
    if (this.config.debugMode) {
      this.renderDebugBounds(collectible.bounds, '#FFFF00');
    }
  }

  /**
   * Render particle effects
   */
  public renderParticles(): void {
    if (this.config.enableParticles) {
      this.particleSystem.render(this.ctx, this.camera);
    }
  }

  /**
   * Render debug information
   */
  public renderDebug(info: { [key: string]: any }): void {
    if (!this.config.debugMode) return;

    this.ctx.save();
    this.ctx.fillStyle = '#FFFFFF';
    this.ctx.font = '14px monospace';
    this.ctx.textAlign = 'left';
    
    let y = 20;
    for (const [key, value] of Object.entries(info)) {
      this.ctx.fillText(`${key}: ${value}`, 10, y);
      y += 20;
    }
    
    this.ctx.restore();
  }

  /**
   * Render debug collision bounds
   */
  private renderDebugBounds(bounds: Rectangle, color: string): void {
    const topLeft = this.camera.worldToScreen(new Vector2(bounds.x, bounds.y));
    
    this.ctx.save();
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(topLeft.x, topLeft.y, bounds.width, bounds.height);
    this.ctx.restore();
  }

  /**
   * Create particle effects
   */
  public createCoinCollectionEffect(position: Vector2): void {
    if (this.config.enableParticles) {
      this.particleSystem.createCoinCollectionEffect(position);
    }
  }

  public createCrashEffect(position: Vector2): void {
    if (this.config.enableParticles) {
      this.particleSystem.createCrashEffect(position);
    }
  }

  public createFlipSuccessEffect(position: Vector2): void {
    if (this.config.enableParticles) {
      this.particleSystem.createFlipSuccessEffect(position);
    }
  }

  /**
   * Get camera instance
   */
  public getCamera(): Camera {
    return this.camera;
  }

  /**
   * Get particle system instance
   */
  public getParticleSystem(): ParticleSystem {
    return this.particleSystem;
  }

  /**
   * Update renderer configuration
   */
  public updateConfig(newConfig: Partial<RendererConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Get current renderer configuration
   */
  public getConfig(): RendererConfig {
    return { ...this.config };
  }

  /**
   * Resize renderer when canvas size changes
   */
  public resize(width: number, height: number): void {
    this.canvas.width = width;
    this.canvas.height = height;
    
    // Update camera viewport
    const viewport = new Rectangle(0, 0, width, height);
    this.camera = new Camera(viewport, this.camera.getConfig());
  }

  /**
   * Enable or disable debug mode
   */
  public setDebugMode(enabled: boolean): void {
    this.config.debugMode = enabled;
  }

  /**
   * Get rendering statistics
   */
  public getStats(): {
    particleCount: number;
    cameraPosition: Vector2;
    viewportCulling: boolean;
  } {
    return {
      particleCount: this.particleSystem.getParticleCount(),
      cameraPosition: this.camera.position.clone(),
      viewportCulling: this.config.enableViewportCulling
    };
  }
}
