import { Context } from './Context';
import { Command } from './Command';
import { Container } from '../model/Container';
import { CliError } from '../util/errors';

/** front <id> / back <id>：调整同级 z-order（最前/最后） */
export class FrontBackCommand implements Command {
  private parent: Container | null = null;
  private oldIndex = 0;

  private constructor(
    private readonly id: string,
    private readonly front: boolean,
  ) {}

  static parse(args: string[], front: boolean): FrontBackCommand {
    if (args.length !== 1) throw new CliError(`usage: ${front ? 'front' : 'back'} <id>`);
    return new FrontBackCommand(args[0], front);
  }

  execute(ctx: Context): string {
    const doc = ctx.requireDocument();
    const shape = doc.find(this.id);
    if (!shape || !shape.parent) throw new CliError(`no such shape: ${this.id}`);
    const parent = shape.parent;
    this.parent = parent;
    this.oldIndex = parent.indexOf(shape);
    parent.remove(shape);
    if (this.front) parent.add(shape);
    else parent.insertAt(shape, 0);
    return `${shape.label()} moved to ${this.front ? 'front' : 'back'}`;
  }

  undo(ctx: Context): string {
    const doc = ctx.requireDocument();
    const shape = doc.find(this.id);
    if (!shape || !shape.parent || !this.parent) throw new CliError(`no such shape: ${this.id}`);
    this.parent.remove(shape);
    this.parent.insertAt(shape, this.oldIndex);
    return `${shape.label()} restored to position ${this.oldIndex}`;
  }
}
