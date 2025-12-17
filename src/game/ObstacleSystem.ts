import { Vector2 } from '../utils/Vector2';
import { Rectangle } from '../utils/Rectangle';
import { Obstacle, ObstacleType } from '../terrain/TerrainGenerator';

/**
 * Pool for reusing obstacle objects to improve performance
 */
class ObstaclePool {
  private availableObstacles: Obstacle[] = [];
  private usedObstacles: Set<string> = new Set();

  /**
   * Get an obstacle from the pool or create a new one
   */
  public getObstacle(id: string, position: Vector2, type: ObstacleType): Obstacle {
    let obstacle = this.availableObstacles.pop();
    
    if (!obstacle) {
      obstacle = {
        id,
        position: position.clone(),
        type,
        bounds: this.createBounds(type, position),
        sprite: type
      };
    } else {
      // Reuse existing obstacle
      obstacle.id = id;
      obstacle.position.set(position.x, position.y);
      obstacle.type = type;
      obstacle.bounds = this.createBounds(type, position);
      obstacle.sprite = type;
    }
    
    this.usedObstacles.add(id);
    return obstacle;
  }

  /**
   * Return an obstacle to the pool for reuse
   */
  public returnObstacle(obstacle: Obstacle): void {
    if (this.usedObstacles.has(obstacle.id)) {
      this.usedObstacles.delete(obstacle.id);
      this.availableObstacles.push(obstacle);
    }
  }

  /**
   * Create collision bounds for different obstacle types
   */
  private createBounds(type: ObstacleType, position: Vector2): Rectangle {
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
   * Get the current pool statistics
   */
  public getStats(): { available: number; used: number } {
    return {
      available: this.availableObstacles.length,
      used: this.usedObstacles.size
    };
  }

  /**
   * Clear all obstacles from the pool
   */
  public clear(): void {
    this.availableObstacles.length = 0;
    this.usedObstacles.clear();
  }
}

/**
 * Configuration for obstacle system behavior
 */
export interface ObstacleSystemConfig {
  collisionEnabled: boolean;
  poolingEnabled: boolean;
  maxObstaclesPerSegment: number;
  minObstacleSpacing: number;
  obstacleChance: number;
}

/**
 * System for managing obstacles, collision detection, and performance optimization
 */
export class ObstacleSystem {
  private config: ObstacleSystemConfig;
  private obstaclePool: ObstaclePool;
  private activeObstacles: Map<string, Obstacle> = new Map();

  constructor(config: Partial<ObstacleSystemConfig> = {}) {
    this.config = {
      collisionEnabled: true,
      poolingEnabled: true,
      maxObstaclesPerSegment: 3,
      minObstacleSpacing: 50,
      obstacleChance: 0.1,
      ...config
    };
    
    this.obstaclePool = new ObstaclePool();
  }

  /**
   * Create obstacles for a terrain segment with proper spacing and placement
   */
  public createObstaclesForSegment(
    segmentId: string,
    startX: number,
    endX: number,
    getHeightAtX: (x: number) => number
  ): Obstacle[] {
    const obstacles: Obstacle[] = [];
    
    if (Math.random() > this.config.obstacleChance) {
      return obstacles;
    }

    const segmentWidth = endX - startX;
    const numObstacles = Math.min(
      Math.floor(Math.random() * this.config.maxObstaclesPerSegment) + 1,
      Math.floor(segmentWidth / this.config.minObstacleSpacing)
    );

    // Generate obstacle positions with proper spacing
    const positions: number[] = [];
    for (let i = 0; i < numObstacles; i++) {
      let attempts = 0;
      let x: number;
      
      do {
        x = startX + Math.random() * segmentWidth;
        attempts++;
      } while (
        attempts < 10 && 
        positions.some(pos => Math.abs(pos - x) < this.config.minObstacleSpacing)
      );
      
      if (attempts < 10) {
        positions.push(x);
      }
    }

    // Create obstacles at valid positions
    positions.forEach((x, index) => {
      const y = getHeightAtX(x);
      const position = new Vector2(x, y);
      const type = this.selectObstacleType();
      const id = `${segmentId}_obstacle_${index}`;
      
      const obstacle = this.config.poolingEnabled
        ? this.obstaclePool.getObstacle(id, position, type)
        : this.createObstacle(id, position, type);
      
      obstacles.push(obstacle);
      this.activeObstacles.set(id, obstacle);
    });

    return obstacles;
  }

