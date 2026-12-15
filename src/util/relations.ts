import { Shape } from '../model/Shape';

/** node 是否为 ancestor 的子孙（沿 parent 链向上查找） */
export function isDescendant(ancestor: Shape, node: Shape): boolean {
  let p = node.parent;
  while (p) {
    if (p === ancestor) return true;
    p = p.parent;
  }
  return false;
}
