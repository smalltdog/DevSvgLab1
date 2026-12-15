import { Context } from './Context';
import { Command } from './Command';
import { Container } from '../model/Container';
import { SvgDocument } from '../model/SvgDocument';
import { ShapeFactory } from '../factory/ShapeFactory';
import { CliError } from '../util/errors';

/**
 * create <type> <id> [params...] [in <containerId>]
 * 层级在创建时表达：`in` 子句直接挂入指定容器，省略则挂画布根。
 */
export class CreateCommand implements Command {
  private constructor(
    private readonly type: string,
    private readonly id: string,
    private readonly params: string[],
    private readonly containerId: string | null,
  ) {}

  static parse(args: string[]): CreateCommand {
    if (args.length < 2) throw new CliError('usage: create <type> <id> [params...] [in <containerId>]');
    const type = args[0];
    const id = args[1];
    let rest = args.slice(2);
    let containerId: string | null = null;
    if (rest.length >= 2 && rest[rest.length - 2] === 'in') {
      containerId = rest[rest.length - 1];
      rest = rest.slice(0, rest.length - 2);
    }
    return new CreateCommand(type, id, rest, containerId);
  }

  execute(ctx: Context): string {
    const doc = ctx.requireDocument();
    if (doc.find(this.id) !== null) throw new CliError(`id already exists: ${this.id}`);
    const parent = this.resolveParent(doc);
    const shape = ShapeFactory.create(this.type, this.id, this.params);
    parent.add(shape);
    const loc = this.containerId ? ` in g#${this.containerId}` : '';
    return `${shape.label()} created${loc}`;
  }

  undo(ctx: Context): string {
    const doc = ctx.requireDocument();
    const shape = doc.find(this.id);
    if (!shape || !shape.parent) throw new CliError(`no such shape: ${this.id}`);
    shape.parent.remove(shape);
    return `${shape.label()} deleted`;
  }

  private resolveParent(doc: SvgDocument): Container {
    if (this.containerId === null) return doc.root;
    const c = doc.find(this.containerId);
    if (!c) throw new CliError(`no such container: ${this.containerId}`);
    if (!(c instanceof Container)) throw new CliError(`not a container: ${this.containerId}`);
    return c;
  }
}
