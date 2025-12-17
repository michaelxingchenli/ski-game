import { Vector2 } from '../utils/Vector2';
import { Rectangle } from '../utils/Rectangle';

/**
 * Represents a single terrain segment with height data and game objects
 */
export interface TerrainSegment {
  id: string;
  startX: number;
  endX: number;
  heightPoints: number[]; // Y coordinates for terrain mesh
  obstacles: Obstacle[];
  collectibles: Collectible[];
}

/**
 * A point on the terrain with position and surface normal
 */
export interface TerrainPoint {
  x: number;
  y: number;
  normal: Vector2; // Surface normal for physics
}

/**
 * Obstacle types that can be placed on terrain
 */
export enum ObstacleType {
  TREE = "tree",
  ROCK = "rock",
  CLIFF = "cliff"
}

/**
 * Obstacle entity with collision bounds
 */
export interface Obstacle {
  id: string;
  position: Vector2;
  type: ObstacleType;
  bounds: Rectangle;
  sprite: string;
}

/**
 * Collectible coin entity
 */
export interface Collectible {
  id: string;
  position: Vector2;
  collected: boolean;
  value: number;
  magnetRadius: number;
}

/**
 * Configuration for terrain generation
 */
export interface TerrainConfig {
  segmentWidth: number;
  pointsPerSegment: number;
  baseHeight: number;
  noiseScale: number;
  downhillSlope: number;
  maxSteepness: number;
  obstacleChance: number;
  collectibleChance: number;
}

/**
 * Procedural terrain generator using Perlin noise for smooth, natural slopes
 */
export class TerrainGenerator {
  private config: TerrainConfig;
  private segments: Map<string, TerrainSegment> = new Map();
  private nextSegmentId: number = 0;
  private noiseOffset: number = 0;
  private currentHeight: number;

  constructor(config: Partial<TerrainConfig> = {}) {
    this.config = {
      segmentWidth: 200,
      pointsPerSegment: 20,
      baseHeight: 400,
      noiseScale: 0.01,
      downhillSlope: 0.5, // Pixels per unit X for downhill progression
      maxSteepness: 2.0, // Maximum slope change between adjacent points
      obstacleChance: 0.1, // 10% chance per segment
      collectibleChance: 0.3, // 30% chance per segment
      ...config
    };
    
    this.currentHeight = this.config.baseHeight;
  }

  /**
   * Generate a new terrain segment at the specified X position
   */
  public generateSegment(startX: number): TerrainSegment {
    const segment: TerrainSegment = {
      id: `segment_${this.nextSegmentId++}`,
      startX,
      endX: startX + this.config.segmentWidth,
      heightPoints: [],
      obstacles: [],
      collectibles: []
    };

    // Generate height points using Perlin noise
    this.generateHeightPoints(segment);
    
    // Place obstacles and collectibles
    this.placeObstacles(segment);
    this.placeCollectibles(segment);

    this.segments.set(segment.id, segment);
    return segment;
  }

  /**
   * Generate height points for a terrain segment using Perlin noise
   */
  private generateHeightPoints(segment: TerrainSegment): void {
    const pointSpacing = this.config.segmentWidth / (this.config.pointsPerSegment - 1);
    
    for (let i = 0; i < this.config.pointsPerSegment; i++) {
      const x = segment.startX + i * pointSpacing;
      
      // Use Perlin noise for natural terrain variation
      const noiseValue = this.perlinNoise((x + this.noiseOffset) * this.config.noiseScale);
      
      // Apply downhill progression
      const downhillOffset = x * this.config.downhillSlope;
      
      // Combine noise with downhill progression
      let height = this.config.baseHeight + noiseValue * 100 + downhillOffset;
      
      // Ensure smooth transitions by limiting steepness
      if (segment.heightPoints.length > 0) {
        const prevHeight = segment.heightPoints[segment.heightPoints.length - 1];
        const maxChange = this.config.maxSteepness * pointSpacing;
        
        if (Math.abs(height - prevHeight) > maxChange) {
          height = prevHeight + Math.sign(height - prevHeight) * maxChange;
        }
      }
      
      segment.heightPoints.push(height);
      this.currentHeight = height;
    }
  }

