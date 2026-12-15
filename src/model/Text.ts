import { Shape } from './Shape';
import { escapeXml, fmt, toNum } from '../util/format';

export class Text extends Shape {
  constructor(id: string, public x: number, public y: number, public content: string) {
    super(id);
  }

  get kind(): string {
    return 'text';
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
  }

  setAttr(name: string, value: string): string | null {
    const c = this.setCommon(name, value);
    if (c !== undefined) return c;
    if (name === 'text') {
      const o = this.content;
      this.content = value;
      return o;
    }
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
      default:
        return this.unknown(name);
    }
  }

  geometryAttrs(): Array<[string, string]> {
    return [
      ['x', fmt(this.x)],
      ['y', fmt(this.y)],
    ];
  }

  extraAttrs(): Array<[string, string]> {
    return [['text', this.content]];
  }

  treeAttrs(): string {
    return `(${fmt(this.x)},${fmt(this.y)}) "${this.content}"`;
  }

  toSVG(indent: string): string {
    const parts = [
      `id="${this.id}"`,
      `x="${fmt(this.x)}"`,
      `y="${fmt(this.y)}"`,
      ...this.styleParts(),
    ];
    return `${indent}<text ${parts.join(' ')}>${escapeXml(this.content)}</text>`;
  }
}
