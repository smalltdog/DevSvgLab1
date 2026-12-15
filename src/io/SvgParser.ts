import { SvgDocument } from '../model/SvgDocument';
import { Container } from '../model/Container';
import { Shape } from '../model/Shape';
import { Rect } from '../model/Rect';
import { Circle } from '../model/Circle';
import { Ellipse } from '../model/Ellipse';
import { Line } from '../model/Line';
import { Text } from '../model/Text';
import { CliError } from '../util/errors';
import { toNum, unescapeXml } from '../util/format';

interface XmlEl {
  tag: string;
  attrs: Record<string, string>;
  children: XmlEl[];
  text: string;
}

export interface ParseResult {
  document: SvgDocument;
  /** 自动补 id 的警告（不含 warning: 前缀） */
  warnings: string[];
}

/**
 * 读取外部 SVG：解析 XML 子集（svg/g/rect/circle/ellipse/line/text + 属性/自闭合/注释/实体）。
 * 缺 id 的元素按 `标签名+序号` 自动分配并记录警告。
 * 未支持的标签（defs/metadata 等）静默跳过。
 */
export class SvgParser {
  static parse(xml: string): ParseResult {
    const root = parseXml(xml);
    if (!root || root.tag !== 'svg') throw new CliError('invalid svg: missing <svg> root');
    const warnings: string[] = [];
    const counters = new Map<string, number>();
    const doc = new SvgDocument(attrNum(root, 'width', 800), attrNum(root, 'height', 600));
    for (const child of root.children) {
      const shape = convert(child, counters, warnings);
      if (shape) doc.root.add(shape);
    }
    return { document: doc, warnings };
  }
}

function convert(el: XmlEl, counters: Map<string, number>, warnings: string[]): Shape | null {
  const id = resolveId(el, counters, warnings);
  switch (el.tag) {
    case 'g': {
      const g = new Container(id);
      for (const c of el.children) {
        const s = convert(c, counters, warnings);
        if (s) g.add(s);
      }
      return g;
    }
    case 'rect': {
      const r = new Rect(id, attrNum(el, 'x', 0), attrNum(el, 'y', 0), attrNum(el, 'width', 0), attrNum(el, 'height', 0));
      applyStyle(r, el);
      return r;
    }
    case 'circle': {
      const c = new Circle(id, attrNum(el, 'cx', 0), attrNum(el, 'cy', 0), attrNum(el, 'r', 0));
      applyStyle(c, el);
      return c;
    }
    case 'ellipse': {
      const e = new Ellipse(id, attrNum(el, 'cx', 0), attrNum(el, 'cy', 0), attrNum(el, 'rx', 0), attrNum(el, 'ry', 0));
      applyStyle(e, el);
      return e;
    }
    case 'line': {
      const l = new Line(id, attrNum(el, 'x1', 0), attrNum(el, 'y1', 0), attrNum(el, 'x2', 0), attrNum(el, 'y2', 0));
      applyStyle(l, el);
      return l;
    }
    case 'text': {
      const t = new Text(id, attrNum(el, 'x', 0), attrNum(el, 'y', 0), unescapeXml(el.text.trim()));
      applyStyle(t, el);
      return t;
    }
    default:
      return null; // 未支持元素，跳过
  }
}

function applyStyle(shape: Shape, el: XmlEl): void {
  if (el.attrs.fill !== undefined) shape.fill = el.attrs.fill;
  if (el.attrs.stroke !== undefined) shape.stroke = el.attrs.stroke;
  if (el.attrs['stroke-width'] !== undefined) shape.strokeWidth = el.attrs['stroke-width'];
}

function resolveId(el: XmlEl, counters: Map<string, number>, warnings: string[]): string {
  const raw = el.attrs.id;
  if (raw !== undefined && raw !== '') return raw;
  const n = (counters.get(el.tag) ?? 0) + 1;
  counters.set(el.tag, n);
  const id = `${el.tag}${n}`;
  warnings.push(`assigned id ${id} to unnamed <${el.tag}>`);
  return id;
}

function attrNum(el: XmlEl, name: string, def: number): number {
  const v = el.attrs[name];
  return v === undefined ? def : toNum(v);
}

/** 极简 XML 解析器：支持属性（单/双引号）、自闭合、注释、PI、DOCTYPE、实体解码 */
function parseXml(input: string): XmlEl | null {
  let i = 0;
  const n = input.length;

  function skipWs(): void {
    while (i < n && /\s/.test(input[i])) i++;
  }

  function skipMisc(): void {
    for (;;) {
      skipWs();
      if (input.startsWith('<?', i)) {
        const end = input.indexOf('?>', i);
        i = end < 0 ? n : end + 2;
        continue;
      }
      if (input.startsWith('<!--', i)) {
        const end = input.indexOf('-->', i);
        i = end < 0 ? n : end + 3;
        continue;
      }
      if (input.startsWith('<!', i)) {
        const end = input.indexOf('>', i);
        i = end < 0 ? n : end + 1;
        continue;
      }
      break;
    }
  }

  function parseElement(): XmlEl | null {
    skipMisc();
    if (i >= n || input[i] !== '<') return null;
    i++; // 跳过 '<'
    let tag = '';
    while (i < n && !/[\s/>]/.test(input[i])) {
      tag += input[i];
      i++;
    }
    const attrs: Record<string, string> = {};
    for (;;) {
      skipWs();
      if (i >= n || input[i] === '>' || input.startsWith('/>', i)) break;
      let an = '';
      while (i < n && !/[\s=/>]/.test(input[i])) {
        an += input[i];
        i++;
      }
      skipWs();
      if (input[i] === '=') {
        i++;
        skipWs();
        const q = input[i];
        if (q === '"' || q === "'") {
          i++;
          let av = '';
          while (i < n && input[i] !== q) {
            av += input[i];
            i++;
          }
          if (i < n) i++;
          attrs[an] = unescapeXml(av);
        }
      }
    }
    const el: XmlEl = { tag, attrs, children: [], text: '' };
    if (input.startsWith('/>', i)) {
      i += 2;
      return el;
    }
    if (input[i] === '>') i++;
    for (;;) {
      skipMisc();
      if (i >= n) break;
      if (input.startsWith('</', i)) {
        const end = input.indexOf('>', i);
        i = end < 0 ? n : end + 1;
        break;
      }
      if (input[i] === '<') {
        const child = parseElement();
        if (child) el.children.push(child);
      } else {
        let txt = '';
        while (i < n && input[i] !== '<') {
          txt += input[i];
          i++;
        }
        el.text += txt;
      }
    }
    return el;
  }

  skipMisc();
  return parseElement();
}
