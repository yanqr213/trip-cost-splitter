# Contributing

感谢你想改进 Trip Cost Splitter。本项目刻意保持零构建、无依赖，所以贡献时请优先使用浏览器原生能力和 Node 内置测试工具。

## 开发流程

1. Fork 或复制项目到本地。
2. 直接编辑 `index.html`、`styles.css`、`app.js`、`state.js`。
3. 运行测试：

```bash
npm test
```

如果 PowerShell 的执行策略阻止 `npm`，可以直接运行：

```bash
node --test tests/smoke.test.js
```

## 代码约定

- 不引入构建步骤。
- 不引入运行时依赖。
- 可测试的业务逻辑放在 `state.js`。
- UI 变更需要保持第一屏可直接使用。
- 新增分账或预算行为时，请同步添加测试。

## Issue 和 Pull Request

- 描述真实使用场景：朋友旅行、家庭旅行、多人付款、多货币等。
- 对可视化修改附上截图。
- 对数据结构修改说明是否兼容旧导出文件。
