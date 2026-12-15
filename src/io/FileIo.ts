import * as fs from 'fs';
import { CliError } from '../util/errors';

/** 文件读写：失败统一转为面向用户的 CliError */
export class FileIo {
  static read(path: string): string {
    try {
      return fs.readFileSync(path, 'utf8');
    } catch {
      throw new CliError(`cannot read file: ${path}`);
    }
  }

  static write(path: string, content: string): void {
    try {
      fs.writeFileSync(path, content, 'utf8');
    } catch {
      throw new CliError(`cannot write file: ${path}`);
    }
  }
}
