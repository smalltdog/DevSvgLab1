import * as fs from 'fs';
import * as path from 'path';
import { Context } from '../command/Context';
import { CommandDispatcher } from '../dispatch/CommandDispatcher';
import { tokenize } from '../cli/Tokenizer';

let passed = 0;
let failed = 0;

/** 顺序执行一组命令，逐条比对输出 */
function session(lines: string[], expected: string[], label: string): void {
  const ctx = new Context();
  const d = new CommandDispatcher();
  const actual: string[] = [];
  for (const line of lines) {
    const r = d.dispatch(tokenize(line), ctx);
    if (r) actual.push(r);
  }
  for (let i = 0; i < Math.max(actual.length, expected.length); i++) {
    const a = actual[i] ?? '<none>';
    const e = expected[i] ?? '<none>';
    if (a === e) {
      passed++;
    } else {
      failed++;
      console.log(`FAIL ${label}[${i}]\n  expected: ${JSON.stringify(e)}\n  actual:   ${JSON.stringify(a)}`);
    }
  }
}

// ---- §6 典型会话（节选）----
session(
  [
    'init 800 600',
    'create rect bg 0 0 800 600 #ffffff',
    'create text title 20 40 "My Diagram"',
    'create circle c1 100 100 20 red',
    'create rect box 200 80 60 60 #3366ff',
    'group markers c1 box',
    'move c1 30 0',
    'undo',
    'redo',
    'set title text "My Diagram v2"',
    'undo',
    'group bad c1 markers',
    'delete box',
    'undo',
    'save demo.svg',
    'undo',
  ],
  [
    'canvas 800x600 created',
    'rect#bg created',
    'text#title created',
    'circle#c1 created',
    'rect#box created',
    'g#markers created with 2 children',
    'circle#c1 moved to (130,100)',
    'circle#c1 moved back to (100,100)',
    'circle#c1 moved to (130,100)',
    'text#title updated: text="My Diagram v2"',
    'text#title updated: text="My Diagram"',
    'error: cannot group a container into its own descendant: markers',
    'rect#box deleted',
    'rect#box restored into g#markers',
    'saved to demo.svg (5 elements)',
    'error: undo not allowed after io command',
  ],
  'transcript-6',
);

// ---- §6.1 两节点流程图（in 子句）----
session(
  [
    'init 800 600',
    'create g flowchart',
    'create g node1 in flowchart',
    'create rect start 120 100 160 60 #4a90d9 in node1',
    'create text start-label 155 135 "开始" in node1',
    'create g node2 in flowchart',
    'create rect process 520 100 160 60 #f5a623 in node2',
    'create text process-label 545 135 "处理数据" in node2',
    'create line arrow1 280 130 520 130 black in flowchart',
    'tree',
    'move node2 0 100',
    'undo',
    'set process-label text "处理数据 v2"',
  ],
  [
    'canvas 800x600 created',
    'g#flowchart created',
    'g#node1 created in g#flowchart',
    'rect#start created in g#node1',
    'text#start-label created in g#node1',
    'g#node2 created in g#flowchart',
    'rect#process created in g#node2',
    'text#process-label created in g#node2',
    'line#arrow1 created in g#flowchart',
    'svg (800x600)\n└── g#flowchart\n    ├── g#node1\n    │   ├── rect#start       x=120 y=100 w=160 h=60 fill=#4a90d9\n    │   └── text#start-label (155,135) "开始"\n    ├── g#node2\n    │   ├── rect#process       x=520 y=100 w=160 h=60 fill=#f5a623\n    │   └── text#process-label (545,135) "处理数据"\n    └── line#arrow1 (280,130) -> (520,130)',
    'g#node2 moved by (0,100)',
    'g#node2 moved back by (0,-100)',
    'text#process-label updated: text="处理数据 v2"',
  ],
  'transcript-6-1',
);

// ---- §4.2 错误分支 ----
session(
  [
    'init 100 100',
    'create rect bg 0 0 10 10',
    'create rect bg 0 0 1 1',
    'move r9 1 2',
    'create circle c2 0 0 1 red in node9',
    'create circle c3 0 0 1 red in bg',
    'create hexagon h1 1 2 3',
    'scale bg 0',
    'set bg bogus x',
    'create g top',
    'ungroup top',
    'undo',
    'redo',
    'save ok.svg',
    'undo',
  ],
  [
    'canvas 100x100 created',
    'rect#bg created',
    'error: id already exists: bg',
    'error: no such shape: r9',
    'error: no such container: node9',
    'error: not a container: bg',
    'error: unknown shape type: hexagon (is the plugin loaded?)',
    'error: scale factor must be positive',
    'error: unknown attribute: bogus',
    'g#top created',
    'error: cannot ungroup top-level container: top',
    'g#top deleted',
    'g#top created',
    'saved to ok.svg (2 elements)',
    'error: undo not allowed after io command',
  ],
  'errors',
);

// ---- 未 init/read 就执行其它命令 ----
session(['move r1 1 2'], ['error: no document. use \'init\' or \'read\' first'], 'no-doc');

// ---- undo 到空栈 ----
session(
  ['init 10 10', 'create rect r1 0 0 1 1', 'undo', 'undo'],
  ['canvas 10x10 created', 'rect#r1 created', 'rect#r1 deleted', 'error: nothing to undo'],
  'empty-undo',
);

// ---- 读/写 round-trip ----
{
  const other = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
  <rect x="0" y="0" width="400" height="300" fill="#ffffff"/>
  <text id="t1" x="10" y="290">imported</text>
  <circle id="c1" cx="50" cy="50" r="10"/>
  <g id="g1">
    <rect id="r2" x="0" y="0" width="10" height="10"/>
    <circle id="c2" cx="5" cy="5" r="2"/>
  </g>
  <ellipse id="e1" cx="1" cy="2" rx="3" ry="4"/>
</svg>`;
  const dir = process.cwd();
  const src = path.join(dir, '__t_other.svg');
  const dst = path.join(dir, '__t_out.svg');
  fs.writeFileSync(src, other);
  session(
    ['init 10 10', `read ${src}`, 'tree', 'save', `save ${dst}`],
    [
      'canvas 10x10 created',
      `warning: assigned id rect1 to unnamed <rect>\nread ${src} (7 elements)`,
      'svg (400x300)\n├── rect#rect1 x=0 y=0 w=400 h=300 fill=#ffffff\n├── text#t1    (10,290) "imported"\n├── circle#c1  cx=50 cy=50 r=10\n├── g#g1\n│   ├── rect#r2   x=0 y=0 w=10 h=10\n│   └── circle#c2 cx=5 cy=5 r=2\n└── ellipse#e1 cx=1 cy=2 rx=3 ry=4',
      `saved to ${src} (7 elements)`,
      `saved to ${dst} (7 elements)`,
    ],
    'roundtrip',
  );
  const reread = fs.readFileSync(dst, 'utf8');
  const ok = reread.includes('id="rect1"') && reread.includes('width="400"');
  if (ok) passed++;
  else {
    failed++;
    console.log(`FAIL roundtrip-serialize: ${reread}`);
  }
  fs.unlinkSync(src);
  fs.unlinkSync(dst);
}

// ---- canvas ----
session(
  ['init', 'canvas', 'canvas 400 300', 'canvas'],
  ['canvas 800x600 created', 'canvas 800x600', 'canvas resized to 400x300', 'canvas 400x300'],
  'canvas',
);

// 清理测试产物
for (const f of ['demo.svg', 'ok.svg']) {
  const p = path.join(process.cwd(), f);
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
