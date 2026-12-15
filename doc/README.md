# SVG 编辑器（CLI）架构与过程文档

Lab1 Phase 1：用 TypeScript + 面向对象实现一个 SVG 编辑器 CLI，重点考察与 AI 协作完成"架构良好、恰当使用设计模式"的应用。

- 运行：`npm run cli`（提示符 `svg>`）
- 测试：`npm test`
- 技术栈：TypeScript 5.9 + Node.js（CommonJS），无运行时第三方依赖

---

## 一、架构方案

### 1. 模块划分

代码分模块（目录）组织，**一类一文件、文件名 = 类名**：

| 模块（目录） | 职责 | 关键类型 |
|---|---|---|
| `src/model/` | SVG 文档领域模型：图形抽象、容器与叶子、层级关系、唯一 id、多态序列化、Composite 统一操作 | `Shape`（抽象）、`Container`、`Rect`/`Circle`/`Ellipse`/`Line`/`Text`、`SvgDocument` |
| `src/factory/` | 图形工厂：类型名 → 类（唯一按名分派之一） | `ShapeFactory` |
| `src/command/` | 命令抽象与实现、撤销/重做历史、执行上下文 | `Command`（接口）、9 个编辑命令类、`History`、`Context` |
| `src/dispatch/` | 命令分发：命令名 → 实现（唯一按名分派之二） | `CommandDispatcher` |
| `src/io/` | SVG 解析（read）与文件读写 | `SvgParser`、`FileIo` |
| `src/render/` | tree / show 的文本渲染（纯函数） | `renderTree`、`renderShow` |
| `src/cli/` | REPL 交互与输入分词 | `Repl`、`Tokenizer` |
| `src/util/` | 通用工具：错误类型、数字/XML 格式化 | `CliError`、`fmt`/`toNum`/`escapeXml` |
| `src/main.ts` | 入口，装配并启动 REPL | — |

**组件图（PlantUML）**：

```plantuml
@startuml
package "cli" {
  [Repl] as repl
  [Tokenizer] as tok
}
package "dispatch" {
  [CommandDispatcher] as dispatcher
}
package "command" {
  [Command 接口] as cmd
  [编辑命令类们] as edits
  [History] as history
  [Context] as context
}
package "render" {
  [renderTree / renderShow] as render
}
package "io" {
  [SvgParser] as parser
  [FileIo] as fileio
}
package "factory" {
  [ShapeFactory] as fac
}
package "model" {
  [Shape] as shape
  [Container] as cont
  [Rect/Circle/Ellipse/Line/Text] as leaf
  [SvgDocument] as doc
}

repl --> tok
repl --> dispatcher
dispatcher --> cmd
dispatcher --> render
dispatcher --> parser
dispatcher --> fileio
dispatcher --> doc
edits --> shape
edits --> fac
edits --> context
history --> cmd
parser --> fac
fac --> leaf
doc --> cont
cont --> shape
@enduml
```

### 2. 设计模式的选择与落地

| 模式 | 解决什么 | 代码落地 |
|---|---|---|
| **Command（必选）** | 把操作对象化，统一执行入口，支撑 undo/redo 与未来多通道（CLI/agent/鼠标） | `Command` 接口 `execute()/undo()`；每个编辑命令一个类（`CreateCommand`/`MoveCommand`/`SetCommand`/`GroupCommand`…）；`History` 用双栈管理 undo/redo；显示类跳过、文档类执行后禁止 |
| **Composite** | 容器与叶子统一操作，`move/scale/set/delete` 对 `<g>` 与叶子一视同仁 | `Shape` 是 Component，`Container` 是 Composite，叶子是 Leaf；`translate/scaleBy` 在 `Container` 中递归子节点 |
| **Factory（图形工厂）** | 类型名 → 类的唯一分派点，为插件化留缝 | `ShapeFactory.create(type, id, params)`；`create` 命令与 `read` 解析共用 |
| **模板方法（辅助）** | 各命令"解析→校验→执行→回显"结构一致 | 每个命令类的 `static parse()` + `execute()`/`undo()` 成对 |

**关于"按名字分派"**：全系统只允许两处按名字分派——

1. **命令分发**（`CommandDispatcher` 的 `switch(name)`）；
2. **图形工厂**（`ShapeFactory` 的 `switch(type)`）。

其余逻辑（序列化、递归操作、属性语义）一律走**多态**：`Shape.toSVG()` 由各子类实现，解析时"标签名 → 类"收敛进工厂，没有散落的 `switch(tag)`。这两处在架构上标注为**待重构**（插件化阶段改为注册表，新增类型/命令零改动内核）。

### 3. 依赖方向规则

**规则：依赖只允许自外层指向内层，内层绝不反向 import 外层。**

```
main → cli → dispatch → (command, io, render, model)
                    command → (model, factory)
                    io → (model, factory)
                    render → model
                    factory → model
                    model → util（仅 errors/format，无业务依赖）
                    util/errors、util/format → （无依赖）
```

| 模块 | 可以依赖 | 禁止依赖 |
|---|---|---|
| `model` | `util`（仅 errors/format） | 任何其它业务模块 |
| `factory` | `model` | `command`/`io`/`dispatch`/`cli` |
| `command` | `model`、`factory` | `io`/`dispatch`/`cli`/`render`（命令对象不关心输入输出通道） |
| `io` | `model`、`factory` | `command`/`cli` |
| `render` | `model` | `command`/`io`/`cli` |
| `dispatch` | `command`、`io`、`render`、`model`（应用协调层） | —（仅作装配与调度） |
| `cli` | `dispatch`、`command`（Context） | —（最外层） |

