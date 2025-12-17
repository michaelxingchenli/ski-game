/**
 * 2D Vector utility class for position and velocity calculations
 */
export class Vector2 {
  public x: number;
  public y: number;

  constructor(x: number = 0, y: number = 0) {
    this.x = x;
    this.y = y;
  }

  /**
   * Create a new Vector2 from this vector
   */
  public clone(): Vector2 {
    return new Vector2(this.x, this.y);
  }

  /**
   * Set the components of this vector
   */
  public set(x: number, y: number): Vector2 {
    this.x = x;
    this.y = y;
    return this;
  }

  /**
   * Add another vector to this vector
   */
  public add(other: Vector2): Vector2 {
    this.x += other.x;
    this.y += other.y;
    return this;
  }

  /**
   * Subtract another vector from this vector
   */
  public subtract(other: Vector2): Vector2 {
    this.x -= other.x;
    this.y -= other.y;
    return this;
  }

  /**
   * Multiply this vector by a scalar
   */
  public multiply(scalar: number): Vector2 {
    this.x *= scalar;
    this.y *= scalar;
    return this;
  }

  /**
   * Get the magnitude (length) of this vector
   */
  public magnitude(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }

  /**
   * Normalize this vector (make it unit length)
   */
  public normalize(): Vector2 {
    const mag = this.magnitude();
    if (mag > 0) {
      this.x /= mag;
      this.y /= mag;
    }
    return this;
  }

  /**
   * Get the distance to another vector
   */
  public distanceTo(other: Vector2): number {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Create a static vector with given components
   */
  public static create(x: number, y: number): Vector2 {
    return new Vector2(x, y);
  }

  /**
   * Create a zero vector
   */
  public static zero(): Vector2 {
    return new Vector2(0, 0);
  }
}
