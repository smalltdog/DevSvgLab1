import { SvgDocument } from '../model/SvgDocument';
import { Container } from '../model/Container';
import { Shape } from '../model/Shape';
import { CliError } from '../util/errors';
import { fmt } from '../util/format';

/**
 * tree / show 的文本渲染（纯函数，依赖 model）。
 * tree 内联关键几何属性，show 输出属性明细。
 */
export function renderTree(doc: SvgDocument, id?: string): string {
  const lines: string[] = [];
  if (id === undefined) {
    lines.push(`svg (${fmt(doc.width)}x${fmt(doc.height)})`);
    renderChildren(doc.root.children, '', lines);
  } else {
    const shape = doc.find(id);
    if (!shape) throw new CliError(`no such shape: ${id}`);
    const attrs = shape.treeAttrs();
    lines.push(attrs ? `${shape.label()} ${attrs}` : shape.label());
    if (shape instanceof Container) renderChildren(shape.children, '', lines);
  }
  return lines.join('\n');
}

export function renderShow(doc: SvgDocument, id: string): string {
  const shape = doc.find(id);
  if (!shape) throw new CliError(`no such shape: ${id}`);
  const lines: string[] = [];
  const parentLabel = shape.parent && shape.parent.id !== 'svg' ? `g#${shape.parent.id}` : 'svg';
  lines.push(`${shape.label()}  parent=${parentLabel}`);
  const geom = shape
    .geometryAttrs()
    .map(([k, v]) => `${k}=${v}`)
    .join(' ');
  if (geom) lines.push(`  ${geom}`);
  for (const [k, v] of shape.extraAttrs()) lines.push(`  ${k}="${v}"`);
  for (const [k, v] of shape.styleAttrs()) lines.push(`  ${k}=${v}`);
  return lines.join('\n');
}

function renderChildren(children: Shape[], prefix: string, lines: string[]): void {
  if (children.length === 0) return;
  const max = Math.max(...children.map((c) => c.label().length));
  children.forEach((c, i) => {
    const last = i === children.length - 1;
    const conn = last ? '└── ' : '├── ';
    const attrs = c.treeAttrs();
    let line = prefix + conn + c.label();
    if (attrs) line += ' '.repeat(max - c.label().length + 1) + attrs;
    lines.push(line);
    if (c instanceof Container && c.children.length > 0) {
      renderChildren(c.children, prefix + (last ? '    ' : '│   '), lines);
    }
  });
}
