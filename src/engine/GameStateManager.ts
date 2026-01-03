import { GameScore } from '../game/ScoringSystem';

/**
 * Enumeration of possible game states
 */
export enum GameState {
  MENU = 'menu',
  PLAYING = 'playing',
  GAME_OVER = 'game_over'
}

/**
 * Interface for game state transition callbacks
 */
export interface GameStateCallbacks {
  onStartGame: () => void;
  onRestartGame: () => void;
  onReturnToMenu: () => void;
  onGameOver: (score: GameScore) => void;
}

/**
 * Interface for UI element references
 */
export interface GameUIElements {
  canvas: HTMLCanvasElement;
  menuContainer: HTMLElement;
  gameOverContainer: HTMLElement;
  controlsContainer: HTMLElement;
}

/**
 * Game state manager that handles transitions between menu, playing, and game over states
 */
export class GameStateManager {
  private currentState: GameState = GameState.MENU;
  private callbacks: GameStateCallbacks;
  private uiElements: GameUIElements;
  private lastScore: GameScore | null = null;

  constructor(callbacks: GameStateCallbacks, uiElements: GameUIElements) {
    this.callbacks = callbacks;
    this.uiElements = uiElements;
    this.initializeUI();
    this.transitionToState(GameState.MENU);
  }

  /**
   * Get the current game state
   */
  public getCurrentState(): GameState {
    return this.currentState;
  }

  /**
   * Check if the game is currently in playing state
   */
  public isPlaying(): boolean {
    return this.currentState === GameState.PLAYING;
  }

  /**
   * Check if the game is currently in menu state
   */
  public isInMenu(): boolean {
    return this.currentState === GameState.MENU;
  }

  /**
   * Check if the game is currently in game over state
   */
  public isGameOver(): boolean {
    return this.currentState === GameState.GAME_OVER;
  }

  /**
   * Start a new game
   */
  public startGame(): void {
    this.transitionToState(GameState.PLAYING);
    this.callbacks.onStartGame();
  }

  /**
   * End the current game and show game over screen
   */
  public endGame(score: GameScore): void {
    this.lastScore = score;
    this.transitionToState(GameState.GAME_OVER);
    this.callbacks.onGameOver(score);
  }

  /**
   * Restart the current game
   */
  public restartGame(): void {
    this.transitionToState(GameState.PLAYING);
    this.callbacks.onRestartGame();
  }

  /**
   * Return to the main menu
   */
  public returnToMenu(): void {
    this.transitionToState(GameState.MENU);
    this.callbacks.onReturnToMenu();
  }

  /**
   * Get the last game score
   */
  public getLastScore(): GameScore | null {
    return this.lastScore;
  }

  /**
   * Initialize the UI elements and event listeners
   */
  private initializeUI(): void {
    this.createMenuUI();
    this.createGameOverUI();
    this.setupEventListeners();
  }

  /**
   * Create the main menu UI
   */
  private createMenuUI(): void {
    // Create menu container if it doesn't exist
    if (!this.uiElements.menuContainer) {
      const menuContainer = document.createElement('div');
      menuContainer.id = 'menu-container';
      menuContainer.className = 'game-menu';
      document.body.appendChild(menuContainer);
      this.uiElements.menuContainer = menuContainer;
    }

    this.uiElements.menuContainer.innerHTML = `
      <div class="menu-content">
        <h1 class="game-title">Downhill Ski</h1>
        <p class="game-subtitle">A relaxing endless skiing adventure</p>
        <div class="menu-buttons">
          <button id="start-game-btn" class="menu-button primary">Start Game</button>
          <button id="high-scores-btn" class="menu-button secondary">High Scores</button>
        </div>
        <div class="controls-info">
          <h3>How to Play</h3>
          <p><strong>Space/Tap:</strong> Jump</p>
          <p><strong>Hold Space/Long Press:</strong> Flip</p>
          <p>Collect coins and avoid obstacles!</p>
        </div>
      </div>
    `;
  }

