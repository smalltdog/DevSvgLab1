import { Shape } from './Shape';

/**
 * 分组容器 <g>：Composite 模式中的 Composite 角色。
 * move / scale / delete 递归作用于所有子孙。
 */
export class Container extends Shape {
  readonly children: Shape[] = [];

  /** 复合图形标记（如 box）；Phase 1 恒为 null，插件阶段用于拒绝 ungroup */
  dataKind: string | null = null;

  get kind(): string {
    return 'g';
  }

  position(): [number, number] | null {
    return null;
  }

  translate(dx: number, dy: number): void {
    for (const c of this.children) c.translate(dx, dy);
  }

  scaleBy(factor: number): void {
    for (const c of this.children) c.scaleBy(factor);
  }

  setAttr(name: string, value: string): string | null {
    const c = this.setCommon(name, value);
    if (c !== undefined) return c;
    return this.unknown(name);
  }

  geometryAttrs(): Array<[string, string]> {
    return [];
  }

  treeAttrs(): string {
    return '';
  }

  add(child: Shape): void {
    child.parent = this;
    this.children.push(child);
  }

  insertAt(child: Shape, index: number): void {
    child.parent = this;
    this.children.splice(index, 0, child);
  }

  remove(child: Shape): boolean {
    const i = this.children.indexOf(child);
    if (i < 0) return false;
    this.children.splice(i, 1);
    child.parent = null;
    return true;
  }

  indexOf(child: Shape): number {
    return this.children.indexOf(child);
  }

  /** 递归查找（不含自身） */
  find(id: string): Shape | null {
    for (const c of this.children) {
      if (c.id === id) return c;
      if (c instanceof Container) {
        const r = c.find(id);
        if (r) return r;
      }
    }
    return null;
  }

  /** 递归查找直接包含指定 id 的容器（含自身） */
  findContainerOf(id: string): Container | null {
    for (const c of this.children) {
      if (c.id === id) return this;
      if (c instanceof Container) {
        const r = c.findContainerOf(id);
        if (r) return r;
      }
    }
    return null;
  }

  toSVG(indent: string): string {
    const parts = [`id="${this.id}"`, ...this.styleParts()];
    const head = `${indent}<g ${parts.join(' ')}`;
    if (this.children.length === 0) return `${head}/>`;
    const inner = this.children.map((c) => c.toSVG(indent + '  ')).join('\n');
    return `${head}>\n${inner}\n${indent}</g>`;
  }
}
