import { Vector2 } from '../utils/Vector2';
//import { TerrainSegment, TerrainPoint } from './TerrainGenerator';
import { TerrainSegment } from './TerrainGenerator';

/**
 * A triangle in the terrain mesh for collision detection
 */
export interface TerrainTriangle {
  p1: Vector2;
  p2: Vector2;
  p3: Vector2;
  normal: Vector2;
}

/**
 * Terrain mesh for physics collision detection
 */
export class TerrainMesh {
  private triangles: TerrainTriangle[] = [];
  private boundingBox: { minX: number; maxX: number; minY: number; maxY: number } | null = null;

  /**
   * Generate mesh triangles from terrain segments
   */
  public generateFromSegments(segments: TerrainSegment[]): void {
    this.triangles = [];
    this.boundingBox = null;

    if (segments.length === 0) {
      return;
    }

    // Sort segments by start X position
    const sortedSegments = segments.sort((a, b) => a.startX - b.startX);

    for (const segment of sortedSegments) {
      this.generateSegmentMesh(segment);
    }

    this.calculateBoundingBox();
  }

  /**
   * Generate mesh triangles for a single terrain segment
   */
  private generateSegmentMesh(segment: TerrainSegment): void {
    const pointSpacing = (segment.endX - segment.startX) / (segment.heightPoints.length - 1);
    const groundLevel = Math.max(...segment.heightPoints) + 200; // Well below the terrain

    // Create triangles for the terrain surface
    for (let i = 0; i < segment.heightPoints.length - 1; i++) {
      const x1 = segment.startX + i * pointSpacing;
      const x2 = segment.startX + (i + 1) * pointSpacing;
      const y1 = segment.heightPoints[i];
      const y2 = segment.heightPoints[i + 1];

      // Create two triangles for each terrain quad to form solid terrain
      // Upper triangle (terrain surface to ground)
      const upperTriangle: TerrainTriangle = {
        p1: new Vector2(x1, y1),
        p2: new Vector2(x2, y2),
        p3: new Vector2(x2, groundLevel),
        normal: this.calculateTriangleNormal(
          new Vector2(x1, y1),
          new Vector2(x2, y2),
          new Vector2(x2, groundLevel)
        )
      };

      // Lower triangle (complete the quad)
      const lowerTriangle: TerrainTriangle = {
        p1: new Vector2(x1, y1),
        p2: new Vector2(x2, groundLevel),
        p3: new Vector2(x1, groundLevel),
        normal: this.calculateTriangleNormal(
          new Vector2(x1, y1),
          new Vector2(x2, groundLevel),
          new Vector2(x1, groundLevel)
        )
      };

      this.triangles.push(upperTriangle, lowerTriangle);
    }
  }

  /**
   * Calculate the normal vector for a triangle
   */
  private calculateTriangleNormal(p1: Vector2, p2: Vector2, p3: Vector2): Vector2 {
    const edge1 = new Vector2(p2.x - p1.x, p2.y - p1.y);
    const edge2 = new Vector2(p3.x - p1.x, p3.y - p1.y);
    
    // Cross product for 2D (z-component only)
    const cross = edge1.x * edge2.y - edge1.y * edge2.x;
    
    // Return normalized normal vector
    return new Vector2(0, cross > 0 ? -1 : 1);
  }

  /**
   * Calculate bounding box for the entire mesh
   */
  private calculateBoundingBox(): void {
    if (this.triangles.length === 0) {
      this.boundingBox = null;
      return;
    }

    let minX = Number.MAX_VALUE;
    let maxX = Number.MIN_VALUE;
    let minY = Number.MAX_VALUE;
    let maxY = Number.MIN_VALUE;

    for (const triangle of this.triangles) {
      const points = [triangle.p1, triangle.p2, triangle.p3];
      
      for (const point of points) {
        minX = Math.min(minX, point.x);
        maxX = Math.max(maxX, point.x);
        minY = Math.min(minY, point.y);
        maxY = Math.max(maxY, point.y);
      }
    }

    this.boundingBox = { minX, maxX, minY, maxY };
  }