  /**
   * Create the game over UI
   */
  private createGameOverUI(): void {
    // Create game over container if it doesn't exist
    if (!this.uiElements.gameOverContainer) {
      const gameOverContainer = document.createElement('div');
      gameOverContainer.id = 'game-over-container';
      gameOverContainer.className = 'game-over';
      document.body.appendChild(gameOverContainer);
      this.uiElements.gameOverContainer = gameOverContainer;
    }

    this.uiElements.gameOverContainer.innerHTML = `
      <div class="game-over-content">
        <h2 class="game-over-title">Game Over</h2>
        <div class="score-display">
          <div class="final-score">
            <span class="score-label">Final Score</span>
            <span id="final-score-value" class="score-value">0</span>
          </div>
          <div class="score-breakdown">
            <div class="score-item">
              <span class="score-item-label">Distance:</span>
              <span id="distance-score" class="score-item-value">0</span>
            </div>
            <div class="score-item">
              <span class="score-item-label">Flips:</span>
              <span id="flip-score" class="score-item-value">0</span>
            </div>
            <div class="score-item">
              <span class="score-item-label">Coins:</span>
              <span id="coin-score" class="score-item-value">0</span>
            </div>
          </div>
          <div class="score-details">
            <div class="score-detail">
              <span class="detail-label">Distance Points:</span>
              <span id="distance-points" class="detail-value">0</span>
            </div>
            <div class="score-detail">
              <span class="detail-label">Flip Points:</span>
              <span id="flip-points" class="detail-value">0</span>
            </div>
            <div class="score-detail">
              <span class="detail-label">Coin Points:</span>
              <span id="coin-points" class="detail-value">0</span>
            </div>
          </div>
        </div>
        <div class="game-over-buttons">
          <button id="restart-game-btn" class="menu-button primary">Play Again</button>
          <button id="return-menu-btn" class="menu-button secondary">Main Menu</button>
        </div>
      </div>
    `;
  }

  /**
   * Set up event listeners for UI interactions
   */
  private setupEventListeners(): void {
    // Menu button listeners
    document.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      
      if (target.id === 'start-game-btn') {
        this.startGame();
      } else if (target.id === 'restart-game-btn') {
        this.restartGame();
      } else if (target.id === 'return-menu-btn') {
        this.returnToMenu();
      } else if (target.id === 'high-scores-btn') {
        this.showHighScores();
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (event) => {
      if (this.currentState === GameState.MENU && event.code === 'Space') {
        event.preventDefault();
        this.startGame();
      } else if (this.currentState === GameState.GAME_OVER) {
        if (event.code === 'Space') {
          event.preventDefault();
          this.restartGame();
        } else if (event.code === 'Escape') {
          event.preventDefault();
          this.returnToMenu();
        }
      }
    });
  }

  /**
   * Transition to a new game state
   */
  private transitionToState(newState: GameState): void {
    this.currentState = newState;
    this.updateUIVisibility();
  }

  /**
   * Update UI element visibility based on current state
   */
  private updateUIVisibility(): void {
    // Hide all UI containers first (only if they exist)
    if (this.uiElements.menuContainer) {
      this.uiElements.menuContainer.style.display = 'none';
    }
    if (this.uiElements.gameOverContainer) {
      this.uiElements.gameOverContainer.style.display = 'none';
    }
    if (this.uiElements.canvas) {
      this.uiElements.canvas.style.display = 'none';
    }
    
    // Show controls container only during gameplay
    if (this.uiElements.controlsContainer) {
      this.uiElements.controlsContainer.style.display = 
        this.currentState === GameState.PLAYING ? 'block' : 'none';
    }

    // Show appropriate UI based on state
    switch (this.currentState) {
      case GameState.MENU:
        if (this.uiElements.menuContainer) {
          this.uiElements.menuContainer.style.display = 'flex';
        }
        break;
      case GameState.PLAYING:
        if (this.uiElements.canvas) {
          this.uiElements.canvas.style.display = 'block';
        }
        break;
      case GameState.GAME_OVER:
        if (this.uiElements.canvas) {
          this.uiElements.canvas.style.display = 'block';
        }
        if (this.uiElements.gameOverContainer) {
          this.uiElements.gameOverContainer.style.display = 'flex';
          this.updateGameOverDisplay();
        }
        break;
    }
  }

  /**
   * Update the game over screen with the latest score
   */
  private updateGameOverDisplay(): void {
    if (!this.lastScore) {
      return;
    }

    const score = this.lastScore;
    
    // Update score values
    this.updateElementText('final-score-value', score.totalScore.toString());
    this.updateElementText('distance-score', Math.floor(score.distance).toString());
    this.updateElementText('flip-score', score.flips.toString());
    this.updateElementText('coin-score', score.coins.toString());
    
    // Update score breakdown
    this.updateElementText('distance-points', score.breakdown.distancePoints.toString());
    this.updateElementText('flip-points', score.breakdown.flipPoints.toString());
    this.updateElementText('coin-points', score.breakdown.coinPoints.toString());
  }

  /**
   * Update text content of an element by ID
   */
  private updateElementText(elementId: string, text: string): void {
    const element = document.getElementById(elementId);
    if (element) {
      element.textContent = text;
    }
  }

  /**
   * Show high scores (placeholder for future implementation)
   */
  private showHighScores(): void {
    // TODO: Implement high scores display
    alert('High scores feature coming soon!');
  }

