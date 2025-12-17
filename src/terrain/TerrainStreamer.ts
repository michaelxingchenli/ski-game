import { TerrainGenerator, TerrainSegment } from './TerrainGenerator';
import { Vector2 } from '../utils/Vector2';

/**
 * Configuration for terrain streaming
 */
export interface StreamingConfig {
  generateAheadDistance: number; // How far ahead to generate terrain
  cleanupBehindDistance: number; // How far behind to keep terrain
  segmentWidth: number; // Width of each terrain segment
}

/**
 * Manages terrain streaming - generates ahead and cleans up behind player
 */
export class TerrainStreamer {
  private terrainGenerator: TerrainGenerator;
  private config: StreamingConfig;
  private lastGeneratedX: number = 0;
  private playerPosition: Vector2 = new Vector2(0, 0);

  constructor(terrainGenerator: TerrainGenerator, config: Partial<StreamingConfig> = {}) {
    this.terrainGenerator = terrainGenerator;
    this.config = {
      generateAheadDistance: 1000,
      cleanupBehindDistance: 500,
      segmentWidth: 200,
      ...config
    };
  }

  /**
   * Update terrain streaming based on player position
   */
  public update(playerPosition: Vector2): void {
    this.playerPosition = playerPosition.clone();
    
    // Generate terrain ahead of player
    this.generateAhead();
    
    // Clean up terrain behind player
    this.cleanupBehind();
  }

  /**
   * Generate terrain segments ahead of the player
   */
  private generateAhead(): void {
    const targetX = this.playerPosition.x + this.config.generateAheadDistance;
    
    // Generate segments until we reach the target distance
    while (this.lastGeneratedX < targetX) {
      this.terrainGenerator.generateSegment(this.lastGeneratedX);
      this.lastGeneratedX += this.config.segmentWidth;
    }
  }

  /**
   * Clean up terrain segments behind the player
   */
  private cleanupBehind(): void {
    const minX = this.playerPosition.x - this.config.cleanupBehindDistance;
    this.terrainGenerator.cleanupSegments(minX);
  }

  /**
   * Initialize terrain streaming with initial segments
   */
  public initialize(startX: number = 0): void {
    this.lastGeneratedX = startX;
    this.playerPosition.set(startX, 0);
    
    // Generate initial terrain segments
    const initialSegments = Math.ceil(this.config.generateAheadDistance / this.config.segmentWidth) + 2;
    
    for (let i = 0; i < initialSegments; i++) {
      this.terrainGenerator.generateSegment(this.lastGeneratedX);
      this.lastGeneratedX += this.config.segmentWidth;
    }
  }

  /**
   * Get all terrain segments in view range
   */
  public getVisibleSegments(viewStartX: number, viewEndX: number): TerrainSegment[] {
    return this.terrainGenerator.getSegmentsInRange(viewStartX, viewEndX);
  }

  /**
   * Get terrain height at specific X coordinate
   */
  public getTerrainHeight(x: number): number {
    const terrainPoint = this.terrainGenerator.getTerrainPoint(x);
    return terrainPoint ? terrainPoint.y : 0;
  }

  /**
   * Get terrain point with surface normal
   */
  public getTerrainPoint(x: number) {
    return this.terrainGenerator.getTerrainPoint(x);
  }

  /**
   * Get all active segments
   */
  public getAllSegments(): TerrainSegment[] {
    return this.terrainGenerator.getAllSegments();
  }

  /**
   * Update streaming configuration
   */
  public updateConfig(newConfig: Partial<StreamingConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Get current streaming configuration
   */
  public getConfig(): StreamingConfig {
    return { ...this.config };
  }

  /**
   * Force generation of terrain up to a specific X coordinate
   */
  public ensureTerrainUpTo(x: number): void {
    while (this.lastGeneratedX < x) {
      this.terrainGenerator.generateSegment(this.lastGeneratedX);
      this.lastGeneratedX += this.config.segmentWidth;
    }
  }

  /**
   * Get the furthest X coordinate that has been generated
   */
  public getLastGeneratedX(): number {
    return this.lastGeneratedX;
  }

  /**
   * Reset the terrain streamer
   */
  public reset(): void {
    this.lastGeneratedX = 0;
    this.playerPosition.set(0, 0);
    this.terrainGenerator.cleanupSegments(Number.MAX_SAFE_INTEGER); // Clean up all segments
  }
}
