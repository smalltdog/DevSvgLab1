import { Container } from './Container';
import type { Shape } from './Shape';
import { fmt } from '../util/format';

/**
 * 当前文档：根 <svg> 画布 + 顶层图形树。
 * 根容器 id 固定为 "svg"，不在用户可寻址范围内。
 */
export class SvgDocument {
  readonly root: Container;

  constructor(public width = 800, public height = 600) {
    this.root = new Container('svg');
  }

  get topLevel(): Shape[] {
    return this.root.children;
  }

  find(id: string): Shape | null {
    return this.root.find(id);
  }

  findContainerOf(id: string): Container | null {
    return this.root.findContainerOf(id);
  }

  /** 元素总数（含容器、不含根 svg） */
  countElements(): number {
    return this.count(this.root);
  }

  private count(c: Container): number {
    let n = 0;
    for (const ch of c.children) {
      n += 1;
      if (ch instanceof Container) n += this.count(ch);
    }
    return n;
  }

  toSVG(): string {
    const lines = ['<?xml version="1.0" encoding="UTF-8"?>'];
    lines.push(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${fmt(this.width)}" height="${fmt(this.height)}" viewBox="0 0 ${fmt(this.width)} ${fmt(this.height)}">`,
    );
    for (const c of this.root.children) lines.push(c.toSVG('  '));
    lines.push('</svg>');
    return lines.join('\n') + '\n';
  }
}
