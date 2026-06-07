# Trip Cost Splitter

Trip Cost Splitter 是一个零构建、无依赖、离线可用的旅行预算与分账 PWA。它面向朋友旅行、家庭旅行和小团队出行：打开页面就能记录成员、每日预算、住宿、交通、餐饮、门票等支出，并自动给出谁该向谁转账。

## 特性

- 第一屏就是可用工具，无登录、无服务端。
- 支持旅行名称、本位币、总预算、每日预算、出行日期和天数。
- 支持成员管理、付款人、参与人和备注。
- 支持住宿、交通、餐饮、门票、其它分类。
- 支持 CNY、USD、EUR、JPY、HKD、GBP、AUD、CAD、SGD、THB 的离线汇率折算。
- 自动计算总支出、预算剩余、日均支出、人均成本和分类汇总。
- 自动生成结算建议，尽量减少转账次数。
- 使用 `localStorage` 本地保存，数据留在用户设备上。
- 支持 JSON 导入导出，适合备份或同行共享。
- 支持打印旅行清单和结算摘要。
- 支持 PWA 安装和 Service Worker 离线缓存。
- 测试覆盖分账算法、预算汇总、导入导出和 PWA hooks。

## 快速开始

这个项目没有构建步骤。直接用浏览器打开 `index.html` 即可使用。

也可以启动一个本地静态服务：

```bash
npm start
```

然后访问：

```text
http://localhost:4173
```

## 运行测试

```bash
npm test
```

如果在 Windows PowerShell 中遇到执行策略限制，可以直接运行：

```bash
node --test tests/smoke.test.js
```

## 使用方式

1. 在顶部设置旅行名称、本位币、总预算、每日预算和天数。
2. 在成员区域添加同行人。
3. 在新增项目区域录入支出，选择分类、金额、货币、付款人和参与人。
4. 查看预算摘要、支出明细、分类汇总和结算建议。
5. 用导出按钮备份 JSON，用导入按钮恢复或合并到另一台设备。
6. 出发前或结算时使用打印按钮生成纸面清单。

## 分账规则

每一笔支出会先按当前汇率折算到本位币，再平均分摊给该笔支出的参与人。付款人的余额计算为：

```text
余额 = 已付款总额 - 应分摊总额
```

余额为正的人应收款，余额为负的人应付款。结算建议会把付款人和收款人按金额配对，生成尽量少的转账记录。

## 数据和隐私

Trip Cost Splitter 不上传数据。旅行数据默认保存在浏览器 `localStorage` 中。导出的 JSON 文件包含成员、支出、预算、清单和离线汇率，请自行妥善保管。

## 项目结构

```text
.
├── index.html
├── styles.css
├── app.js
├── state.js
├── manifest.webmanifest
├── sw.js
├── icons/
│   └── icon.svg
├── tests/
│   └── smoke.test.js
├── .github/workflows/ci.yml
├── package.json
├── README.md
├── LICENSE
├── CHANGELOG.md
├── CONTRIBUTING.md
├── .gitignore
└── .gitattributes
```

## 发布建议

可以把整个目录部署到任意静态网站托管服务。由于 Service Worker 需要安全上下文，线上建议使用 HTTPS。本项目不包含发布脚本，也不会读取或使用任何 GitHub token。

## English

Trip Cost Splitter is a zero-build, dependency-free, offline-first travel budget and expense splitting PWA. It is designed for friend trips, family trips, and small group travel.

### Features

- Usable budgeting tool on the first screen.
- Members, total budget, daily budget, trip dates, and trip length.
- Lodging, transport, food, ticket, and other expense categories.
- Payer and participant selection per expense.
- Offline currency conversion with editable source data in `state.js`.
- Budget summary, category totals, per-person average, and settlement suggestions.
- Local-only persistence through `localStorage`.
- JSON import and export for backup and sharing.
- Printable checklist and settlement summary.
- PWA manifest and Service Worker offline cache.
- Node tests for splitting, budget summaries, import/export, and PWA hooks.

### Development

No build is required. Open `index.html` directly, or run:

```bash
npm start
```

Run tests:

```bash
npm test
```

### License

MIT
