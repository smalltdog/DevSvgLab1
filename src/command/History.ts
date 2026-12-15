import type { Command } from './Command';
import type { Context } from './Context';
import { CliError } from '../util/errors';

/**
 * 撤销/重做历史：undo / redo 双栈。
 * undo 后执行新编辑命令会清空 redo 栈（由 push 完成）。
 */
export class History {
  private undoStack: Command[] = [];
  private redoStack: Command[] = [];

  push(cmd: Command): void {
    this.undoStack.push(cmd);
    this.redoStack = [];
  }

  clear(): void {
    this.undoStack = [];
    this.redoStack = [];
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  undo(ctx: Context): string {
    if (this.undoStack.length === 0) throw new CliError('nothing to undo');
    const cmd = this.undoStack.pop()!;
    const msg = cmd.undo(ctx);
    this.redoStack.push(cmd);
    return msg;
  }

  redo(ctx: Context): string {
    if (this.redoStack.length === 0) throw new CliError('nothing to redo');
    const cmd = this.redoStack.pop()!;
    const msg = cmd.execute(ctx);
    this.undoStack.push(cmd);
    return msg;
  }
}
