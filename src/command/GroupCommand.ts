import { Context } from './Context';
import { Command } from './Command';
import { Container } from '../model/Container';
import { Shape } from '../model/Shape';
import { CliError } from '../util/errors';
import { isDescendant } from '../util/relations';

interface OriginalPos {
  member: Shape;
  parent: Container;
  index: number;
}

/** group <newGid> <id1> <id2>...：新建容器并收编图形，保持相对顺序 */
export class GroupCommand implements Command {
  private original: OriginalPos[] = [];

  private constructor(
    private readonly newGid: string,
    private readonly memberIds: string[],
  ) {}

  static parse(args: string[]): GroupCommand {
    if (args.length < 2) throw new CliError('usage: group <newGid> <id1> <id2>...');
    return new GroupCommand(args[0], args.slice(1));
  }

  execute(ctx: Context): string {
    const doc = ctx.requireDocument();
    if (doc.find(this.newGid) !== null) throw new CliError(`id already exists: ${this.newGid}`);
    const members = this.memberIds.map((id) => {
      const s = doc.find(id);
      if (!s) throw new CliError(`no such shape: ${id}`);
      return s;
    });
    // 祖先-子孙冲突检测
    for (const a of members) {
      if (a instanceof Container) {
        for (const b of members) {
          if (a !== b && isDescendant(a, b)) {
            throw new CliError(`cannot group a container into its own descendant: ${a.id}`);
          }
        }
      }
    }
    // 记录原始位置
    this.original = members.map((m) => ({
      member: m,
      parent: m.parent!,
      index: m.parent!.indexOf(m),
    }));
    // 摘出全部成员并收入新容器
    const g = new Container(this.newGid);
    for (const m of members) m.parent!.remove(m);
    for (const m of members) g.add(m);
    // 新容器插到首成员原位置
    const first = this.original[0];
    let insertIdx = first.index;
    for (const o of this.original) {
      if (o.parent === first.parent && o.index < first.index) insertIdx--;
    }
    first.parent.insertAt(g, insertIdx);
    return `g#${this.newGid} created with ${members.length} children`;
  }

  undo(ctx: Context): string {
    const doc = ctx.requireDocument();
    const g = doc.find(this.newGid);
    if (!(g instanceof Container) || !g.parent) throw new CliError(`no such shape: ${this.newGid}`);
    g.parent.remove(g);
    const sorted = [...this.original].sort((a, b) => a.index - b.index);
    for (const o of sorted) {
      g.remove(o.member);
      o.parent.insertAt(o.member, o.index);
    }
    return `g#${this.newGid} ungrouped (${sorted.length} children)`;
  }
}
