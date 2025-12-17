/**
 * Input management system for unified touch/keyboard/mouse handling
 * Provides gesture recognition and event callbacks for game actions
 */

export interface InputCallbacks {
  onJump?: () => void;
  onFlipStart?: () => void;
  onFlipEnd?: () => void;
}

export interface InputState {
  isPressed: boolean;
  pressStartTime: number;
  pressPosition: { x: number; y: number } | null;
  isLongPress: boolean;
}

export class InputManager {
  private canvas: HTMLCanvasElement;
  private callbacks: InputCallbacks = {};
  private inputState: InputState = {
    isPressed: false,
    pressStartTime: 0,
    pressPosition: null,
    isLongPress: false
  };

  // Configuration constants
  private readonly LONG_PRESS_THRESHOLD = 300; // milliseconds
  private readonly TOUCH_MOVE_THRESHOLD = 10; // pixels

  // Event listeners for cleanup
  private boundEventListeners: Map<string, (event: Event) => void> = new Map();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.setupEventListeners();
  }

  /**
   * Set up all input event listeners for touch, mouse, and keyboard
   */
  private setupEventListeners(): void {
    // Touch events for mobile
    this.addEventListenerWithCleanup('touchstart', this.handleTouchStart.bind(this));
    this.addEventListenerWithCleanup('touchend', this.handleTouchEnd.bind(this));
    this.addEventListenerWithCleanup('touchmove', this.handleTouchMove.bind(this));
    this.addEventListenerWithCleanup('touchcancel', this.handleTouchCancel.bind(this));

    // Mouse events for desktop
    this.addEventListenerWithCleanup('mousedown', this.handleMouseDown.bind(this));
    this.addEventListenerWithCleanup('mouseup', this.handleMouseUp.bind(this));
    this.addEventListenerWithCleanup('mouseleave', this.handleMouseLeave.bind(this));

    // Keyboard events
    this.addEventListenerWithCleanup('keydown', this.handleKeyDown.bind(this), document);
    this.addEventListenerWithCleanup('keyup', this.handleKeyUp.bind(this), document);

    // Prevent context menu on long press
    this.addEventListenerWithCleanup('contextmenu', this.handleContextMenu.bind(this));
  }

  /**
   * Helper method to add event listeners and track them for cleanup
   */
  private addEventListenerWithCleanup(
    event: string, 
    handler: (event: Event) => void, 
    target: EventTarget = this.canvas
  ): void {
    target.addEventListener(event, handler, { passive: false });
    this.boundEventListeners.set(`${event}_${target === document ? 'document' : 'canvas'}`, handler);
  }

  /**
   * Register callbacks for input events
   */
  public setCallbacks(callbacks: InputCallbacks): void {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  /**
   * Handle touch start events
   */
  private handleTouchStart(event: Event): void {
    const touchEvent = event as TouchEvent;
    touchEvent.preventDefault();
    
    if (touchEvent.touches.length === 1) {
      const touch = touchEvent.touches[0];
      const rect = this.canvas.getBoundingClientRect();
      
      this.startPress({
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top
      });
    }
  }

  /**
   * Handle touch end events
   */
  private handleTouchEnd(event: Event): void {
    const touchEvent = event as TouchEvent;
    touchEvent.preventDefault();
    this.endPress();
  }

  /**
   * Handle touch move events (to detect if user is dragging)
   */
  private handleTouchMove(event: Event): void {
    const touchEvent = event as TouchEvent;
    touchEvent.preventDefault();
    
    if (this.inputState.isPressed && touchEvent.touches.length === 1) {
      const touch = touchEvent.touches[0];
      const rect = this.canvas.getBoundingClientRect();
      const currentPos = {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top
      };

      // Check if touch has moved significantly
      if (this.inputState.pressPosition) {
        const distance = Math.sqrt(
          Math.pow(currentPos.x - this.inputState.pressPosition.x, 2) +
          Math.pow(currentPos.y - this.inputState.pressPosition.y, 2)
        );

        // If moved too much, cancel the press
        if (distance > this.TOUCH_MOVE_THRESHOLD) {
          this.cancelPress();
        }
      }
    }
  }

  /**
   * Handle touch cancel events
   */
  private handleTouchCancel(event: Event): void {
    const touchEvent = event as TouchEvent;
    touchEvent.preventDefault();
    this.cancelPress();
  }

  /**
   * Handle mouse down events
   */
  private handleMouseDown(event: Event): void {
    const mouseEvent = event as MouseEvent;
    mouseEvent.preventDefault();
    
    if (mouseEvent.button === 0) { // Left mouse button
      const rect = this.canvas.getBoundingClientRect();
      this.startPress({
        x: mouseEvent.clientX - rect.left,
        y: mouseEvent.clientY - rect.top
      });
    }
  }

  /**
   * Handle mouse up events
   */
  private handleMouseUp(event: Event): void {
    const mouseEvent = event as MouseEvent;
    mouseEvent.preventDefault();
    
    if (mouseEvent.button === 0) { // Left mouse button
      this.endPress();
    }
  }

  /**
   * Handle mouse leave events (cancel press if mouse leaves canvas)
   */
  private handleMouseLeave(_event: Event): void {
    this.cancelPress();
  }

  /**
   * Handle keyboard down events
   */
  private handleKeyDown(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;
    // Only handle if not already pressed (prevent key repeat)
    if (!this.inputState.isPressed) {
      switch (keyboardEvent.code) {
        case 'Space':
        case 'ArrowUp':
        case 'KeyW':
          keyboardEvent.preventDefault();
          this.startPress(null); // No position for keyboard input
          break;
      }
    }
  }

  /**
   * Handle keyboard up events
   */
  private handleKeyUp(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;
    switch (keyboardEvent.code) {
      case 'Space':
      case 'ArrowUp':
      case 'KeyW':
        keyboardEvent.preventDefault();
        this.endPress();
        break;
    }
  }

  /**
   * Prevent context menu on long press
   */
  private handleContextMenu(event: Event): void {
    event.preventDefault();
  }

  /**
   * Start a press action (common logic for touch/mouse/keyboard)
   */
  private startPress(position: { x: number; y: number } | null): void {
    if (this.inputState.isPressed) {
      return; // Already pressing
    }

    this.inputState.isPressed = true;
    this.inputState.pressStartTime = performance.now();
    this.inputState.pressPosition = position;
    this.inputState.isLongPress = false;

    // Set up long press detection
    setTimeout(() => {
      if (this.inputState.isPressed && 
          performance.now() - this.inputState.pressStartTime >= this.LONG_PRESS_THRESHOLD) {
        this.handleLongPress();
      }
    }, this.LONG_PRESS_THRESHOLD);
  }

  /**
   * End a press action (common logic for touch/mouse/keyboard)
   */
  private endPress(): void {
    if (!this.inputState.isPressed) {
      return;
    }

    const pressDuration = performance.now() - this.inputState.pressStartTime;
    const wasLongPress = this.inputState.isLongPress;

    // Reset state first
    this.inputState.isPressed = false;
    this.inputState.pressPosition = null;

    // Handle the appropriate action based on press duration
    if (wasLongPress) {
      // End flip action
      if (this.callbacks.onFlipEnd) {
        this.callbacks.onFlipEnd();
      }
    } else if (pressDuration < this.LONG_PRESS_THRESHOLD) {
      // Short press - jump action
      if (this.callbacks.onJump) {
        this.callbacks.onJump();
      }
    }

    this.inputState.isLongPress = false;
  }

  /**
   * Cancel a press action (e.g., when touch moves too much or mouse leaves)
   */
  private cancelPress(): void {
    const wasLongPress = this.inputState.isLongPress;

    this.inputState.isPressed = false;
    this.inputState.pressPosition = null;
    this.inputState.isLongPress = false;

    // If we were in a long press (flip), end it
    if (wasLongPress && this.callbacks.onFlipEnd) {
      this.callbacks.onFlipEnd();
    }
  }

  /**
   * Handle long press detection
   */
  private handleLongPress(): void {
    if (this.inputState.isPressed && !this.inputState.isLongPress) {
      this.inputState.isLongPress = true;
      
      // Start flip action
      if (this.callbacks.onFlipStart) {
        this.callbacks.onFlipStart();
      }
    }
  }

  /**
   * Get current input state (for debugging or game logic)
   */
  public getInputState(): Readonly<InputState> {
    return { ...this.inputState };
  }

  /**
   * Check if currently pressing
   */
  public isPressed(): boolean {
    return this.inputState.isPressed;
  }

  /**
   * Check if currently in long press mode
   */
  public isLongPress(): boolean {
    return this.inputState.isLongPress;
  }

  /**
   * Clean up event listeners
   */
  public destroy(): void {
    // Remove canvas event listeners
    const canvasEvents = ['touchstart', 'touchend', 'touchmove', 'touchcancel', 
                         'mousedown', 'mouseup', 'mouseleave', 'contextmenu'];
    
    canvasEvents.forEach(eventType => {
      const handler = this.boundEventListeners.get(`${eventType}_canvas`);
      if (handler) {
        this.canvas.removeEventListener(eventType, handler);
      }
    });

    // Remove document event listeners
    const documentEvents = ['keydown', 'keyup'];
    documentEvents.forEach(eventType => {
      const handler = this.boundEventListeners.get(`${eventType}_document`);
      if (handler) {
        document.removeEventListener(eventType, handler);
      }
    });

    this.boundEventListeners.clear();
  }
}
