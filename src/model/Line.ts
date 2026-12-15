import { Shape } from './Shape';
import { fmt, toNum } from '../util/format';

export class Line extends Shape {
  constructor(
    id: string,
    public x1: number,
    public y1: number,
    public x2: number,
    public y2: number,
  ) {
    super(id);
  }

  get kind(): string {
    return 'line';
  }

  position(): [number, number] {
    return [this.x1, this.y1];
  }

  translate(dx: number, dy: number): void {
    this.x1 += dx;
    this.y1 += dy;
    this.x2 += dx;
    this.y2 += dy;
  }

  scaleBy(factor: number): void {
    this.x1 *= factor;
    this.y1 *= factor;
    this.x2 *= factor;
    this.y2 *= factor;
  }

  setAttr(name: string, value: string): string | null {
    const c = this.setCommon(name, value);
    if (c !== undefined) return c;
    switch (name) {
      case 'x1': {
        const o = this.x1;
        this.x1 = toNum(value);
        return fmt(o);
      }
      case 'y1': {
        const o = this.y1;
        this.y1 = toNum(value);
        return fmt(o);
      }
      case 'x2': {
        const o = this.x2;
        this.x2 = toNum(value);
        return fmt(o);
      }
      case 'y2': {
        const o = this.y2;
        this.y2 = toNum(value);
        return fmt(o);
      }
      default:
        return this.unknown(name);
    }
  }

  geometryAttrs(): Array<[string, string]> {
    return [
      ['x1', fmt(this.x1)],
      ['y1', fmt(this.y1)],
      ['x2', fmt(this.x2)],
      ['y2', fmt(this.y2)],
    ];
  }

  treeAttrs(): string {
    return `(${fmt(this.x1)},${fmt(this.y1)}) -> (${fmt(this.x2)},${fmt(this.y2)})`;
  }

  toSVG(indent: string): string {
    const parts = [
      `id="${this.id}"`,
      `x1="${fmt(this.x1)}"`,
      `y1="${fmt(this.y1)}"`,
      `x2="${fmt(this.x2)}"`,
      `y2="${fmt(this.y2)}"`,
      ...this.styleParts(),
    ];
    return `${indent}<line ${parts.join(' ')}/>`;
  }
}
