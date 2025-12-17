# Downhill Ski Game

A relaxing downhill skiing game inspired by Alto's Adventure, featuring simple tap-to-jump controls, procedurally generated terrain with obstacles, collectible coins, and scoring based on distance, tricks, and collection performance.

## Features

- HTML5 Canvas-based game engine with TypeScript
- Simple touch/keyboard controls suitable for mobile and desktop
- Procedural terrain generation
- Physics-based skiing mechanics
- Collectible coins and obstacle avoidance
- Scoring system based on distance, flips, and coins

## Development Setup

### Prerequisites

- Node.js (v16 or higher)
- npm

### Installation

```bash
npm install
```

### Development

Start the development server:

```bash
npm run dev
```

The game will be available at `http://localhost:3000`

### Building

Build for production:

```bash
npm run build
```

### Testing

Run tests:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

## Project Structure

```
src/
├── engine/          # Core game engine components
│   └── GameEngine.ts
├── game/            # Game-specific logic (to be implemented)
├── utils/           # Utility classes and functions
│   └── Vector2.ts
└── main.ts          # Main entry point
```

## Controls

- **Space/Tap**: Jump
- **Hold Space/Long Press**: Flip (coming soon)

## Technology Stack

- **TypeScript**: Type-safe JavaScript
- **Vite**: Fast build tool and development server
- **HTML5 Canvas**: 2D graphics rendering
- **Jest**: Testing framework
- **fast-check**: Property-based testing library

## Game Architecture

The game follows a modular architecture with clear separation of concerns:

- **GameEngine**: Core game loop, update/render cycle
- **Vector2**: 2D vector mathematics for physics
- **Component Systems**: Modular game systems (to be implemented)

## Next Steps

This is the foundation setup. The next tasks will implement:

1. Physics engine and math utilities
2. Input management system
3. Player controller and state management
4. Terrain generation system
5. Obstacle and collectible systems
6. Scoring and game state management
7. Rendering and visual effects
8. Audio system
9. Performance optimization

## License

MIT License
