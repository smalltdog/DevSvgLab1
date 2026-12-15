import { Context } from './Context';
import { Command } from './Command';
import { Container } from '../model/Container';
import { CliError } from '../util/errors';
import { isDescendant } from '../util/relations';

/** addto <gid> <id>：把已有图形移入容器（作为最后一个子节点） */
export class AddToCommand implements Command {
  private oldParent: Container | null = null;
  private oldIndex = 0;

  private constructor(
    private readonly gid: string,
    private readonly id: string,
  ) {}

  static parse(args: string[]): AddToCommand {
    if (args.length !== 2) throw new CliError('usage: addto <gid> <id>');
    return new AddToCommand(args[0], args[1]);
  }

  execute(ctx: Context): string {
    const doc = ctx.requireDocument();
    const target = doc.find(this.gid);
    if (!target) throw new CliError(`no such container: ${this.gid}`);
    if (!(target instanceof Container)) throw new CliError(`not a container: ${this.gid}`);
    const shape = doc.find(this.id);
    if (!shape) throw new CliError(`no such shape: ${this.id}`);
    if (shape === target) throw new CliError(`cannot add a container into itself: ${this.id}`);
    if (shape instanceof Container && isDescendant(shape, target)) {
      throw new CliError(`cannot add a container into its own descendant: ${this.id}`);
    }
    if (!shape.parent) throw new CliError(`no such shape: ${this.id}`);

    this.oldParent = shape.parent;
    this.oldIndex = shape.parent.indexOf(shape);
    shape.parent.remove(shape);
    target.add(shape);
    return `${shape.label()} added to g#${this.gid}`;
  }

  undo(ctx: Context): string {
    const doc = ctx.requireDocument();
    const shape = doc.find(this.id);
    if (!shape || !shape.parent || !this.oldParent) throw new CliError(`no such shape: ${this.id}`);
    shape.parent.remove(shape);
    this.oldParent.insertAt(shape, this.oldIndex);
    return `${shape.label()} removed from g#${this.gid}`;
  }
}
