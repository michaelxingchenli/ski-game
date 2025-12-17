import { Vector2 } from '../utils/Vector2';
import { Rectangle } from '../utils/Rectangle';
import { Player } from './Player';

/**
 * Collectible coin entity
 */
export interface Collectible {
  id: string;
  position: Vector2;
  collected: boolean;
  value: number;
  magnetRadius: number;
  bounds: Rectangle;
  sprite: string;
}

/**
 * Pool for reusing collectible objects to improve performance
 */
class CollectiblePool {
  private availableCollectibles: Collectible[] = [];
  private usedCollectibles: Set<string> = new Set();

  /**
   * Get a collectible from the pool or create a new one
   */
  public getCollectible(id: string, position: Vector2, value: number = 10): Collectible {
    let collectible = this.availableCollectibles.pop();
    
    if (!collectible) {
      collectible = {
        id,
        position: position.clone(),
        collected: false,
        value,
        magnetRadius: 25,
        bounds: new Rectangle(position.x - 8, position.y - 8, 16, 16),
        sprite: 'coin'
      };
    } else {
      // Reuse existing collectible
      collectible.id = id;
      collectible.position.set(position.x, position.y);
      collectible.collected = false;
      collectible.value = value;
      collectible.magnetRadius = 25;
      collectible.bounds.set(position.x - 8, position.y - 8, 16, 16);
      collectible.sprite = 'coin';
    }
    
    this.usedCollectibles.add(id);
    return collectible;
  }

  /**
   * Return a collectible to the pool for reuse
   */
  public returnCollectible(collectible: Collectible): void {
    if (this.usedCollectibles.has(collectible.id)) {
      this.usedCollectibles.delete(collectible.id);
      this.availableCollectibles.push(collectible);
    }
  }

  /**
   * Get the current pool statistics
   */
  public getStats(): { available: number; used: number } {
    return {
      available: this.availableCollectibles.length,
      used: this.usedCollectibles.size
    };
  }

  /**
   * Clear all collectibles from the pool
   */
  public clear(): void {
    this.availableCollectibles.length = 0;
    this.usedCollectibles.clear();
  }
}

/**
 * Configuration for collectible system behavior
 */
export interface CollectibleSystemConfig {
  collectionEnabled: boolean;
  poolingEnabled: boolean;
  magnetismEnabled: boolean;
  maxCollectiblesPerSegment: number;
  minCollectibleSpacing: number;
  collectibleChance: number;
  coinValue: number;
  magnetRadius: number;
  magnetStrength: number;
}

/**
 * System for managing collectibles, collection detection, magnetism, and performance optimization
 */
export class CollectibleSystem {
  private config: CollectibleSystemConfig;
  private collectiblePool: CollectiblePool;
  private activeCollectibles: Map<string, Collectible> = new Map();
  private collectedCount: number = 0;
  private totalValue: number = 0;

  constructor(config: Partial<CollectibleSystemConfig> = {}) {
    this.config = {
      collectionEnabled: true,
      poolingEnabled: true,
      magnetismEnabled: true,
      maxCollectiblesPerSegment: 6,
      minCollectibleSpacing: 30,
      collectibleChance: 0.3,
      coinValue: 10,
      magnetRadius: 25,
      magnetStrength: 2.0,
      ...config
    };
    
    this.collectiblePool = new CollectiblePool();
  }

  /**
   * Create collectibles for a terrain segment with strategic positioning
   */
  public createCollectiblesForSegment(
    segmentId: string,
    startX: number,
    endX: number,
    getHeightAtX: (x: number) => number
  ): Collectible[] {
    const collectibles: Collectible[] = [];
    
    if (Math.random() > this.config.collectibleChance) {
      return collectibles;
    }

    const segmentWidth = endX - startX;
    const numCollectibles = Math.min(
      Math.floor(Math.random() * this.config.maxCollectiblesPerSegment) + 2,
      Math.floor(segmentWidth / this.config.minCollectibleSpacing)
    );

    // Generate collectible positions with proper spacing
    const positions: number[] = [];
    for (let i = 0; i < numCollectibles; i++) {
      let attempts = 0;
      let x: number;
      
      do {
        x = startX + Math.random() * segmentWidth;
        attempts++;
      } while (
        attempts < 10 && 
        positions.some(pos => Math.abs(pos - x) < this.config.minCollectibleSpacing)
      );
      
      if (attempts < 10) {
        positions.push(x);
      }
    }

    // Create collectibles at valid positions
    positions.forEach((x, index) => {
      const groundY = getHeightAtX(x);
      // Place coins at collectible heights (above ground)
      const y = groundY - 30 - Math.random() * 20; // 30-50 pixels above ground
      const position = new Vector2(x, y);
      const id = `${segmentId}_coin_${index}`;
      
      const collectible = this.config.poolingEnabled
        ? this.collectiblePool.getCollectible(id, position, this.config.coinValue)
        : this.createCollectible(id, position, this.config.coinValue);
      
      collectibles.push(collectible);
      this.activeCollectibles.set(id, collectible);
    });

    return collectibles;
  }

  /**
   * Create a new collectible without using the pool
   */
  private createCollectible(id: string, position: Vector2, value: number): Collectible {
    return {
      id,
      position: position.clone(),
      collected: false,
      value,
      magnetRadius: this.config.magnetRadius,
      bounds: new Rectangle(position.x - 8, position.y - 8, 16, 16),
      sprite: 'coin'
    };
  }

