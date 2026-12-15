import type { Context } from './Context';

/**
 * Command 模式：一条编辑命令 = 一个对象，execute / undo 成对。
 * 显示类与文档类命令不实现本接口（不进入 undo 栈）。
 */
export interface Command {
  /** 执行并返回回显摘要 */
  execute(ctx: Context): string;

  /** 撤销并返回回显摘要 */
  undo(ctx: Context): string;
}
