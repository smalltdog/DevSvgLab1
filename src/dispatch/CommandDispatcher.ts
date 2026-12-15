import { Context } from '../command/Context';
import type { Command } from '../command/Command';
import { CreateCommand } from '../command/CreateCommand';
import { DeleteCommand } from '../command/DeleteCommand';
import { MoveCommand } from '../command/MoveCommand';
import { ScaleCommand } from '../command/ScaleCommand';
import { SetCommand } from '../command/SetCommand';
import { GroupCommand } from '../command/GroupCommand';
import { UngroupCommand } from '../command/UngroupCommand';
import { AddToCommand } from '../command/AddToCommand';
import { FrontBackCommand } from '../command/FrontBackCommand';
import { FileIo } from '../io/FileIo';
import { SvgParser } from '../io/SvgParser';
import { renderTree, renderShow } from '../render/Render';
import { CliError } from '../util/errors';
import { fmt, toNum } from '../util/format';
import { SvgDocument } from '../model/SvgDocument';

const HELP_TEXT = `Commands:
  init [w] [h]                        新建空画布（默认 800x600）
  read <file.svg>                     读入 SVG 文件为当前文档
  save [file.svg]                     保存当前文档（无参数保存到读入路径）
  canvas [w] [h]                      显示/修改画布尺寸
  create <type> <id> [params...] [in <containerId>]   创建图形
  delete <id>                         删除图形（容器连同子孙）
  move <id> <dx> <dy>                 平移
  scale <id> <factor>                 等比缩放
  set <id> <attr> <value>             设置属性
  group <newGid> <id1> <id2>...       新建容器并收编图形
  ungroup <gid>                       解散容器
  addto <gid> <id>                    移动图形入容器（末尾）
  front <id> / back <id>              调整 z-order（同级最前/最后）
  tree [id]                           结构树
  show <id>                           属性明细
  undo / redo                         撤销 / 重做
  help                                显示帮助
Types: rect, circle, ellipse, line, text, g`;

/**
 * 命令分发器：命令名 → 实现（系统两处"按名字分派"之一，另一处为图形工厂）。
 * 编辑类命令构造 Command 对象执行并压栈；文档类/显示类命令直接处理。
 */
export class CommandDispatcher {
  dispatch(tokens: string[], ctx: Context): string {
    if (tokens.length === 0) return '';
    const [name, ...args] = tokens;
    try {
      switch (name) {
        case 'init':
          return this.init(args, ctx);
        case 'read':
          return this.read(args, ctx);
        case 'save':
          return this.save(args, ctx);
        case 'canvas':
          return this.canvas(args, ctx);
        case 'create':
          return this.execEdit(CreateCommand.parse(args), ctx);
        case 'delete':
          return this.execEdit(DeleteCommand.parse(args), ctx);
        case 'move':
          return this.execEdit(MoveCommand.parse(args), ctx);
        case 'scale':
          return this.execEdit(ScaleCommand.parse(args), ctx);
        case 'set':
          return this.execEdit(SetCommand.parse(args), ctx);
        case 'group':
          return this.execEdit(GroupCommand.parse(args), ctx);
        case 'ungroup':
          return this.execEdit(UngroupCommand.parse(args), ctx);
        case 'addto':
          return this.execEdit(AddToCommand.parse(args), ctx);
        case 'front':
          return this.execEdit(FrontBackCommand.parse(args, true), ctx);
        case 'back':
          return this.execEdit(FrontBackCommand.parse(args, false), ctx);
        case 'tree':
          return this.tree(args, ctx);
        case 'show':
          return this.show(args, ctx);
        case 'help':
          return HELP_TEXT;
        case 'undo':
          return this.undo(ctx);
        case 'redo':
          return this.redo(ctx);
        default:
          return `error: unknown command: ${name}`;
      }
    } catch (e) {
      if (e instanceof CliError) return `error: ${e.message}`;
      throw e;
    }
  }

  private execEdit(cmd: Command, ctx: Context): string {
    const msg = cmd.execute(ctx);
    ctx.history.push(cmd);
    ctx.ioLocked = false;
    return msg;
  }

  private init(args: string[], ctx: Context): string {
    if (args.length > 2) throw new CliError('usage: init [w] [h]');
    let w = 800;
    let h = 600;
    if (args.length >= 1) w = toNum(args[0]);
    if (args.length >= 2) h = toNum(args[1]);
    ctx.document = new SvgDocument(w, h);
    ctx.currentFile = null;
    ctx.history.clear();
    ctx.ioLocked = true;
    return `canvas ${fmt(w)}x${fmt(h)} created`;
  }

  private read(args: string[], ctx: Context): string {
    if (args.length !== 1) throw new CliError('usage: read <file.svg>');
    const path = args[0];
    const xml = FileIo.read(path);
    const { document, warnings } = SvgParser.parse(xml);
    ctx.document = document;
    ctx.currentFile = path;
    ctx.history.clear();
    ctx.ioLocked = true;
    const lines = warnings.map((w) => `warning: ${w}`);
    lines.push(`read ${path} (${document.countElements()} elements)`);
    return lines.join('\n');
  }

  private save(args: string[], ctx: Context): string {
    if (args.length > 1) throw new CliError('usage: save [file.svg]');
    const doc = ctx.requireDocument();
    let path = args[0];
    if (path === undefined) {
      if (!ctx.currentFile) throw new CliError('no file to save to');
      path = ctx.currentFile;
    }
    FileIo.write(path, doc.toSVG());
    ctx.ioLocked = true;
    return `saved to ${path} (${doc.countElements()} elements)`;
  }

  private canvas(args: string[], ctx: Context): string {
    const doc = ctx.requireDocument();
    if (args.length === 0) return `canvas ${fmt(doc.width)}x${fmt(doc.height)}`;
    if (args.length !== 2) throw new CliError('usage: canvas [w] [h]');
    const w = toNum(args[0]);
    const h = toNum(args[1]);
    doc.width = w;
    doc.height = h;
    ctx.ioLocked = true;
    return `canvas resized to ${fmt(w)}x${fmt(h)}`;
  }

  private tree(args: string[], ctx: Context): string {
    const doc = ctx.requireDocument();
    if (args.length > 1) throw new CliError('usage: tree [id]');
    return renderTree(doc, args[0]);
  }

  private show(args: string[], ctx: Context): string {
    const doc = ctx.requireDocument();
    if (args.length !== 1) throw new CliError('usage: show <id>');
    return renderShow(doc, args[0]);
  }

  private undo(ctx: Context): string {
    if (ctx.ioLocked) throw new CliError('undo not allowed after io command');
    return ctx.history.undo(ctx);
  }

  private redo(ctx: Context): string {
    if (ctx.ioLocked) throw new CliError('redo not allowed after io command');
    return ctx.history.redo(ctx);
  }
}