  /**
   * Update collectibles with magnetism effect only (collection detection is separate)
   */
  public update(player: Player, deltaTime: number): void {
    if (!this.config.magnetismEnabled) {
      return;
    }

    for (const collectible of this.activeCollectibles.values()) {
      if (collectible.collected) {
        continue;
      }

      const distanceToPlayer = collectible.position.distanceTo(player.position);

      // Apply magnetism effect
      if (distanceToPlayer <= collectible.magnetRadius) {
        this.applyMagnetism(collectible, player, deltaTime);
      }
    }
  }

  /**
   * Apply magnetism effect to pull coins toward the player
   */
  private applyMagnetism(collectible: Collectible, player: Player, deltaTime: number): void {
    const direction = player.position.subtract(collectible.position).normalize();
    const magnetForce = direction.multiply(this.config.magnetStrength * deltaTime);
    
    collectible.position = collectible.position.add(magnetForce);
    
    // Update collision bounds
    collectible.bounds.set(
      collectible.position.x - 8,
      collectible.position.y - 8,
      16,
      16
    );
  }

  /**
   * Check collection between player and all active collectibles
   */
  public checkCollections(player: Player): Collectible[] {
    const collectedCoins: Collectible[] = [];

    if (!this.config.collectionEnabled) {
      return collectedCoins;
    }

    for (const collectible of this.activeCollectibles.values()) {
      if (!collectible.collected && collectible.bounds.intersects(player.bounds)) {
        collectible.collected = true;
        this.collectedCount++;
        this.totalValue += collectible.value;
        collectedCoins.push(collectible);
      }
    }

    return collectedCoins;
  }

  /**
   * Get all collectibles in a specific X range
   */
  public getCollectiblesInRange(minX: number, maxX: number): Collectible[] {
    return Array.from(this.activeCollectibles.values()).filter(collectible =>
      collectible.position.x >= minX && collectible.position.x <= maxX
    );
  }

  /**
   * Get all collectibles near the player (for visual feedback)
   */
  public getCollectiblesNearPlayer(player: Player, radius: number = 50): Collectible[] {
    return Array.from(this.activeCollectibles.values()).filter(collectible =>
      !collectible.collected && 
      collectible.position.distanceTo(player.position) <= radius
    );
  }

  /**
   * Remove collectibles that are no longer needed (behind the player)
   */
  public cleanupCollectibles(minX: number): void {
    const collectiblesToRemove: string[] = [];
    
    for (const [id, collectible] of this.activeCollectibles) {
      if (collectible.position.x < minX) {
        collectiblesToRemove.push(id);
        
        // Return to pool if pooling is enabled
        if (this.config.poolingEnabled) {
          this.collectiblePool.returnCollectible(collectible);
        }
      }
    }
    
    collectiblesToRemove.forEach(id => this.activeCollectibles.delete(id));
  }

  /**
   * Get all currently active collectibles
   */
  public getAllCollectibles(): Collectible[] {
    return Array.from(this.activeCollectibles.values());
  }

  /**
   * Get all uncollected collectibles
   */
  public getUncollectedCollectibles(): Collectible[] {
    return Array.from(this.activeCollectibles.values()).filter(c => !c.collected);
  }

  /**
   * Get collectible by ID
   */
  public getCollectible(id: string): Collectible | undefined {
    return this.activeCollectibles.get(id);
  }

  /**
   * Remove a specific collectible
   */
  public removeCollectible(id: string): boolean {
    const collectible = this.activeCollectibles.get(id);
    if (collectible) {
      this.activeCollectibles.delete(id);
      
      if (this.config.poolingEnabled) {
        this.collectiblePool.returnCollectible(collectible);
      }
      
      return true;
    }
    return false;
  }

  /**
   * Get collection statistics
   */
  public getCollectionStats(): {
    collectedCount: number;
    totalValue: number;
    activeCount: number;
    uncollectedCount: number;
  } {
    const uncollectedCount = this.getUncollectedCollectibles().length;
    
    return {
      collectedCount: this.collectedCount,
      totalValue: this.totalValue,
      activeCount: this.activeCollectibles.size,
      uncollectedCount
    };
  }

  /**
   * Update collectible system configuration
   */
  public updateConfig(newConfig: Partial<CollectibleSystemConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Get current configuration
   */
  public getConfig(): CollectibleSystemConfig {
    return { ...this.config };
  }

  /**
   * Get system statistics
   */
  public getStats(): {
    activeCollectibles: number;
    collectedCount: number;
    totalValue: number;
    poolStats: { available: number; used: number };
  } {
    return {
      activeCollectibles: this.activeCollectibles.size,
      collectedCount: this.collectedCount,
      totalValue: this.totalValue,
      poolStats: this.collectiblePool.getStats()
    };
  }

  /**
   * Clear all collectibles and reset the system
   */
  public clear(): void {
    this.activeCollectibles.clear();
    this.collectiblePool.clear();
    this.collectedCount = 0;
    this.totalValue = 0;
  }

  /**
   * Reset collection statistics without clearing active collectibles
   */
  public resetStats(): void {
    this.collectedCount = 0;
    this.totalValue = 0;
  }

  /**
   * Enable or disable collection detection
   */
  public setCollectionEnabled(enabled: boolean): void {
    this.config.collectionEnabled = enabled;
  }

  /**
   * Enable or disable magnetism effect
   */
  public setMagnetismEnabled(enabled: boolean): void {
    this.config.magnetismEnabled = enabled;
  }

  /**
   * Enable or disable object pooling
   */
  public setPoolingEnabled(enabled: boolean): void {
    this.config.poolingEnabled = enabled;
  }
}
