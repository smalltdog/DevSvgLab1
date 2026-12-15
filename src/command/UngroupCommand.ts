import { Context } from './Context';
import { Command } from './Command';
import { Container } from '../model/Container';
import { Shape } from '../model/Shape';
import { CliError } from '../util/errors';

/** ungroup <gid>：解散容器，子图形提升到原容器父级、占据原容器位置 */
export class UngroupCommand implements Command {
  private container: Container | null = null;
  private parent: Container | null = null;
  private index = 0;
  private children: Shape[] = [];

  private constructor(private readonly gid: string) {}

  static parse(args: string[]): UngroupCommand {
    if (args.length !== 1) throw new CliError('usage: ungroup <gid>');
    return new UngroupCommand(args[0]);
  }

  execute(ctx: Context): string {
    const doc = ctx.requireDocument();
    const g = doc.find(this.gid);
    if (!g) throw new CliError(`no such shape: ${this.gid}`);
    if (!(g instanceof Container)) throw new CliError(`not a container: ${this.gid}`);
    if (g.dataKind !== null) throw new CliError(`cannot ungroup composite shape: ${this.gid}`);
    if (!g.parent) throw new CliError(`no such shape: ${this.gid}`);
    if (g.parent.id === 'svg') throw new CliError(`cannot ungroup top-level container: ${this.gid}`);

    this.container = g;
    this.parent = g.parent;
    this.index = g.parent.indexOf(g);
    this.children = [...g.children];

    g.parent.remove(g);
    g.children.length = 0;
    for (let k = 0; k < this.children.length; k++) {
      this.parent.insertAt(this.children[k], this.index + k);
    }
    return `g#${this.gid} ungrouped (${this.children.length} children)`;
  }

  undo(ctx: Context): string {
    if (!this.container || !this.parent) throw new CliError(`no such shape: ${this.gid}`);
    this.parent.insertAt(this.container, this.index);
    for (const child of this.children) {
      this.parent.remove(child);
      this.container.add(child);
    }
    return `g#${this.gid} created with ${this.children.length} children`;
  }
}