  /**
   * Simple Perlin noise implementation for terrain generation
   */
  private perlinNoise(x: number): number {
    // Simple 1D Perlin noise approximation
    const intX = Math.floor(x);
    const fracX = x - intX;
    
    // Fade function for smooth interpolation
    const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
    
    // Hash function for pseudo-random gradients
    const hash = (n: number) => {
      n = ((n << 13) ^ n);
      return (1.0 - ((n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff) / 1073741824.0);
    };
    
    // Get gradients at integer points
    const grad1 = hash(intX);
    const grad2 = hash(intX + 1);
    
    // Interpolate between gradients
    const u = fade(fracX);
    return grad1 * (1 - u) + grad2 * u;
  }

  /**
   * Place obstacles on the terrain segment
   */
  private placeObstacles(segment: TerrainSegment): void {
    if (Math.random() < this.config.obstacleChance) {
      const numObstacles = Math.floor(Math.random() * 3) + 1; // 1-3 obstacles
      
      for (let i = 0; i < numObstacles; i++) {
        const x = segment.startX + Math.random() * this.config.segmentWidth;
        const y = this.getHeightAtX(segment, x);
        
        // Ensure obstacles don't overlap
        const minDistance = 50;
        const tooClose = segment.obstacles.some(obs => 
          Math.abs(obs.position.x - x) < minDistance
        );
        
        if (!tooClose) {
          const obstacleType = Math.random() < 0.6 ? ObstacleType.TREE : ObstacleType.ROCK;
          const obstacle: Obstacle = {
            id: `obstacle_${segment.id}_${i}`,
            position: new Vector2(x, y),
            type: obstacleType,
            bounds: this.getObstacleBounds(obstacleType, new Vector2(x, y)),
            sprite: obstacleType
          };
          
          segment.obstacles.push(obstacle);
        }
      }
    }
  }

  /**
   * Place collectibles on the terrain segment
   */
  private placeCollectibles(segment: TerrainSegment): void {
    if (Math.random() < this.config.collectibleChance) {
      const numCoins = Math.floor(Math.random() * 5) + 2; // 2-6 coins
      
      for (let i = 0; i < numCoins; i++) {
        const x = segment.startX + Math.random() * this.config.segmentWidth;
        const y = this.getHeightAtX(segment, x) - 30; // Place coins above ground
        
        const collectible: Collectible = {
          id: `coin_${segment.id}_${i}`,
          position: new Vector2(x, y),
          collected: false,
          value: 10,
          magnetRadius: 25
        };
        
        segment.collectibles.push(collectible);
      }
    }
  }

  /**
   * Get the height of terrain at a specific X coordinate within a segment
   */
  private getHeightAtX(segment: TerrainSegment, x: number): number {
    if (x < segment.startX || x > segment.endX) {
      return this.config.baseHeight;
    }
    
    const pointSpacing = this.config.segmentWidth / (this.config.pointsPerSegment - 1);
    const index = (x - segment.startX) / pointSpacing;
    const lowerIndex = Math.floor(index);
    const upperIndex = Math.ceil(index);
    
    if (lowerIndex === upperIndex || upperIndex >= segment.heightPoints.length) {
      return segment.heightPoints[lowerIndex] || this.config.baseHeight;
    }
    
    // Linear interpolation between height points
    const t = index - lowerIndex;
    const lowerHeight = segment.heightPoints[lowerIndex];
    const upperHeight = segment.heightPoints[upperIndex];
    
    return lowerHeight + (upperHeight - lowerHeight) * t;
  }

  /**
   * Get collision bounds for different obstacle types
   */
  private getObstacleBounds(type: ObstacleType, position: Vector2): Rectangle {
    switch (type) {
      case ObstacleType.TREE:
        return new Rectangle(position.x - 15, position.y - 40, 30, 40);
      case ObstacleType.ROCK:
        return new Rectangle(position.x - 20, position.y - 25, 40, 25);
      case ObstacleType.CLIFF:
        return new Rectangle(position.x - 30, position.y - 60, 60, 60);
      default:
        return new Rectangle(position.x - 10, position.y - 10, 20, 20);
    }
  }

  /**
   * Get terrain point with surface normal at specific X coordinate
   */
  public getTerrainPoint(x: number): TerrainPoint | null {
    // Find the segment containing this X coordinate
    const segment = Array.from(this.segments.values()).find(s => 
      x >= s.startX && x <= s.endX
    );
    
    if (!segment) {
      return null;
    }
    
    const y = this.getHeightAtX(segment, x);
    const normal = this.calculateSurfaceNormal(segment, x);
    
    return { x, y, normal };
  }

  /**
   * Calculate surface normal at a point for physics
   */
  private calculateSurfaceNormal(segment: TerrainSegment, x: number): Vector2 {
    const delta = 5; // Small offset for gradient calculation
    const leftHeight = this.getHeightAtX(segment, x - delta);
    const rightHeight = this.getHeightAtX(segment, x + delta);
    
    // Calculate slope and convert to normal vector
    const slope = (rightHeight - leftHeight) / (2 * delta);
    const normal = new Vector2(-slope, 1).normalize();
    
    return normal;
  }

  /**
   * Get all segments in the specified X range
   */
  public getSegmentsInRange(startX: number, endX: number): TerrainSegment[] {
    return Array.from(this.segments.values()).filter(segment =>
      segment.endX >= startX && segment.startX <= endX
    );
  }

  /**
   * Remove segments that are no longer needed (behind the player)
   */
  public cleanupSegments(minX: number): void {
    const segmentsToRemove: string[] = [];
    
    for (const [id, segment] of this.segments) {
      if (segment.endX < minX) {
        segmentsToRemove.push(id);
      }
    }
    
    segmentsToRemove.forEach(id => this.segments.delete(id));
  }

  /**
   * Get all active terrain segments
   */
  public getAllSegments(): TerrainSegment[] {
    return Array.from(this.segments.values());
  }

  /**
   * Get the current terrain configuration
   */
  public getConfig(): TerrainConfig {
    return { ...this.config };
  }

  /**
   * Update terrain configuration
   */
  public updateConfig(newConfig: Partial<TerrainConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }
}
