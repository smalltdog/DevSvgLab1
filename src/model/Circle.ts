import { Shape } from './Shape';
import { fmt, toNum } from '../util/format';

export class Circle extends Shape {
  constructor(id: string, public cx: number, public cy: number, public r: number) {
    super(id);
  }

  get kind(): string {
    return 'circle';
  }

  position(): [number, number] {
    return [this.cx, this.cy];
  }

  translate(dx: number, dy: number): void {
    this.cx += dx;
    this.cy += dy;
  }

  scaleBy(factor: number): void {
    this.cx *= factor;
    this.cy *= factor;
    this.r *= factor;
  }

  setAttr(name: string, value: string): void {
    if (this.setCommon(name, value)) return;
    const n = toNum(value);
    switch (name) {
      case 'cx':
        this.cx = n;
        return;
      case 'cy':
        this.cy = n;
        return;
      case 'r':
        this.r = n;
        return;
      default:
        this.unknown(name);
    }
  }

  geometryAttrs(): Array<[string, string]> {
    return [
      ['cx', fmt(this.cx)],
      ['cy', fmt(this.cy)],
      ['r', fmt(this.r)],
    ];
  }

  treeAttrs(): string {
    let s = `cx=${fmt(this.cx)} cy=${fmt(this.cy)} r=${fmt(this.r)}`;
    if (this.fill !== null) s += ` fill=${this.fill}`;
    return s;
  }

  toSVG(indent: string): string {
    const parts = [
      `id="${this.id}"`,
      `cx="${fmt(this.cx)}"`,
      `cy="${fmt(this.cy)}"`,
      `r="${fmt(this.r)}"`,
      ...this.styleParts(),
    ];
    return `${indent}<circle ${parts.join(' ')}/>`;
  }
}
