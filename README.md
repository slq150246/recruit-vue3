# 真聘 · AI 招聘平台 — 前端

> 一个面向真实招聘场景的 PC Web 前端：岗位搜索、简历投递、即时沟通、面试安排、人才库推荐、企业团队和平台治理都在同一套角色化工作台中完成。

前端位于 `frontend/`，技术栈为 Vue 3 + JavaScript + Vite + Element Plus + Pinia + Vue Router + Axios。

当前开发地址：

```text
http://127.0.0.1:5173
```

后端通过 Vite 的 `/api` 代理访问，默认代理到：

```text
http://localhost:8080
```

后端地址：[recruit-springboot3](https://github.com/slq150246/recruit-springboot)

---

## 一、核心体验

### 求职者

- 岗位搜索与推荐
- 岗位详情、收藏、投递
- 在线简历多版本
- 附件简历上传与 AI 解析
- 求职偏好
- 我的投递、撤回、重新投递
- 消息沟通
- 面试确认、拒绝、改期
- 举报岗位
- 我的举报、收藏、通知、账号安全

### 招聘者

- 企业资料与认证
- 招聘团队管理
- 岗位发布、编辑、暂停、发布、续期、关闭、删除
- 岗位投递管理
- 候选人人才库
- 候选人搜索、匹配度、收藏、标签、备注、邀请
- 批量邀请
- 面试安排
- 消息沟通
- 企业处罚与申诉

### 平台管理员 / 审核员

- 平台仪表盘
- 企业认证审核
- AI JD 检查复核
- 举报审核
- 申诉处理
- 处罚记录
- 岗位/行业字典
- 平台账号和审核员权限
- 审计日志
- 搜索索引重建和数据清理

---

## 二、技术栈

| 层 | 实现 |
|---|---|
| 框架 | Vue 3 |
| 语言 | JavaScript |
| 构建 | Vite 6 |
| UI | Element Plus |
| 图标 | `@element-plus/icons-vue` |
| 路由 | Vue Router 4 |
| 状态 | Pinia |
| 请求 | Axios |
| 布局 | 自定义 AppLayout |
| 样式 | CSS + CSS 变量 + 组件局部样式 |
| 测试辅助 | Playwright Core（本地验证脚本） |

项目没有使用 TypeScript，统一使用 JavaScript。

---

## 三、架构总览

```text
┌─────────────────────────────────────────┐
│               浏览器 / PC                 │
│                                         │
│  Vue Router 4                            │
│     │                                    │
│     ▼                                    │
│  AppLayout（Header + 导航 + 通知）        │
│     │                                    │
│     ▼                                    │
│  页面 Views（按角色/业务拆分）             │
│     │                                    │
│     ├── 页面局部状态 ref/reactive          │
│     ├── Pinia stores                     │
│     ├── 公共组件                         │
│     └── utils                            │
│           │                              │
│           ▼                              │
│  api/index.js → api/http.js → /api       │
└───────────────────┬─────────────────────┘
                    │ Vite 代理
                    ▼
             Spring Boot 后端
```

前端采用**页面按业务拆分 + 公共 API/状态层**的结构，不做复杂的前端微服务或路由级模块联邦。

---

## 四、目录结构

```text
frontend/
├─ package.json
├─ vite.config.js
├─ index.html
├─ README.md
└─ src/
   ├─ main.js               应用入口
   ├─ App.vue               根组件
   ├─ style.css             全局样式
   ├─ api/
   │  ├─ index.js           业务 API 封装
   │  └─ http.js            Axios 实例和拦截器
   ├─ router/
   │  └─ index.js           路由表与角色守卫
   ├─ stores/
   │  ├─ auth.js            登录状态
   │  └─ dictionary.js      岗位/行业字典
   ├─ components/
   │  ├─ AppLayout.vue      全局布局和 Header
   │  ├─ AuthShell.vue      认证页外壳
   │  ├─ CitySelect.vue     城市分组下拉
   │  ├─ CompanyLogo.vue    企业 Logo
   │  ├─ JdCheckReport.vue  JD 审核报告
   │  ├─ ReportAiReport.vue 举报 AI 报告
   │  ├─ ResumeDocumentCard.vue 结构化简历卡片
   │  └─ SmsCodeButton.vue  验证码发送按钮
   ├─ views/
   │  ├─ 公共页面
   │  ├─ 求职者页面
   │  ├─ 招聘者页面
   │  └─ 管理后台
   └─ utils/
      ├─ chinaCities.js     中国城市分组数据
      └─ labels.js          状态/标签/薪资/时间格式化
```

当前前端源码约：

```text
30 个 Vue 页面/组件
8 个 JS 模块
1 个全局 CSS
```

---

## 五、路由设计

路由配置位于：

```text
frontend/src/router/index.js
```

守卫逻辑：

- 公共路由允许匿名访问
- 需要登录的路由统一跳转到 `/login`
- 已登录用户访问 `/login` 或 `/register` 会跳回角色首页
- 路由 `meta.roles` 进行角色限制
- 角色不匹配时跳转 `roleHome`

角色首页：

| 角色 | 首页 |
|---|---|
| 求职者 | `/jobs` |
| 招聘者 | `/recruiter` |
| 管理员 | `/admin` |
| 审核员 | `/admin` |

### 公共页面

```text
/login
/register
/forgot-password
/jobs
/jobs/:id
/terms
/privacy
```

### 求职者页面

```text
/profile        基础资料
/preferences    求职偏好
/resume         在线简历
/applications   我的投递
/favorites      我的收藏
/reports        我的举报
```

### 招聘者页面

```text
/recruiter                    招聘工作台
/recruiter/company            企业资料和招聘团队
/recruiter/candidates         人才库
/recruiter/jobs/new           发布岗位
/recruiter/jobs/:id/edit      编辑岗位
/recruiter/jobs/:id/view      岗位只读查看
```

### 双方共用

```text
/messages       消息
/interviews     面试
/notifications  通知
/account        账号安全
```

### 后台

```text
/admin          平台管理后台（管理员、审核员）
```

---

## 六、页面说明

### 1. 认证页面

#### LoginView.vue

- 手机号和密码登录
- 登录后将 token 和用户信息写入 Pinia/localStorage
- 根据角色进入首页
- 表单校验和错误提示

#### RegisterView.vue

- 求职者注册
- 招聘者注册
- 企业管理员：创建公司
- 招聘 HR：填写企业邀请码加入公司
- 短信验证码
- 协议和隐私政策同意

#### ForgotPasswordView.vue

- 发送短信验证码
- 重置密码

### 2. `JobsView.vue`

求职者/访客的岗位搜索主页。

结构：

```text
顶部搜索与筛选
  ├─ 关键词
  ├─ 城市多选
  ├─ 行业
  ├─ 标准岗位
  ├─ 薪资
  ├─ 用工形式
  ├─ 近期活跃
  ├─ 工作方式
  ├─ 企业类型
  ├─ 企业认证
  └─ 清空条件

下方主体
  ├─ 左侧岗位无限列表
  └─ 右侧默认第一个岗位详情
```

行为：

- 每页 15 个岗位
- 左侧列表滚动到底部自动加载下一页
- 右侧详情复用 `JobDetailView`
- 支持“推荐优先 / 最新发布”
- 求职者登录后把已保存的求职偏好作为初始筛选默认值
- “清空条件”会清空所有筛选并重新查询全部岗位
- AI 匹配暂停期间，页面说明“当前使用规则评分”
- 岗位详情右侧和左侧选中项联动

### 3. `JobDetailView.vue`

岗位详情页面，同时支持候选人和招聘者只读查看。

候选人可看到：

- 岗位基本信息
- 薪资、城市、经验、学历
- 技能标签
- 岗位描述、职责、要求
- 企业信息
- 企业认证状态
- 活跃度
- 匹配分和匹配理由
- 投递、收藏、举报
- 投递简历版本选择
- 已投递状态
- 风险提示

招聘者通过 `/recruiter/jobs/:id/view` 复用时：

- 隐藏投递、收藏、举报
- 显示“返回工作台”
- 显示岗位当前生命周期状态提示

### 4. `RecruiterCandidatesView.vue`

人才库页面。

功能：

- 选择推荐岗位
- 关键词、城市、技能、最低学历、最高/最低年限筛选
- 只看收藏
- 匹配度优先 / 最近活跃
- 匹配分和匹配理由
- 候选人卡片
- 收藏
- 标签、备注
- 单候选人邀请
- 批量邀请
- 候选人详情抽屉
- 无限滚动

当前规则：

- 推荐岗位默认会把岗位城市和岗位最低学历同步到筛选条件
- 岗位城市为空时清空城市筛选
- 岗位学历为“不限”时清空学历筛选
- 学历筛选是按最低学历比较，不是精确相等
- 人才库每页 12 人
- 超过 30 天未活跃的候选人不进入列表
- 岗位核心相关性不匹配的候选人不展示
- 详情抽屉宽度为 780px，基本信息两列布局，长文本允许换行
- AI 匹配暂停，页面显示“当前使用规则评分（AI 匹配已暂停）”

### 5. `MessagesView.vue`

求职者与招聘者的会话页面。

能力：

- 左侧会话列表
- 右侧当前会话
- 文本消息
- 在线简历卡片展示（投递成功后自动生成的在线简历消息）
- 附件简历卡片
- 招聘者索取附件简历
- 候选人发送附件简历
- 消息页主动点击“发送简历”时只发送附件简历，不再提供“发送在线简历”入口
- 新建面试时可直接从会话发起
- 消息未读/已读
- 消息页每 6 秒轮询一次
- 头部通知每 30 秒轮询一次

### 6. `ResumeView.vue`

在线简历页面。

能力：

- 多份在线简历版本
- 新增、重命名、设为默认、删除
- 上传附件
- 选择附件
- AI 解析
- 结构化教育、工作、项目、证书
- 简历预览
- 完整度
- 解析后的城市、学历归一化
- 默认版本与资料同步

AI 解析支持：

- 文本
- PDF 文本
- PDF 图片/扫描件
- DOCX
- 图片

当前视觉解析依赖本地 Ollama 视觉模型。

### 7. `ProfileView.vue`

候选人基础资料：

- 姓名
- 城市
- 学历
- 专业
- 工作年限
- 当前职位
- 当前公司
- 求职意向
- 技能标签
- 简历可见性
- AI 授权和搜索授权

城市使用城市下拉，学历使用系统受控学历。

### 8. `PreferencesView.vue`

求职偏好：

- 期望岗位
- 期望行业
- 期望城市
- 期望薪资
- 工作方式
- 是否接受外包、派遣、猎头
- 排除企业

### 9. `ApplicationsView.vue`

我的投递：

- 投递岗位
- 状态
- 投递时间
- 招聘者处理时间
- 查看岗位
- 撤回
- 已撤回岗位的重新投递

### 10. `InterviewsView.vue`

面试列表：

- 候选人确认、拒绝
- 候选人申请改期
- 招聘者创建面试
- 招聘者修改面试
- 招聘者处理改期
- 面试状态展示

### 11. `RecruiterView.vue`

招聘工作台：

- 岗位管理
- 岗位分页无限滚动
- 投递管理
- 投递状态流转
- 面试创建
- 处罚和申诉
- 企业工作台统计

岗位管理：

- 仅草稿/未通过可编辑
- 其他状态走“查看岗位”
- 已暂停岗位只能“启用招聘”
- 发布、暂停、续期、关闭、复制、删除
- 岗位负责人和协同人权限

### 12. `RecruiterJobNewView.vue`

岗位发布/编辑表单：

- 标题
- 标准岗位
- 行业
- 岗位描述
- 岗位职责
- 任职要求
- 技能
- 薪资
- 招聘人数
- 学历
- 经验
- 工作方式
- 用工形式
- 签约主体
- 城市、地址
- 福利
- 发布/保存草稿
- 岗位成员

### 13. `AdminView.vue`

平台管理后台，按权限模块展示：

- 仪表盘
- 企业认证
- AI JD 检查复核
- 举报审核
- 申诉
- 处罚记录
- 平台账号
- 审核员权限
- 字典管理
- 审计日志
- 搜索索引重建
- 数据清理

审核员只能看到被授权的模块。

### 14. 其他页面

- `CompanyView.vue`：企业资料、认证、营业执照 OCR、招聘团队
- `FavoritesView.vue`：收藏岗位
- `ReportsView.vue`：我的举报
- `NotificationsView.vue`：站内通知
- `AccountView.vue`：改密、注销、导出
- `LegalView.vue`：协议/隐私政策

---

## 七、公共组件

| 组件 | 作用 |
|---|---|
| `AppLayout.vue` | Header、导航、通知、认证状态、用户菜单 |
| `AuthShell.vue` | 登录/注册/忘记密码共用外壳 |
| `CitySelect.vue` | 按省份分组的城市下拉 |
| `CompanyLogo.vue` | 企业 Logo 展示 |
| `JdCheckReport.vue` | JD AI 审核报告 |
| `ReportAiReport.vue` | 举报 AI 分析报告 |
| `ResumeDocumentCard.vue` | 结构化简历展示 |
| `SmsCodeButton.vue` | 短信验证码发送和倒计时 |

### AppLayout

当前 Header 包含：

- 品牌
- 角色导航
- 通知未读
- 企业认证状态
- 用户信息
- 退出

导航直接放在 Header 中，不再有单独的顶部导航行。

未读通知每 30 秒刷新一次，并通过自定义事件在本地立即更新。

---

## 八、状态管理

### 1. `stores/auth.js`

保存：

- JWT token
- 用户信息
- 角色
- 当前登录状态

持久化位置：

```text
localStorage['recruit_token']
localStorage['recruit_user']
```

主要动作：

- `login`
- `fetchMe`
- `logout`
- `setSession`

### 2. `stores/dictionary.js`

保存：

- 岗位名称
- 行业
- 其他基础选项
- 加载状态

供发布岗位、求职偏好、筛选等页面复用。

### 3. 页面局部状态

大多数页面状态使用 `ref`、`reactive`、`computed`，没有全局化：

- 筛选条件
- 加载状态
- 弹窗
- 表单数据
- 当前选中项
- 分页游标

这样页面之间互不干扰。

---

## 九、API 层

### `api/http.js`

- Axios 基础地址：`/api`
- 请求超时：60 秒
- 请求拦截器：自动添加 `Authorization: Bearer token`
- 响应拦截器：
  - 解包 `{code,message,data}`
  - 业务失败抛出错误
  - 401 清理登录信息并跳转登录
  - blob 响应直接返回数据

### `api/index.js`

按领域导出接口：

```text
认证与账号
岗位
求职者资料与简历
求职偏好
投递、收藏、反馈
文件
举报
会话与消息
面试
招聘者企业、团队、认证
招聘者岗位
招聘者人才库
后台管理
通知
```

每个接口在源码中都有对应的 `// 方法说明`，包含 HTTP 方法、路径和用途。

---

## 十、用户流程

### 1. 求职者投递

```text
/jobs
  → 选择岗位
  → 查看匹配、企业、活跃度
  → 打开投递弹窗
  → 选择简历版本
  → 投递
  → 后端创建申请和会话
  → 自动发送问候语
  → 自动发送在线简历
```

### 2. 候选人撤回后重新投递

```text
/applications
  → 撤回
  → 状态变为已撤回
  → 聊天记录保留
  → 点击重新投递
  → 进入岗位详情
  → 再次投递
```

### 3. 招聘者邀请候选人

```text
/recruiter/candidates
  → 选择岗位
  → 查看候选人
  → 收藏 / 打标签 / 备注
  → 邀请
  → 选择岗位、填写消息
  → 发送邀请
  → 进入 /messages 继续聊天
```

### 4. 消息流程

```text
/messages
  → 选择会话
  → 文本消息
  → 在线简历卡片
  → 附件简历卡片
  → 索取简历
  → 约面
  → 轮询刷新
```

### 5. 招聘者发布岗位

```text
/recruiter/jobs/new
  → 填写岗位
  → 保存草稿
  → 发布
  → 规则审核 + AI JD 审核
  → 通过后写入 ES
  → 求职者可搜索到
```

### 6. 企业认证

```text
/recruiter/company
  → 填写企业资料
  → 上传营业执照
  → AI OCR
  → 提交认证
  → 低风险自动通过
  → 高风险转人工
```

### 7. 举报岗位

```text
/jobs/:id
  → 举报
  → 选择原因
  → 填写说明
  → 上传证据
  → 提交
  → 后端异步 AI 初审
```

---

## 十一、界面与交互特点

### 1. Header 一体化

- 品牌区
- 角色导航
- 通知铃铛和未读数
- 企业认证状态
- 用户头像、昵称、角色
- 退出

### 2. 列表优先

- 岗位搜索结果使用左侧列表 + 右侧详情
- 招聘者岗位管理使用表格
- 人才库使用卡片网格
- 人才库和岗位列表都支持无限滚动

### 3. 状态可读

- 招聘者岗位状态
- 投递状态
- 面试状态
- 审核状态
- 活跃度
- 匹配分和理由
- 企业认证状态
- AI 处理结果

### 4. 详情弹窗/抽屉

- 候选人详情抽屉
- 简历卡片
- JD 审核报告
- 举报 AI 报告

### 5. 加载与空状态

- 列表骨架屏
- 加载更多提示
- 空白岗位提示
- 人才库条件筛选无结果提示
- AI 匹配暂停提示
- 资料未完善提示

### 6. 视觉风格

- 浅色 Header
- 卡片化内容
- 紫色主品牌色
- Element Plus 组件
- 响应式栅格
- 桌面端优先

---

## 十二、启动和构建

### 1. 安装依赖

```bash
cd frontend
npm install
```

### 2. 开发启动

```bash
npm run dev
```

打开：

```text
http://127.0.0.1:5173
```

`vite.config.js` 中：

```text
host: 127.0.0.1
port: 5173
/api → http://localhost:8080
```

### 3. 生产构建

```bash
npm run build
```

构建产物：

```text
frontend/dist/
```

### 4. 预览

```bash
npm run preview
```

生产部署时，静态文件需要由 Nginx 或其他静态服务器提供，并把 `/api` 反向代理到后端。

---

## 十三、开发规则

### 推荐

- API 调用统一放在 `api/index.js`
- 页面交互状态放在页面内
- 登录态放入 `stores/auth.js`
- 基础字典放入 `stores/dictionary.js`
- 公共展示组件放入 `components`
- 状态文案统一使用 `utils/labels.js`
- 城市选择统一使用 `CitySelect`
- 投递、收藏、举报等操作统一做 loading 和错误提示
- 列表加载使用请求序号，避免旧请求覆盖新筛选结果
- 轮询逻辑在页面卸载时清理定时器

### 避免

- 避免在多个页面重复拼接后端接口
- 避免把敏感 token 写入日志
- 避免在组件内直接修改 Pinia 状态
- 避免无限滚动不处理重复请求
- 避免大数据列表一次性加载
- 避免在筛选条件变化时丢失当前选择

---

## 十四、当前状态与边界

### 当前前端已实现

- 五类角色页面
- 岗位搜索和无限滚动
- 岗位详情联动
- 求职者投递和重新投递
- 简历多版本和 AI 解析
- 人才库无限滚动
- 人才库城市/最低学历默认筛选
- 候选人标签、备注、收藏、邀请、批量邀请
- 会话、消息、简历发送、面试邀请
- 面试确认/拒绝/改期
- 举报和 AI 报告
- 管理后台和审核员权限
- 通知轮询
- 全局 Header 导航

### 当前限制

- 消息使用 6 秒轮询，不是 WebSocket
- 通知使用 30 秒轮询
- AI 匹配推荐暂停
- embedding/reranker 尚未接入
- 前端测试主要是本地接口和页面验证，尚未建立完整自动化测试体系
- 无 TypeScript
- 当前 PC Web 优先，没有专门移动端 App

### 后续可做

1. 消息页改为 SSE/WebSocket
2. 通知改为 WebSocket
3. 增加页面级自动化测试
4. 增加虚拟列表优化长会话
5. 建立前端组件库和统一设计 token
6. 等独立 GPU/API 预算后恢复 AI 推荐
7. 增加移动端自适应断点
8. 增加无障碍和键盘操作完善

---

## 十五、相关文档

- [项目总览](../README.md)
- [后端架构说明](../backend/README.md)
- [产品与机制设计](../docs/01-product-design.md)
- [AI 设计](../docs/02-ai-design.md)
- [系统架构](../docs/03-system-architecture.md)
- [数据模型](../docs/04-data-model.md)
- [API 设计](../docs/05-api-design.md)
- [PC 页面规范](../docs/07-pc-page-spec.md)
- [全流程测试报告](../docs/full-flow-test-report.md)

---

## 十六、一句话总结

> 前端不是简单的“表单 + 表格”，而是把岗位搜索、远程投递、即时沟通、人才推荐、企业团队、审核治理和 AI 辅助串成了一套完整的招聘工作台。
