import { Context } from './Context';
import { Command } from './Command';
import { Shape } from '../model/Shape';
import { CliError } from '../util/errors';
import { fmt, toNum } from '../util/format';

/** move <id> <dx> <dy>：平移（增量）；容器整体平移 */
export class MoveCommand implements Command {
  private constructor(
    private readonly id: string,
    private readonly dx: number,
    private readonly dy: number,
  ) {}

  static parse(args: string[]): MoveCommand {
    if (args.length !== 3) throw new CliError('usage: move <id> <dx> <dy>');
    return new MoveCommand(args[0], toNum(args[1]), toNum(args[2]));
  }

  execute(ctx: Context): string {
    const shape = this.requireShape(ctx);
    shape.translate(this.dx, this.dy);
    return this.describe(shape, false);
  }

  undo(ctx: Context): string {
    const shape = this.requireShape(ctx);
    shape.translate(-this.dx, -this.dy);
    return this.describe(shape, true);
  }

  private requireShape(ctx: Context): Shape {
    const shape = ctx.requireDocument().find(this.id);
    if (!shape) throw new CliError(`no such shape: ${this.id}`);
    return shape;
  }

  private describe(shape: Shape, back: boolean): string {
    const p = shape.position();
    if (p === null) {
      const dx = back ? -this.dx : this.dx;
      const dy = back ? -this.dy : this.dy;
      return `${shape.label()} moved${back ? ' back' : ''} by (${fmt(dx)},${fmt(dy)})`;
    }
    return `${shape.label()} moved${back ? ' back' : ''} to (${fmt(p[0])},${fmt(p[1])})`;
  }
}