  /**
   * Check if a point is inside the terrain (below surface)
   */
  public isPointInsideTerrain(point: Vector2): boolean {
    // Quick bounding box check
    if (this.boundingBox && (
      point.x < this.boundingBox.minX || point.x > this.boundingBox.maxX ||
      point.y < this.boundingBox.minY || point.y > this.boundingBox.maxY
    )) {
      return false;
    }

    // Ray casting algorithm - cast ray from point to the right
    let intersections = 0;
    
    for (const triangle of this.triangles) {
      if (this.rayIntersectsTriangle(point, triangle)) {
        intersections++;
      }
    }

    // Point is inside if odd number of intersections
    return intersections % 2 === 1;
  }

  /**
   * Check if a horizontal ray from point intersects with triangle
   */
  private rayIntersectsTriangle(point: Vector2, triangle: TerrainTriangle): boolean {
    const { p1, p2, p3 } = triangle;
    
    // Check each edge of the triangle
    const edges = [
      { start: p1, end: p2 },
      { start: p2, end: p3 },
      { start: p3, end: p1 }
    ];

    for (const edge of edges) {
      if (this.rayIntersectsEdge(point, edge.start, edge.end)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Check if horizontal ray from point intersects with line segment
   */
  private rayIntersectsEdge(point: Vector2, edgeStart: Vector2, edgeEnd: Vector2): boolean {
    // Ray goes horizontally to the right from point
    const rayY = point.y;
    const rayStartX = point.x;

    // Check if edge crosses the ray's Y level
    const minY = Math.min(edgeStart.y, edgeEnd.y);
    const maxY = Math.max(edgeStart.y, edgeEnd.y);
    
    if (rayY < minY || rayY > maxY) {
      return false;
    }

    // Calculate intersection X coordinate
    const deltaY = edgeEnd.y - edgeStart.y;
    if (Math.abs(deltaY) < 0.001) {
      // Horizontal edge - no intersection with horizontal ray
      return false;
    }

    const t = (rayY - edgeStart.y) / deltaY;
    const intersectionX = edgeStart.x + t * (edgeEnd.x - edgeStart.x);

    // Check if intersection is to the right of the point
    return intersectionX > rayStartX;
  }

  /**
   * Get the terrain height at a specific X coordinate using mesh interpolation
   */
  public getHeightAtX(x: number): number | null {
    // Find triangles that span this X coordinate
    const candidateTriangles = this.triangles.filter(triangle => {
      const minX = Math.min(triangle.p1.x, triangle.p2.x, triangle.p3.x);
      const maxX = Math.max(triangle.p1.x, triangle.p2.x, triangle.p3.x);
      return x >= minX && x <= maxX;
    });

    if (candidateTriangles.length === 0) {
      return null;
    }

    // Find the highest surface point at this X coordinate
    let maxHeight = Number.MIN_VALUE;
    
    for (const triangle of candidateTriangles) {
      const height = this.getTriangleHeightAtX(triangle, x);
      if (height !== null && height > maxHeight) {
        maxHeight = height;
      }
    }

    return maxHeight === Number.MIN_VALUE ? null : maxHeight;
  }

  /**
   * Get height at X coordinate for a specific triangle
   */
  private getTriangleHeightAtX(triangle: TerrainTriangle, x: number): number | null {
    const { p1, p2, p3 } = triangle;
    
    // Find edges that intersect the vertical line at x
    const edges = [
      { start: p1, end: p2 },
      { start: p2, end: p3 },
      { start: p3, end: p1 }
    ];

    const intersections: number[] = [];

    for (const edge of edges) {
      const minX = Math.min(edge.start.x, edge.end.x);
      const maxX = Math.max(edge.start.x, edge.end.x);
      
      if (x >= minX && x <= maxX) {
        const deltaX = edge.end.x - edge.start.x;
        if (Math.abs(deltaX) > 0.001) {
          const t = (x - edge.start.x) / deltaX;
          const y = edge.start.y + t * (edge.end.y - edge.start.y);
          intersections.push(y);
        }
      }
    }

    // Return the highest intersection (surface)
    return intersections.length > 0 ? Math.min(...intersections) : null;
  }

  /**
   * Get all triangles in the mesh
   */
  public getTriangles(): TerrainTriangle[] {
    return [...this.triangles];
  }

  /**
   * Get the bounding box of the mesh
   */
  public getBoundingBox() {
    return this.boundingBox ? { ...this.boundingBox } : null;
  }

  /**
   * Clear the mesh
   */
  public clear(): void {
    this.triangles = [];
    this.boundingBox = null;
  }

  /**
   * Get the number of triangles in the mesh
   */
  public getTriangleCount(): number {
    return this.triangles.length;
  }
}
