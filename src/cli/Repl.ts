import * as readline from 'readline';
import { Context } from '../command/Context';
import { CommandDispatcher } from '../dispatch/CommandDispatcher';
import { tokenize } from './Tokenizer';

const BANNER = "svg-editor 0.1 — type 'help' for commands";

/** REPL：逐行读入，`svg>` 提示符，交互式才回显提示符 */
export class Repl {
  private ctx = new Context();
  private dispatcher = new CommandDispatcher();

  start(input: NodeJS.ReadableStream = process.stdin, output: NodeJS.WritableStream = process.stdout): void {
    const interactive = Boolean((input as { isTTY?: boolean }).isTTY);
    output.write(BANNER + '\n');
    const rl = readline.createInterface({ input, output, terminal: interactive });
    rl.setPrompt('svg> ');
    if (interactive) rl.prompt();
    rl.on('line', (line) => {
      const tokens = tokenize(line);
      if (tokens.length > 0) {
        const result = this.dispatcher.dispatch(tokens, this.ctx);
        if (result) output.write(result + '\n');
      }
      if (interactive) rl.prompt();
    });
  }
}
