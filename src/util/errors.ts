/**
 * 面向用户的命令错误：message 为不带 "error:" 前缀的原因文本，
 * 由调度层统一加 "error:" 前缀输出。
 */
export class CliError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CliError';
  }
}
