import { Vector2 } from './Vector2';

/**
 * Rectangle utility class for collision detection and bounds checking
 */
export class Rectangle {
  public x: number;
  public y: number;
  public width: number;
  public height: number;

  constructor(x: number = 0, y: number = 0, width: number = 0, height: number = 0) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  /**
   * Get the left edge of the rectangle
   */
  public get left(): number {
    return this.x;
  }

  /**
   * Get the right edge of the rectangle
   */
  public get right(): number {
    return this.x + this.width;
  }

  /**
   * Get the top edge of the rectangle
   */
  public get top(): number {
    return this.y;
  }

  /**
   * Get the bottom edge of the rectangle
   */
  public get bottom(): number {
    return this.y + this.height;
  }

  /**
   * Get the center point of the rectangle
   */
  public get center(): Vector2 {
    return new Vector2(this.x + this.width / 2, this.y + this.height / 2);
  }

  /**
   * Check if this rectangle intersects with another rectangle
   */
  public intersects(other: Rectangle): boolean {
    return !(
      this.right <= other.left ||
      this.left >= other.right ||
      this.bottom <= other.top ||
      this.top >= other.bottom
    );
  }

  /**
   * Check if this rectangle contains a point
   */
  public contains(point: Vector2): boolean {
    return (
      point.x >= this.left &&
      point.x <= this.right &&
      point.y >= this.top &&
      point.y <= this.bottom
    );
  }

  /**
   * Check if this rectangle completely contains another rectangle
   */
  public containsRect(other: Rectangle): boolean {
    return (
      other.left >= this.left &&
      other.right <= this.right &&
      other.top >= this.top &&
      other.bottom <= this.bottom
    );
  }

  /**
   * Create a new rectangle from this one
   */
  public clone(): Rectangle {
    return new Rectangle(this.x, this.y, this.width, this.height);
  }

  /**
   * Set the position and size of this rectangle
   */
  public set(x: number, y: number, width: number, height: number): Rectangle {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    return this;
  }

  /**
   * Move the rectangle by the given offset
   */
  public translate(dx: number, dy: number): Rectangle {
    this.x += dx;
    this.y += dy;
    return this;
  }

  /**
   * Create a rectangle from center point and dimensions
   */
  public static fromCenter(center: Vector2, width: number, height: number): Rectangle {
    return new Rectangle(
      center.x - width / 2,
      center.y - height / 2,
      width,
      height
    );
  }

  /**
   * Create a rectangle from two corner points
   */
  public static fromPoints(p1: Vector2, p2: Vector2): Rectangle {
    const left = Math.min(p1.x, p2.x);
    const top = Math.min(p1.y, p2.y);
    const right = Math.max(p1.x, p2.x);
    const bottom = Math.max(p1.y, p2.y);
    
    return new Rectangle(left, top, right - left, bottom - top);
  }
}
