import type { Container } from './Container';
import { CliError } from '../util/errors';

/**
 * 图形基类：所有图形（叶子与容器）的统一抽象。
 * Composite 模式中的 Component 角色——命令层只面向该抽象，
 * 从而对叶子与容器一视同仁。
 */
export abstract class Shape {
  /** 父容器；顶层图形的父为文档根容器 */
  parent: Container | null = null;

  /** 公共表现属性（fill/stroke/stroke-width），容器与叶子皆可拥有 */
  fill: string | null = null;
  stroke: string | null = null;
  strokeWidth: string | null = null;

  constructor(public readonly id: string) {}

  /** 类型名：rect / circle / ellipse / line / text / g */
  abstract get kind(): string;

  /** 平移（叶子改自身坐标，容器递归子节点） */
  abstract translate(dx: number, dy: number): void;

  /** 等比缩放（全部几何属性同乘 factor，容器递归） */
  abstract scaleBy(factor: number): void;

  /** 主定位点（move 反馈用）；容器返回 null */
  abstract position(): [number, number] | null;

  /** 设置白名单属性；未知属性抛 CliError("unknown attribute: ...") */
  abstract setAttr(name: string, value: string): void;

  /** 几何属性（show 用），返回 [名称, 值] 列表 */
  abstract geometryAttrs(): Array<[string, string]>;

  /** show 的附加行（如 text 内容） */
  extraAttrs(): Array<[string, string]> {
    return [];
  }

  /** tree 内联属性串（不含 kind#id 前缀） */
  abstract treeAttrs(): string;

  /** 已设置的样式属性（show 用） */
  styleAttrs(): Array<[string, string]> {
    const out: Array<[string, string]> = [];
    if (this.fill !== null) out.push(['fill', this.fill]);
    if (this.stroke !== null) out.push(['stroke', this.stroke]);
    if (this.strokeWidth !== null) out.push(['stroke-width', this.strokeWidth]);
    return out;
  }

  /** 序列化为 SVG 片段（含缩进） */
  abstract toSVG(indent: string): string;

  /** 处理公共表现属性；命中返回 true，否则 false 交由子类处理 */
  protected setCommon(name: string, value: string): boolean {
    if (name === 'fill') {
      this.fill = value;
      return true;
    }
    if (name === 'stroke') {
      this.stroke = value;
      return true;
    }
    if (name === 'stroke-width') {
      this.strokeWidth = value;
      return true;
    }
    return false;
  }

  /** 已设置的样式属性序列化片段 */
  protected styleParts(): string[] {
    const out: string[] = [];
    if (this.fill !== null) out.push(`fill="${this.fill}"`);
    if (this.stroke !== null) out.push(`stroke="${this.stroke}"`);
    if (this.strokeWidth !== null) out.push(`stroke-width="${this.strokeWidth}"`);
    return out;
  }

  protected unknown(name: string): never {
    throw new CliError(`unknown attribute: ${name}`);
  }
}
