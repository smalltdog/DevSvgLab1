import { Shape } from '../model/Shape';
import { Container } from '../model/Container';
import { Rect } from '../model/Rect';
import { Circle } from '../model/Circle';
import { Ellipse } from '../model/Ellipse';
import { Line } from '../model/Line';
import { Text } from '../model/Text';
import { CliError } from '../util/errors';
import { toNum } from '../util/format';

/**
 * 图形工厂：类型名 → 类。
 * 系统两处"按名字分派"之一（另一处为命令分发）。
 * 待重构：插件化阶段改为 ShapeProvider 注册表，新类型零改动内核。
 */
export class ShapeFactory {
  static create(type: string, id: string, params: string[]): Shape {
    switch (type) {
      case 'rect': {
        if (params.length < 4 || params.length > 5) throw new CliError('invalid arguments for rect');
        const r = new Rect(id, toNum(params[0]), toNum(params[1]), toNum(params[2]), toNum(params[3]));
        if (params[4] !== undefined) r.fill = params[4];
        return r;
      }
      case 'circle': {
        if (params.length < 3 || params.length > 4) throw new CliError('invalid arguments for circle');
        const c = new Circle(id, toNum(params[0]), toNum(params[1]), toNum(params[2]));
        if (params[3] !== undefined) c.fill = params[3];
        return c;
      }
      case 'ellipse': {
        if (params.length < 4 || params.length > 5) throw new CliError('invalid arguments for ellipse');
        const e = new Ellipse(id, toNum(params[0]), toNum(params[1]), toNum(params[2]), toNum(params[3]));
        if (params[4] !== undefined) e.fill = params[4];
        return e;
      }
      case 'line': {
        if (params.length < 4 || params.length > 5) throw new CliError('invalid arguments for line');
        const l = new Line(id, toNum(params[0]), toNum(params[1]), toNum(params[2]), toNum(params[3]));
        if (params[4] !== undefined) l.stroke = params[4];
        return l;
      }
      case 'text': {
        if (params.length !== 3) throw new CliError('invalid arguments for text');
        return new Text(id, toNum(params[0]), toNum(params[1]), params[2]);
      }
      case 'g': {
        if (params.length !== 0) throw new CliError('invalid arguments for g');
        return new Container(id);
      }
      default:
        throw new CliError(`unknown shape type: ${type} (is the plugin loaded?)`);
    }
  }
}
