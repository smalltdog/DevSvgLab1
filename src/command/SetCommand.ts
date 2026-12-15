import { Context } from './Context';
import { Command } from './Command';
import { CliError } from '../util/errors';

/** set <id> <attr> <value>：设置白名单属性 */
export class SetCommand implements Command {
  private oldValue: string | null = null;

  private constructor(
    private readonly id: string,
    private readonly attr: string,
    private readonly value: string,
  ) {}

  static parse(args: string[]): SetCommand {
    if (args.length !== 3) throw new CliError('usage: set <id> <attr> <value>');
    return new SetCommand(args[0], args[1], args[2]);
  }

  execute(ctx: Context): string {
    const shape = ctx.requireDocument().find(this.id);
    if (!shape) throw new CliError(`no such shape: ${this.id}`);
    this.oldValue = shape.setAttr(this.attr, this.value);
    return `${shape.label()} updated: ${this.display(this.value)}`;
  }

  undo(ctx: Context): string {
    const shape = ctx.requireDocument().find(this.id);
    if (!shape) throw new CliError(`no such shape: ${this.id}`);
    if (this.oldValue === null) {
      shape.clearAttr(this.attr);
    } else {
      shape.setAttr(this.attr, this.oldValue);
    }
    return `${shape.label()} updated: ${this.display(this.oldValue)}`;
  }

  private display(v: string | null): string {
    if (v === null) return `${this.attr}=unset`;
    return this.attr === 'text' ? `text="${v}"` : `${this.attr}=${v}`;
  }
}
