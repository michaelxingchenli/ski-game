import { GameStateManager, GameState, GameStateCallbacks, GameUIElements } from './GameStateManager';
import { GameScore } from '../game/ScoringSystem';

// Mock DOM elements
const createMockElement = (id: string): HTMLElement => {
  const element = document.createElement('div');
  element.id = id;
  element.style.display = 'none';
  return element;
};

const createMockCanvas = (): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 600;
  return canvas;
};

describe('GameStateManager', () => {
  let gameStateManager: GameStateManager;
  let mockCallbacks: GameStateCallbacks;
  let mockUIElements: GameUIElements;
  let onStartGameSpy: jest.Mock;
  let onRestartGameSpy: jest.Mock;
  let onReturnToMenuSpy: jest.Mock;
  let onGameOverSpy: jest.Mock;

  beforeEach(() => {
    // Set up DOM
    document.body.innerHTML = '';
    
    // Create mock callbacks
    onStartGameSpy = jest.fn();
    onRestartGameSpy = jest.fn();
    onReturnToMenuSpy = jest.fn();
    onGameOverSpy = jest.fn();
    
    mockCallbacks = {
      onStartGame: onStartGameSpy,
      onRestartGame: onRestartGameSpy,
      onReturnToMenu: onReturnToMenuSpy,
      onGameOver: onGameOverSpy
    };

    // Create mock UI elements
    mockUIElements = {
      canvas: createMockCanvas(),
      menuContainer: createMockElement('menu-container'),
      gameOverContainer: createMockElement('game-over-container'),
      controlsContainer: createMockElement('controls-container')
    };

    // Create GameStateManager
    gameStateManager = new GameStateManager(mockCallbacks, mockUIElements);
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  describe('Initial State', () => {
    test('should start in MENU state', () => {
      expect(gameStateManager.getCurrentState()).toBe(GameState.MENU);
      expect(gameStateManager.isInMenu()).toBe(true);
      expect(gameStateManager.isPlaying()).toBe(false);
      expect(gameStateManager.isGameOver()).toBe(false);
    });

    test('should have menu container visible and others hidden', () => {
      expect(mockUIElements.menuContainer.style.display).toBe('flex');
      expect(mockUIElements.gameOverContainer.style.display).toBe('none');
      expect(mockUIElements.canvas.style.display).toBe('none');
    });
  });

  describe('State Transitions', () => {
    test('should transition from MENU to PLAYING when starting game', () => {
      gameStateManager.startGame();
      
      expect(gameStateManager.getCurrentState()).toBe(GameState.PLAYING);
      expect(gameStateManager.isPlaying()).toBe(true);
      expect(gameStateManager.isInMenu()).toBe(false);
      expect(gameStateManager.isGameOver()).toBe(false);
      expect(onStartGameSpy).toHaveBeenCalledTimes(1);
    });

    test('should transition from PLAYING to GAME_OVER when ending game', () => {
      const mockScore: GameScore = {
        distance: 100,
        flips: 5,
        coins: 10,
        totalScore: 1500,
        multiplier: 2.0,
        breakdown: {
          distancePoints: 100,
          flipPoints: 500,
          coinPoints: 100,
          totalScore: 1500
        }
      };

      gameStateManager.startGame();
      gameStateManager.endGame(mockScore);
      
      expect(gameStateManager.getCurrentState()).toBe(GameState.GAME_OVER);
      expect(gameStateManager.isGameOver()).toBe(true);
      expect(gameStateManager.isPlaying()).toBe(false);
      expect(gameStateManager.isInMenu()).toBe(false);
      expect(onGameOverSpy).toHaveBeenCalledWith(mockScore);
      expect(gameStateManager.getLastScore()).toEqual(mockScore);
    });

    test('should transition from GAME_OVER to PLAYING when restarting', () => {
      const mockScore: GameScore = {
        distance: 100,
        flips: 5,
        coins: 10,
        totalScore: 1500,
        multiplier: 2.0,
        breakdown: {
          distancePoints: 100,
          flipPoints: 500,
          coinPoints: 100,
          totalScore: 1500
        }
      };

      gameStateManager.startGame();
      gameStateManager.endGame(mockScore);
      gameStateManager.restartGame();
      
      expect(gameStateManager.getCurrentState()).toBe(GameState.PLAYING);
      expect(gameStateManager.isPlaying()).toBe(true);
      expect(onRestartGameSpy).toHaveBeenCalledTimes(1);
    });

    test('should transition from any state to MENU when returning to menu', () => {
      // From PLAYING
      gameStateManager.startGame();
      gameStateManager.returnToMenu();
      
      expect(gameStateManager.getCurrentState()).toBe(GameState.MENU);
      expect(gameStateManager.isInMenu()).toBe(true);
      expect(onReturnToMenuSpy).toHaveBeenCalledTimes(1);

      // From GAME_OVER
      const mockScore: GameScore = {
        distance: 100,
        flips: 5,
        coins: 10,
        totalScore: 1500,
        multiplier: 2.0,
        breakdown: {
          distancePoints: 100,
          flipPoints: 500,
          coinPoints: 100,
          totalScore: 1500
        }
      };
      
      gameStateManager.startGame();
      gameStateManager.endGame(mockScore);
      gameStateManager.returnToMenu();
      
      expect(gameStateManager.getCurrentState()).toBe(GameState.MENU);
      expect(gameStateManager.isInMenu()).toBe(true);
      expect(onReturnToMenuSpy).toHaveBeenCalledTimes(2);
    });
  });

  describe('UI Visibility', () => {
    test('should show canvas and hide menu/game-over during PLAYING state', () => {
      gameStateManager.startGame();
      
      expect(mockUIElements.canvas.style.display).toBe('block');
      expect(mockUIElements.menuContainer.style.display).toBe('none');
      expect(mockUIElements.gameOverContainer.style.display).toBe('none');
    });

    test('should show canvas and game-over overlay during GAME_OVER state', () => {
      const mockScore: GameScore = {
        distance: 100,
        flips: 5,
        coins: 10,
        totalScore: 1500,
        multiplier: 2.0,
        breakdown: {
          distancePoints: 100,
          flipPoints: 500,
          coinPoints: 100,
          totalScore: 1500
        }
      };

      gameStateManager.startGame();
      gameStateManager.endGame(mockScore);
      
      expect(mockUIElements.canvas.style.display).toBe('block');
      expect(mockUIElements.menuContainer.style.display).toBe('none');
      expect(mockUIElements.gameOverContainer.style.display).toBe('flex');
    });

    test('should show menu and hide others during MENU state', () => {
      gameStateManager.startGame();
      gameStateManager.returnToMenu();
      
      expect(mockUIElements.menuContainer.style.display).toBe('flex');
      expect(mockUIElements.gameOverContainer.style.display).toBe('none');
      expect(mockUIElements.canvas.style.display).toBe('none');
    });
  });

  describe('Score Display', () => {
    test('should update game over screen with score data', () => {
      const mockScore: GameScore = {
        distance: 150.5,
        flips: 3,
        coins: 7,
        totalScore: 2250,
        multiplier: 1.5,
        breakdown: {
          distancePoints: 150,
          flipPoints: 300,
          coinPoints: 70,
          totalScore: 2250
        }
      };

      // Add score display elements to DOM
      document.body.innerHTML = `
        <div id="final-score-value"></div>
        <div id="distance-score"></div>
        <div id="flip-score"></div>
        <div id="coin-score"></div>
        <div id="distance-points"></div>
        <div id="flip-points"></div>
        <div id="coin-points"></div>
      `;

      gameStateManager.startGame();
      gameStateManager.endGame(mockScore);
      
      expect(document.getElementById('final-score-value')?.textContent).toBe('2250');
      expect(document.getElementById('distance-score')?.textContent).toBe('150');
      expect(document.getElementById('flip-score')?.textContent).toBe('3');
      expect(document.getElementById('coin-score')?.textContent).toBe('7');
      expect(document.getElementById('distance-points')?.textContent).toBe('150');
      expect(document.getElementById('flip-points')?.textContent).toBe('300');
      expect(document.getElementById('coin-points')?.textContent).toBe('70');
    });
  });

  describe('Button Interactions', () => {
    test('should handle start game button click', () => {
      // Add start button to DOM
      document.body.innerHTML = '<button id="start-game-btn">Start Game</button>';
      
      const startButton = document.getElementById('start-game-btn') as HTMLButtonElement;
      startButton.click();
      
      expect(onStartGameSpy).toHaveBeenCalledTimes(1);
      expect(gameStateManager.getCurrentState()).toBe(GameState.PLAYING);
    });

    test('should handle restart game button click', () => {
      // Add restart button to DOM
      document.body.innerHTML = '<button id="restart-game-btn">Restart</button>';
      
      const restartButton = document.getElementById('restart-game-btn') as HTMLButtonElement;
      restartButton.click();
      
      expect(onRestartGameSpy).toHaveBeenCalledTimes(1);
      expect(gameStateManager.getCurrentState()).toBe(GameState.PLAYING);
    });

    test('should handle return to menu button click', () => {
      // Add return button to DOM
      document.body.innerHTML = '<button id="return-menu-btn">Menu</button>';
      
      const returnButton = document.getElementById('return-menu-btn') as HTMLButtonElement;
      returnButton.click();
      
      expect(onReturnToMenuSpy).toHaveBeenCalledTimes(1);
      expect(gameStateManager.getCurrentState()).toBe(GameState.MENU);
    });
  });

  describe('Keyboard Shortcuts', () => {
    test('should start game with Space key in MENU state', () => {
      const spaceEvent = new KeyboardEvent('keydown', { code: 'Space' });
      document.dispatchEvent(spaceEvent);
      
      expect(onStartGameSpy).toHaveBeenCalledTimes(1);
      expect(gameStateManager.getCurrentState()).toBe(GameState.PLAYING);
    });

    test('should restart game with Space key in GAME_OVER state', () => {
      const mockScore: GameScore = {
        distance: 100,
        flips: 5,
        coins: 10,
        totalScore: 1500,
        multiplier: 2.0,
        breakdown: {
          distancePoints: 100,
          flipPoints: 500,
          coinPoints: 100,
          totalScore: 1500
        }
      };

      gameStateManager.startGame();
      gameStateManager.endGame(mockScore);
      
      const spaceEvent = new KeyboardEvent('keydown', { code: 'Space' });
      document.dispatchEvent(spaceEvent);
      
      expect(onRestartGameSpy).toHaveBeenCalledTimes(1);
      expect(gameStateManager.getCurrentState()).toBe(GameState.PLAYING);
    });

    test('should return to menu with Escape key in GAME_OVER state', () => {
      const mockScore: GameScore = {
        distance: 100,
        flips: 5,
        coins: 10,
        totalScore: 1500,
        multiplier: 2.0,
        breakdown: {
          distancePoints: 100,
          flipPoints: 500,
          coinPoints: 100,
          totalScore: 1500
        }
      };

      gameStateManager.startGame();
      gameStateManager.endGame(mockScore);
      
      const escapeEvent = new KeyboardEvent('keydown', { code: 'Escape' });
      document.dispatchEvent(escapeEvent);
      
      expect(onReturnToMenuSpy).toHaveBeenCalledTimes(1);
      expect(gameStateManager.getCurrentState()).toBe(GameState.MENU);
    });
  });
});
