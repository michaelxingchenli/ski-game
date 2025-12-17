# Downhill Ski Game Design Document

## Overview

The Downhill Ski Game is a web-based endless runner inspired by Alto's Adventure, featuring smooth physics-based skiing mechanics, procedural terrain generation, and simple touch controls. The game emphasizes relaxing, meditative gameplay with minimalist aesthetics and responsive controls suitable for both desktop and mobile platforms.

The core gameplay loop involves skiing down an endless procedurally generated slope, jumping over obstacles, performing flips for bonus points, collecting coins, and trying to achieve the highest possible score before crashing. The game uses HTML5 Canvas for rendering and implements custom physics for realistic skiing mechanics.

## Architecture

The game follows a modular architecture with clear separation of concerns:

```
Game Engine Core
├── Renderer (Canvas-based graphics)
├── Input Manager (Touch/Keyboard handling)
├── Physics Engine (Movement, collision, gravity)
├── Game State Manager (Menu, Playing, GameOver)
└── Audio Manager (Sound effects and music)

Game Systems
├── Terrain Generator (Procedural landscape creation)
├── Player Controller (Skiing mechanics and animations)
├── Obstacle System (Trees, rocks placement and collision)
├── Collectible System (Coin placement and collection)
├── Scoring System (Distance, flips, coins tracking)
└── Camera System (Smooth following and positioning)
```

The architecture uses an Entity-Component-System (ECS) pattern for game objects, allowing flexible composition of behaviors and efficient updates.

## Components and Interfaces

### Core Engine Components

**GameEngine**
- Manages the main game loop (update/render cycle)
- Coordinates all subsystems
- Handles state transitions between menu, gameplay, and game over

**Renderer**
- Canvas-based 2D rendering system
- Handles sprite drawing, background gradients, and particle effects
- Manages viewport and camera transformations
- Optimizes rendering through object culling

**InputManager**
- Unified input handling for touch, mouse, and keyboard
- Provides event-driven input callbacks
- Handles gesture recognition (tap vs long press)
- Manages input state for responsive controls

**PhysicsEngine**
- Custom 2D physics simulation optimized for skiing mechanics
- Handles gravity, velocity, acceleration, and collision detection
- Implements terrain following and slope calculations
- Manages airborne physics and rotation dynamics

### Game System Components

**TerrainGenerator**
- Procedural generation of smooth, skiable terrain using Perlin noise
- Dynamic terrain streaming (generate ahead, cleanup behind)
- Placement algorithms for obstacles and collectibles
- Terrain mesh generation for physics collision

**PlayerController**
- Skiing state machine (grounded, airborne, flipping, crashed)
- Jump mechanics with variable height based on input timing
- Flip rotation system with success/failure detection
- Animation state management and sprite selection

**ObstacleSystem**
- Manages trees, rocks, and other static obstacles
- Collision detection with player
- Obstacle pooling for performance optimization
- Variety in obstacle types and sizes

**CollectibleSystem**
- Coin placement along terrain with strategic positioning
- Collection detection and visual/audio feedback
- Coin magnetism effect for improved player experience
- Collectible pooling and recycling

**ScoringSystem**
- Real-time score calculation based on distance, flips, and coins
- Multiplier system for consecutive successful actions
- High score persistence using localStorage
- Score breakdown display at game end

## Data Models

### Player Entity
```typescript
interface Player {
  position: Vector2;
  velocity: Vector2;
  rotation: number;
  state: PlayerState; // GROUNDED, AIRBORNE, FLIPPING, CRASHED
  flipProgress: number; // 0-1 for flip animation
  isFlipping: boolean;
  groundContact: boolean;
  sprite: SpriteAnimation;
}

enum PlayerState {
  GROUNDED = "grounded",
  AIRBORNE = "airborne", 
  FLIPPING = "flipping",
  CRASHED = "crashed"
}
```

### Terrain Data
```typescript
interface TerrainSegment {
  id: string;
  startX: number;
  endX: number;
  heightPoints: number[]; // Y coordinates for terrain mesh
  obstacles: Obstacle[];
  collectibles: Collectible[];
}

interface TerrainPoint {
  x: number;
  y: number;
  normal: Vector2; // Surface normal for physics
}
```

### Game Objects
```typescript
interface Obstacle {
  id: string;
  position: Vector2;
  type: ObstacleType; // TREE, ROCK, CLIFF
  bounds: Rectangle;
  sprite: string;
}

interface Collectible {
  id: string;
  position: Vector2;
  collected: boolean;
  value: number;
  magnetRadius: number;
}
```

