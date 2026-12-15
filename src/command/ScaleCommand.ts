import { Context } from './Context';
import { Command } from './Command';
import { Shape } from '../model/Shape';
import { CliError } from '../util/errors';
import { fmt, toNum } from '../util/format';

/** scale <id> <factor>：等比缩放，factor 同乘全部几何属性；容器递归 */
export class ScaleCommand implements Command {
  private constructor(private readonly id: string, private readonly factor: number) {}

  static parse(args: string[]): ScaleCommand {
    if (args.length !== 2) throw new CliError('usage: scale <id> <factor>');
    const f = toNum(args[1]);
    if (f <= 0) throw new CliError('scale factor must be positive');
    return new ScaleCommand(args[0], f);
  }

  execute(ctx: Context): string {
    const shape = this.requireShape(ctx);
    shape.scaleBy(this.factor);
    return `${shape.label()} scaled by ${fmt(this.factor)}`;
  }

  undo(ctx: Context): string {
    const shape = this.requireShape(ctx);
    shape.scaleBy(1 / this.factor);
    return `${shape.label()} scaled by ${fmt(1 / this.factor)}`;
  }

  private requireShape(ctx: Context): Shape {
    const shape = ctx.requireDocument().find(this.id);
    if (!shape) throw new CliError(`no such shape: ${this.id}`);
    return shape;
  }
}
