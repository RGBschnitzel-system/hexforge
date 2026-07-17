/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Seeded random number generator
export class SeededRandom {
  private a: number;
  private b: number;
  private c: number;
  private d: number;

  constructor(seed: string) {
    // Generate a 128-bit seed hash
    let h = 1779033703 ^ seed.length;
    for (let i = 0; i < seed.length; i++) {
      h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    
    this.a = (h ^ (h >>> 16)) >>> 0;
    this.b = (h ^ (h << 15)) >>> 0;
    this.c = (h ^ (h >>> 13)) >>> 0;
    this.d = (h ^ (h << 3)) >>> 0;
  }

  // Returns 0.0 to 1.0
  next(): number {
    this.a >>>= 0; this.b >>>= 0; this.c >>>= 0; this.d >>>= 0;
    let t = (this.a + this.b) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = (this.c << 21) | (this.c >>> 11);
    this.d = (this.d + 1) | 0;
    t = (t + this.d) | 0;
    this.c = (this.c + t) | 0;
    return ((t >>> 0) / 4294967296);
  }

  // Helper to get random item from array
  pick<T>(arr: T[]): T {
    const idx = Math.floor(this.next() * arr.length);
    return arr[idx];
  }

  // Float within range
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  // Integer within range [min, max]
  intRange(min: number, max: number): number {
    return Math.floor(this.range(min, max + 1));
  }
}

// 2D Seeded Value Noise with cubic interpolation
export class Noise2D {
  private prng: SeededRandom;
  private grid: { [key: string]: number } = {};

  constructor(seed: string) {
    this.prng = new SeededRandom(seed);
    // Pre-populate grid offset points
    for (let i = -10; i < 110; i++) {
      for (let j = -10; j < 110; j++) {
        this.grid[`${i},${j}`] = this.prng.next();
      }
    }
  }

  private getVal(x: number, y: number): number {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const key = `${ix},${iy}`;
    if (this.grid[key] !== undefined) {
      return this.grid[key];
    }
    // Lazy generate for outlying coordinates using a hash
    const h = Math.abs(Math.sin(ix * 12.9898 + iy * 78.233) * 43758.5453) % 1;
    this.grid[key] = h;
    return h;
  }

  private lerp(a: number, b: number, t: number): number {
    return a + t * (b - a);
  }

  // Cubic fade curve for smooth interpolation
  private fade(t: number): number {
    return t * t * (3 - 2 * t);
  }

  // Base noise function
  noise(x: number, y: number): number {
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);

    const u = this.fade(xf);
    const v = this.fade(yf);

    const x0 = Math.floor(x);
    const y0 = Math.floor(y);

    const n00 = this.getVal(x0, y0);
    const n10 = this.getVal(x0 + 1, y0);
    const n01 = this.getVal(x0, y0 + 1);
    const n11 = this.getVal(x0 + 1, y0 + 1);

    const x1 = this.lerp(n00, n10, u);
    const x2 = this.lerp(n01, n11, u);

    return this.lerp(x1, x2, v);
  }

  // Fractal Brownian Motion (octaves)
  fbm(x: number, y: number, octaves = 4, persistence = 0.5): number {
    let total = 0;
    let frequency = 1;
    let amplitude = 1;
    let maxValue = 0; // Used for normalizing result

    for (let i = 0; i < octaves; i++) {
      total += this.noise(x * frequency, y * frequency) * amplitude;
      maxValue += amplitude;
      amplitude *= persistence;
      frequency *= 2;
    }

    return total / maxValue;
  }
}