**理由**：`model` 是纯领域，零业务依赖才能被测试、复用与插件化；`command` 只依赖 `model/factory`，从而"同一批命令"可复用于 CLI、agent、鼠标三种通道；`factory` 是类型扩展点，只依赖抽象 `Shape`。**违反上述规则的依赖即待处理项**（本次实现中未出现，见一致性自查）。

### 4. 变化点假设

| 未来可能变化 | 判断 | 预留了什么 / 为何不留 |
|---|---|---|
| 新增图形类型（如 `box` 插件） | 高 | `factory` + `Shape` 抽象是插槽；`Container.dataKind` 已预留复合图形标记，`ungroup` 据此拒绝；新类型零改动内核 |
| 新增命令 | 高 | `Command` 接口 + `CommandDispatcher` 注册，加命令只需实现类 + 一个 case |
| 输入通道变化（CLI → agent/鼠标） | 中 | 操作统一走 `Command`，UI 只负责"解析输入 → 构造命令对象" |
| 持久化格式变化 | 中 | `io/SvgParser` 与模型解耦；序列化走多态 `toSVG()` |
| `set` 属性白名单变化 | 中 | 白名单集中在各图形类的 `setAttr`，非散落于命令 |
| 结构路径寻址（`/canvas/g1/rect[2]`） | 低（题目明确不要求） | 暂不实现，id 定位已覆盖本阶段 |

---

## 二、过程记录

本阶段全程与 AI（Codex 智能体）协作，先由 AI 梳理需求 → 产出 `plan.md`/`design.md` → 按里程碑 M0–M7 分步实现并逐里程碑提交。关键、有代表性的迭代如下：

1. **工具链版本兼容（M0）**：首次 `npm install` 拿到 `typescript@7` + `@types/node@26`，编译报 `moduleResolution=node10 has been removed`、随后 `Cannot find name 'fs'`。确认这两对"过新"版本组合不兼容后，**降级为 `typescript@5` + `@types/node@22` 并把 `moduleResolution` 设为 `node16`**，编译恢复。

2. **`set` 撤销需要旧值（M3）**：初版 `setAttr` 返回 `void`，实现 `SetCommand.undo` 时发现需要恢复旧值。改为 **`setAttr` 返回旧值（`string | null`，null 表示此前未设置）**，并加 `clearAttr` 处理"撤销到未设置"。

3. **错误优先级 bug（M3）**：`set c1 bogus x` 报的是 `invalid number: x` 而非 `unknown attribute: bogus`。原因是 `toNum(value)` 在属性名校验之前执行。**把 `toNum` 移入各 `case`**，先校验属性名、再解析值，测试后输出正确。

4. **`group` 的索引漂移（M4）**：把成员从各自父容器摘出再插入新容器时，首成员在原父容器的下标会因"排在它前面的成员被摘出"而漂移。解决：**在摘出前记录每个成员的 `{parent, index}`**，插入新容器时按"前面被摘出的成员数"修正下标；undo 时按 index 升序逐个复位。

5. **tree 对齐规则（M6）**：题目示例的 tree 列对齐是手工排版、且两处示例互相不一致（§5.1 与 §6.1 间距不同）。采用**确定性的规则：按兄弟节点最长 `kind#id` 补空格 + 1 空格**，使 §6.1 的输出与示例逐字符一致、§5.1 结构一致仅间距归一化。

6. **依赖层次收尾（M7）**：初版把 `isDescendant` 放在 `util/relations`，导致 `util` 反向依赖 `model`。重构为 **`Shape.isAncestorOf(node)` 方法**，删除 `util/relations`，使 `model` 保持最内层、依赖方向干净。

以上问题均由"跑测试 / 比对题目 transcript"暴露，再回到代码确认并纠正。

---

## 三、一致性自查

1. **模块划分**：实际目录与方案基本一致（`model/factory/command/dispatch/io/cli` 全部落地）。相较初始方案新增两个模块——`render/`（tree/show 渲染，从 `dispatch` 拆出的纯函数层）与 `util/`（`errors`/`format` 共享工具），均已在架构方案中记入，不构成偏差。原方案的 `io/SvgSerializer` 未单独成类：序列化由 `model` 层各图形的多态 `toSVG()` 承担，`io` 只保留 `SvgParser` 与 `FileIo`（已在方案中说明）。

2. **依赖方向**：抽查代码 `import` 关系——`model` 只 `import util/errors、util/format`；`command` 只依赖 `model`/`factory`/`util`；`io`/`render` 只依赖 `model`/`util`；`cli` 依赖 `dispatch`；`dispatch` 作为协调层依赖 `command`/`io`/`render`/`model`。**未发现内层反向 import 外层**，与架构方案一致。

---

## 四、质量保证手段

1. **典型会话回归（最有力）**：把题目 §6 / §6.1 的完整 transcript 固化为自动测试（`src/test/run.ts`），逐条命令比对输出，含 tree 结构、`in` 子句、容器 move 反馈、undo/redo、错误信息。
2. **错误分支全覆盖**：§4.2 的每条错误约定（id 重复/不存在、容器不存在/非容器、未知类型、descendant 冲突、顶层 ungroup、scale 非正、文件不可读写、未 init 先执行命令等）至少一个用例。
3. **边界与 round-trip**：undo 到空栈、IO 锁（save 后 undo 禁止）、`read → tree → save → 再 read` 的往返一致性（元素数、`id="rect1"` 自动补全、尺寸保留）。
4. **代码规范**：一类一文件、字段封装、无散落 `switch(tag)`（仅允许的命令分发与图形工厂两处）、严格类型（`tsc --strict` 通过）。
5. **结果**：`npm test` → **59 passed, 0 failed**；`npm run cli` 可交互运行，`read`/`save` 产物可在浏览器直接打开（见题目 §0.1 渲染预览）。