### Score Data
```typescript
interface GameScore {
  distance: number;
  flips: number;
  coins: number;
  totalScore: number;
  multiplier: number;
  breakdown: {
    distancePoints: number;
    flipPoints: number;
    coinPoints: number;
  };
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

<function_calls>
<invoke name="prework">
<parameter name="featureName">downhill-ski-game

Based on the prework analysis, I've identified several key properties that can be combined and refined:

**Property Reflection:**
- Properties 3.2 and 3.3 (collision with rocks/trees) can be combined into a general obstacle collision property
- Properties 5.2 and 5.3 (flip/coin scoring) are distinct and should remain separate
- Properties 6.1, 6.2, and 6.3 (various crash conditions) can be combined into a general crash detection property
- Properties 2.4 and 2.2 (terrain cleanup and generation) are related but test different aspects

**Property 1: Jump Input Response**
*For any* game state where the player is grounded, triggering a jump input should result in the player gaining upward velocity
**Validates: Requirements 1.1**

**Property 2: Flip Initiation**
*For any* valid game state, long press input should initiate flip rotation when the player is airborne
**Validates: Requirements 1.2**

**Property 3: Flip Physics Conservation**
*For any* flip sequence, the player should maintain forward momentum while completing 360-degree rotation
**Validates: Requirements 1.3**

**Property 4: Successful Flip Scoring**
*For any* completed flip that lands correctly, the score system should award bonus points
**Validates: Requirements 1.4**

**Property 5: Terrain Downhill Progression**
*For any* generated terrain segment, the overall slope should progress downward without net upward movement
**Validates: Requirements 2.1, 2.5**

**Property 6: Terrain Streaming**
*For any* player forward movement, new terrain should be generated ahead and old terrain should be cleaned up behind
**Validates: Requirements 2.2, 2.4**

**Property 7: Terrain Smoothness**
*For any* generated terrain, adjacent height points should have smooth transitions without sharp discontinuities
**Validates: Requirements 2.3**

**Property 8: Obstacle Collision Game Over**
*For any* collision between the player and any obstacle (tree or rock), the game session should immediately end
**Validates: Requirements 3.2, 3.3**

**Property 9: Obstacle Placement Validity**
*For any* generated terrain with obstacles, obstacles should be positioned on or near the ground surface with navigable spacing
**Validates: Requirements 3.4, 3.5**

**Property 10: Coin Collection Mechanics**
*For any* collision between the player and a coin, the coin should be removed and the coin counter should increment
**Validates: Requirements 4.2**

**Property 11: Coin Scoring**
*For any* coin collection, the score system should add points to the current total score
**Validates: Requirements 4.3**

**Property 12: Distance Tracking**
*For any* player movement during an active game session, the distance traveled should continuously increase
**Validates: Requirements 5.1**

**Property 13: Score Calculation Consistency**
*For any* game session end, the final score should correctly combine distance points, flip points, and coin points
**Validates: Requirements 5.4**

**Property 14: Crash Detection**
*For any* incorrect landing, obstacle collision, or out-of-bounds condition, the game session should end and transition to game over state
**Validates: Requirements 1.5, 6.1, 6.2, 6.3, 8.4**

**Property 15: Physics Consistency**
*For any* game state, gravity should be consistently applied and jump trajectories should be calculated based on current speed and jump force
**Validates: Requirements 7.1, 7.2**

**Property 16: Terrain Following**
*For any* player landing on terrain, the player's orientation should adjust to match the slope angle
**Validates: Requirements 7.3**

**Property 17: Airborne Rotation Control**
*For any* airborne state, long press input should affect the player's rotation
**Validates: Requirements 7.4**

## Error Handling

The game implements comprehensive error handling across all systems:

**Physics Engine Errors**
- Handles division by zero in slope calculations
- Prevents infinite velocity accumulation
- Validates collision detection bounds
- Gracefully handles NaN values in physics calculations

**Terrain Generation Errors**
- Validates terrain height bounds to prevent extreme values
- Handles noise function edge cases
- Ensures minimum terrain segment sizes
- Prevents obstacle placement conflicts

**Input System Errors**
- Handles rapid input sequences without state corruption
- Validates touch/mouse coordinates
- Prevents input during invalid game states
- Manages input event cleanup on state transitions

**Rendering Errors**
- Handles canvas context loss and recovery
- Validates sprite loading and fallback to colored rectangles
- Manages viewport bounds checking
- Prevents rendering of invalid or null objects

**Game State Errors**
- Validates state transitions to prevent invalid states
- Handles save/load errors for high scores
- Manages memory cleanup on game restart
- Prevents score calculation overflow

## Testing Strategy

The testing approach combines unit testing for specific functionality with property-based testing for universal behaviors:

**Unit Testing Framework**: Jest will be used for unit tests, focusing on:
- Specific input/output examples for core functions
- Edge cases like empty terrain segments or zero velocity
- Integration points between game systems
- Error condition handling and recovery

**Property-Based Testing Framework**: fast-check will be used for property-based tests, with each test configured to run a minimum of 100 iterations. Each property-based test will be tagged with a comment explicitly referencing the correctness property from this design document using the format: `**Feature: downhill-ski-game, Property {number}: {property_text}**`

**Testing Coverage**:
- Unit tests verify concrete examples and edge cases work correctly
- Property tests verify universal properties hold across all valid inputs
- Integration tests ensure systems work together properly
- Performance tests validate frame rate consistency

**Test Data Generation**:
- Smart generators that create realistic game states
- Terrain generators that produce valid skiing surfaces
- Player state generators that respect physics constraints
- Input sequence generators for complex interaction testing

The dual testing approach ensures both specific bugs are caught (unit tests) and general correctness is verified (property tests), providing comprehensive validation of the game's behavior across all possible scenarios.
