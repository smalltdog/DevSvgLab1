import { CliError } from './errors';

/** 数字格式：整数不带小数点，浮点四舍五入到 6 位小数，消除浮点误差 */
export function fmt(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  const r = Math.round(n * 1e6) / 1e6;
  return String(r);
}

/** XML 转义（text 内容序列化用） */
export function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** XML 实体解码（read 解析 text 内容用） */
export function unescapeXml(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

/** 解析数字，非法时抛 CliError */
export function toNum(s: string): number {
  const n = Number(s);
  if (!Number.isFinite(n)) throw new CliError(`invalid number: ${s}`);
  return n;
}