  /**
   * Select a random obstacle type based on distribution
   */
  private selectObstacleType(): ObstacleType {
    const rand = Math.random();
    if (rand < 0.6) {
      return ObstacleType.TREE;
    } else if (rand < 0.9) {
      return ObstacleType.ROCK;
    } else {
      return ObstacleType.CLIFF;
    }
  }

  /**
   * Create a new obstacle without using the pool
   */
  private createObstacle(id: string, position: Vector2, type: ObstacleType): Obstacle {
    return {
      id,
      position: position.clone(),
      type,
      bounds: this.createObstacleBounds(type, position),
      sprite: type
    };
  }

  /**
   * Create collision bounds for different obstacle types
   */
  private createObstacleBounds(type: ObstacleType, position: Vector2): Rectangle {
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
   * Check collision between player and all active obstacles
   */
  public checkCollisions(playerBounds: Rectangle): Obstacle | null {
    if (!this.config.collisionEnabled) {
      return null;
    }

    for (const obstacle of this.activeObstacles.values()) {
      if (playerBounds.intersects(obstacle.bounds)) {
        return obstacle;
      }
    }

    return null;
  }

  /**
   * Check collision between player and obstacles in a specific area
   */
  public checkCollisionsInArea(playerBounds: Rectangle, minX: number, maxX: number): Obstacle | null {
    if (!this.config.collisionEnabled) {
      return null;
    }

    for (const obstacle of this.activeObstacles.values()) {
      if (obstacle.position.x >= minX && 
          obstacle.position.x <= maxX && 
          playerBounds.intersects(obstacle.bounds)) {
        return obstacle;
      }
    }

    return null;
  }

  /**
   * Get all obstacles in a specific X range
   */
  public getObstaclesInRange(minX: number, maxX: number): Obstacle[] {
    return Array.from(this.activeObstacles.values()).filter(obstacle =>
      obstacle.position.x >= minX && obstacle.position.x <= maxX
    );
  }

  /**
   * Remove obstacles that are no longer needed (behind the player)
   */
  public cleanupObstacles(minX: number): void {
    const obstaclesToRemove: string[] = [];
    
    for (const [id, obstacle] of this.activeObstacles) {
      if (obstacle.position.x < minX) {
        obstaclesToRemove.push(id);
        
        // Return to pool if pooling is enabled
        if (this.config.poolingEnabled) {
          this.obstaclePool.returnObstacle(obstacle);
        }
      }
    }
    
    obstaclesToRemove.forEach(id => this.activeObstacles.delete(id));
  }

  /**
   * Get all currently active obstacles
   */
  public getAllObstacles(): Obstacle[] {
    return Array.from(this.activeObstacles.values());
  }

  /**
   * Get obstacle by ID
   */
  public getObstacle(id: string): Obstacle | undefined {
    return this.activeObstacles.get(id);
  }

  /**
   * Remove a specific obstacle
   */
  public removeObstacle(id: string): boolean {
    const obstacle = this.activeObstacles.get(id);
    if (obstacle) {
      this.activeObstacles.delete(id);
      
      if (this.config.poolingEnabled) {
        this.obstaclePool.returnObstacle(obstacle);
      }
      
      return true;
    }
    return false;
  }

  /**
   * Update obstacle system configuration
   */
  public updateConfig(newConfig: Partial<ObstacleSystemConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Get current configuration
   */
  public getConfig(): ObstacleSystemConfig {
    return { ...this.config };
  }

  /**
   * Get system statistics
   */
  public getStats(): {
    activeObstacles: number;
    poolStats: { available: number; used: number };
  } {
    return {
      activeObstacles: this.activeObstacles.size,
      poolStats: this.obstaclePool.getStats()
    };
  }

  /**
   * Clear all obstacles and reset the system
   */
  public clear(): void {
    this.activeObstacles.clear();
    this.obstaclePool.clear();
  }

  /**
   * Enable or disable collision detection
   */
  public setCollisionEnabled(enabled: boolean): void {
    this.config.collisionEnabled = enabled;
  }

  /**
   * Enable or disable object pooling
   */
  public setPoolingEnabled(enabled: boolean): void {
    this.config.poolingEnabled = enabled;
  }
}