  /**
   * Add CSS styles for the game state UI
   */
  public addStyles(): void {
    const style = document.createElement('style');
    style.textContent = `
      .game-menu, .game-over {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: linear-gradient(135deg, #87CEEB 0%, #98FB98 100%);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 1000;
        font-family: Arial, sans-serif;
      }

      .menu-content, .game-over-content {
        background: rgba(255, 255, 255, 0.95);
        padding: 40px;
        border-radius: 20px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
        text-align: center;
        max-width: 500px;
        width: 90%;
      }

      .game-title {
        font-size: 3em;
        margin: 0 0 10px 0;
        color: #2c3e50;
        text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.1);
      }

      .game-subtitle {
        font-size: 1.2em;
        color: #7f8c8d;
        margin: 0 0 30px 0;
      }

      .game-over-title {
        font-size: 2.5em;
        margin: 0 0 20px 0;
        color: #e74c3c;
        text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.1);
      }

      .menu-buttons, .game-over-buttons {
        display: flex;
        flex-direction: column;
        gap: 15px;
        margin: 30px 0;
      }

      .menu-button {
        padding: 15px 30px;
        font-size: 1.2em;
        border: none;
        border-radius: 10px;
        cursor: pointer;
        transition: all 0.3s ease;
        font-weight: bold;
        text-transform: uppercase;
        letter-spacing: 1px;
      }

      .menu-button.primary {
        background: linear-gradient(135deg, #3498db, #2980b9);
        color: white;
        box-shadow: 0 4px 15px rgba(52, 152, 219, 0.4);
      }

      .menu-button.primary:hover {
        background: linear-gradient(135deg, #2980b9, #1f5f8b);
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(52, 152, 219, 0.6);
      }

      .menu-button.secondary {
        background: linear-gradient(135deg, #95a5a6, #7f8c8d);
        color: white;
        box-shadow: 0 4px 15px rgba(149, 165, 166, 0.4);
      }

      .menu-button.secondary:hover {
        background: linear-gradient(135deg, #7f8c8d, #6c7b7d);
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(149, 165, 166, 0.6);
      }

      .controls-info {
        background: rgba(52, 152, 219, 0.1);
        padding: 20px;
        border-radius: 10px;
        margin-top: 20px;
      }

      .controls-info h3 {
        margin: 0 0 15px 0;
        color: #2c3e50;
      }

      .controls-info p {
        margin: 8px 0;
        color: #34495e;
      }

      .score-display {
        margin: 20px 0;
      }

      .final-score {
        background: linear-gradient(135deg, #f39c12, #e67e22);
        color: white;
        padding: 20px;
        border-radius: 15px;
        margin-bottom: 20px;
        box-shadow: 0 4px 15px rgba(243, 156, 18, 0.4);
      }

      .score-label {
        display: block;
        font-size: 1.2em;
        margin-bottom: 5px;
        opacity: 0.9;
      }

      .score-value {
        display: block;
        font-size: 3em;
        font-weight: bold;
        text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);
      }

      .score-breakdown {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 15px;
        margin-bottom: 20px;
      }

      .score-item {
        background: rgba(52, 152, 219, 0.1);
        padding: 15px;
        border-radius: 10px;
        border: 2px solid rgba(52, 152, 219, 0.2);
      }

      .score-item-label {
        display: block;
        font-size: 0.9em;
        color: #7f8c8d;
        margin-bottom: 5px;
      }

      .score-item-value {
        display: block;
        font-size: 1.8em;
        font-weight: bold;
        color: #2c3e50;
      }

      .score-details {
        background: rgba(149, 165, 166, 0.1);
        padding: 15px;
        border-radius: 10px;
        border: 1px solid rgba(149, 165, 166, 0.2);
      }

      .score-detail {
        display: flex;
        justify-content: space-between;
        margin: 8px 0;
        padding: 5px 0;
        border-bottom: 1px solid rgba(149, 165, 166, 0.1);
      }

      .score-detail:last-child {
        border-bottom: none;
      }

      .detail-label {
        color: #7f8c8d;
        font-weight: normal;
      }

      .detail-value {
        color: #2c3e50;
        font-weight: bold;
      }

      @media (max-width: 600px) {
        .menu-content, .game-over-content {
          padding: 20px;
          margin: 20px;
        }

        .game-title {
          font-size: 2.5em;
        }

        .game-over-title {
          font-size: 2em;
        }

        .score-breakdown {
          grid-template-columns: 1fr;
        }

        .menu-button {
          padding: 12px 24px;
          font-size: 1.1em;
        }
      }
    `;
    document.head.appendChild(style);
  }
}
