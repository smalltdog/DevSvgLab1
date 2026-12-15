/**
 * 命令行分词：空白分隔；双引号包裹带空格参数（主要是 text 内容）；
 * `#` 开头整行为注释（脚本回放用）。
 */
export function tokenize(line: string): string[] {
  const trimmed = line.trim();
  if (trimmed === '' || trimmed.startsWith('#')) return [];
  const tokens: string[] = [];
  let i = 0;
  const n = line.length;
  while (i < n) {
    while (i < n && /\s/.test(line[i])) i++;
    if (i >= n) break;
    if (line[i] === '"') {
      i++;
      let s = '';
      while (i < n && line[i] !== '"') {
        s += line[i];
        i++;
      }
      if (i < n) i++; // 跳过右引号
      tokens.push(s);
    } else {
      let s = '';
      while (i < n && !/\s/.test(line[i]) && line[i] !== '"') {
        s += line[i];
        i++;
      }
      tokens.push(s);
    }
  }
  return tokens;
}
