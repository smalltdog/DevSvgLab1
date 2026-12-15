import { SvgDocument } from '../model/SvgDocument';
import { CliError } from '../util/errors';
import { History } from './History';

/**
 * 命令执行上下文：当前文档 + 撤销历史 + IO 锁。
 * 由 REPL 持有，在命令间共享。
 */
export class Context {
  document: SvgDocument | null = null;
  readonly history = new History();
  /** IO 锁：文档类命令执行后为 true，禁止 undo/redo，直到下一次编辑命令解禁 */
  ioLocked = false;
  /** 当前文档来源路径（save 无参时回写） */
  currentFile: string | null = null;

  requireDocument(): SvgDocument {
    if (!this.document) {
      throw new CliError("no document. use 'init' or 'read' first");
    }
    return this.document;
  }
}
