import { Shape } from './Shape';
import { fmt, toNum } from '../util/format';

export class Rect extends Shape {
  constructor(
    id: string,
    public x: number,
    public y: number,
    public width: number,
    public height: number,
  ) {
    super(id);
  }

  get kind(): string {
    return 'rect';
  }

  position(): [number, number] {
    return [this.x, this.y];
  }

  translate(dx: number, dy: number): void {
    this.x += dx;
    this.y += dy;
  }

  scaleBy(factor: number): void {
    this.x *= factor;
    this.y *= factor;
    this.width *= factor;
    this.height *= factor;
  }

  setAttr(name: string, value: string): string | null {
    const c = this.setCommon(name, value);
    if (c !== undefined) return c;
    switch (name) {
      case 'x': {
        const o = this.x;
        this.x = toNum(value);
        return fmt(o);
      }
      case 'y': {
        const o = this.y;
        this.y = toNum(value);
        return fmt(o);
      }
      case 'width': {
        const o = this.width;
        this.width = toNum(value);
        return fmt(o);
      }
      case 'height': {
        const o = this.height;
        this.height = toNum(value);
        return fmt(o);
      }
      default:
        return this.unknown(name);
    }
  }

  geometryAttrs(): Array<[string, string]> {
    return [
      ['x', fmt(this.x)],
      ['y', fmt(this.y)],
      ['width', fmt(this.width)],
      ['height', fmt(this.height)],
    ];
  }

  treeAttrs(): string {
    let s = `x=${fmt(this.x)} y=${fmt(this.y)} w=${fmt(this.width)} h=${fmt(this.height)}`;
    if (this.fill !== null) s += ` fill=${this.fill}`;
    return s;
  }

  toSVG(indent: string): string {
    const parts = [
      `id="${this.id}"`,
      `x="${fmt(this.x)}"`,
      `y="${fmt(this.y)}"`,
      `width="${fmt(this.width)}"`,
      `height="${fmt(this.height)}"`,
      ...this.styleParts(),
    ];
    return `${indent}<rect ${parts.join(' ')}/>`;
  }
}
