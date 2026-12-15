import { Shape } from './Shape';
import { fmt, toNum } from '../util/format';

export class Ellipse extends Shape {
  constructor(
    id: string,
    public cx: number,
    public cy: number,
    public rx: number,
    public ry: number,
  ) {
    super(id);
  }

  get kind(): string {
    return 'ellipse';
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
    this.rx *= factor;
    this.ry *= factor;
  }

  setAttr(name: string, value: string): string | null {
    const c = this.setCommon(name, value);
    if (c !== undefined) return c;
    switch (name) {
      case 'cx': {
        const o = this.cx;
        this.cx = toNum(value);
        return fmt(o);
      }
      case 'cy': {
        const o = this.cy;
        this.cy = toNum(value);
        return fmt(o);
      }
      case 'rx': {
        const o = this.rx;
        this.rx = toNum(value);
        return fmt(o);
      }
      case 'ry': {
        const o = this.ry;
        this.ry = toNum(value);
        return fmt(o);
      }
      default:
        return this.unknown(name);
    }
  }

  geometryAttrs(): Array<[string, string]> {
    return [
      ['cx', fmt(this.cx)],
      ['cy', fmt(this.cy)],
      ['rx', fmt(this.rx)],
      ['ry', fmt(this.ry)],
    ];
  }

  treeAttrs(): string {
    let s = `cx=${fmt(this.cx)} cy=${fmt(this.cy)} rx=${fmt(this.rx)} ry=${fmt(this.ry)}`;
    if (this.fill !== null) s += ` fill=${this.fill}`;
    return s;
  }

  toSVG(indent: string): string {
    const parts = [
      `id="${this.id}"`,
      `cx="${fmt(this.cx)}"`,
      `cy="${fmt(this.cy)}"`,
      `rx="${fmt(this.rx)}"`,
      `ry="${fmt(this.ry)}"`,
      ...this.styleParts(),
    ];
    return `${indent}<ellipse ${parts.join(' ')}/>`;
  }
}
