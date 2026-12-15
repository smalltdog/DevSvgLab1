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

  setAttr(name: string, value: string): void {
    if (this.setCommon(name, value)) return;
    const n = toNum(value);
    switch (name) {
      case 'x':
        this.x = n;
        return;
      case 'y':
        this.y = n;
        return;
      case 'width':
        this.width = n;
        return;
      case 'height':
        this.height = n;
        return;
      default:
        this.unknown(name);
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
