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

  setAttr(name: string, value: string): void {
    if (this.setCommon(name, value)) return;
    if (name === 'text') {
      this.content = value;
      return;
    }
    const n = toNum(value);
    switch (name) {
      case 'x':
        this.x = n;
        return;
      case 'y':
        this.y = n;
        return;
      default:
        this.unknown(name);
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
