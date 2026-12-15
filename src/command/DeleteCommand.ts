import { Context } from './Context';
import { Command } from './Command';
import { Shape } from '../model/Shape';
import { Container } from '../model/Container';
import { CliError } from '../util/errors';

function containerLabel(c: Container): string {
  return c.id === 'svg' ? 'svg' : `g#${c.id}`;
}

/** delete <id>：删除图形（容器连同子孙），一个 undo 单元 */
export class DeleteCommand implements Command {
  private shape: Shape | null = null;
  private parent: Container | null = null;
  private index = 0;

  private constructor(private readonly id: string) {}

  static parse(args: string[]): DeleteCommand {
    if (args.length !== 1) throw new CliError('usage: delete <id>');
    return new DeleteCommand(args[0]);
  }

  execute(ctx: Context): string {
    const doc = ctx.requireDocument();
    const shape = doc.find(this.id);
    if (!shape || !shape.parent) throw new CliError(`no such shape: ${this.id}`);
    this.shape = shape;
    this.parent = shape.parent;
    this.index = shape.parent.indexOf(shape);
    shape.parent.remove(shape);
    return `${shape.label()} deleted`;
  }

  undo(ctx: Context): string {
    if (!this.shape || !this.parent) throw new CliError(`no such shape: ${this.id}`);
    this.parent.insertAt(this.shape, this.index);
    return `${this.shape.label()} restored into ${containerLabel(this.parent)}`;
  }
}
