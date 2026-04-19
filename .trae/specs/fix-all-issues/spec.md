# 哈基米简历项目全面修复 Spec

## Why
经过深度分析，项目存在 130+ 个问题，涉及代码质量、安全性、性能、用户体验、国际化、无障碍访问、运维等多个维度。这些问题严重影响产品的稳定性、可维护性和用户体验，必须系统性地进行修复。

## What Changes
修复以下类别的问题（排除 API Key 存储和硬编码问题）：

### 1. 致命问题修复
- 核心 AI 优化功能调用不存在的 API
- 历史记录类型与实际值不匹配
- 文件同步竞态条件
- ErrorBoundary 完全未使用
- 无隐私政策/用户协议
- AI 数据跨境传输未告知

### 2. 代码架构重构
- 拆分巨型组件（AIResumeGenerator.tsx 2700+ 行）
- 拆分肿胀 Store（useResumeStore.ts 960+ 行）
- 统一类型定义，消除重复
- 减少 `any` 类型滥用
- 添加核心业务逻辑测试

### 3. 并发与竞态修复
- 文件同步竞态条件
- 历史记录竞态条件
- 添加乐观锁机制
- 多标签页编辑冲突处理

### 4. 资源管理修复
- IndexedDB 连接管理
- Observer 正确清理
- 定时器泄漏修复
- 事件监听器清理

### 5. 错误处理与降级
- 添加 ErrorBoundary 覆盖
- 实现功能降级策略
- 优化错误提示

### 6. 缓存策略优化
- localStorage 使用优化
- 添加缓存失效机制
- 实现数据迁移方案
- 添加数据压缩

### 7. 安全隐患修复
- style 属性安全处理
- 文件上传内容验证
- JSON 解析深度限制
- 添加 CSRF 保护

### 8. 用户体验优化
- useEffect 依赖项修复
- 加载状态进度指示
- 空状态处理统一
- 删除操作二次确认
- 表单验证完善

### 9. API 设计统一
- 统一 API 返回格式
- 规范错误码
- 添加请求 Schema 验证

### 10. 国际化完善
- 消除硬编码字符串
- 完善翻译文件
- 添加 RTL 支持

### 11. 无障碍访问
- 添加 ARIA 属性
- 完善键盘导航
- 实现焦点管理

### 12. 日志与监控
- 实现日志系统
- 添加性能监控
- 集成错误追踪

### 13. 配置管理
- 环境变量管理
- 功能开关实现

### 14. 依赖管理
- 清理未使用依赖
- 添加安全漏洞检查

### 15. 构建与部署
- 构建优化
- 添加 CI/CD 配置
- 添加健康检查端点

### 16. 代码异味清理
- 消除魔法数字
- 拆分过长函数
- 减少嵌套深度
- 添加必要注释

### 17. 测试覆盖
- 核心功能单元测试
- API 集成测试
- E2E 测试

## Impact
- Affected code: 几乎所有源代码文件
- Affected systems: 前端组件、状态管理、API、构建配置、测试框架

---

## ADDED Requirements

### Requirement: 核心 AI 功能修复
系统应修复调用不存在 API 的问题，确保 AI 优化功能正常工作。

#### Scenario: AI 优化功能可用
- **WHEN** 用户调用 AI 优化功能
- **THEN** 系统正确调用有效的 API 端点
- **AND** 返回有效的优化结果

### Requirement: 历史记录类型一致性
系统应确保历史记录的类型定义与实际使用一致。

#### Scenario: 历史记录正常工作
- **WHEN** 用户编辑简历
- **THEN** 历史记录正确保存
- **AND** 撤销/重做功能正常工作

### Requirement: 文件同步竞态处理
系统应正确处理并发文件同步请求。

#### Scenario: 快速连续编辑
- **WHEN** 用户快速连续编辑简历
- **THEN** 文件同步按正确顺序执行
- **AND** 不会出现数据覆盖

### Requirement: ErrorBoundary 覆盖
系统应在关键组件外层添加错误边界。

#### Scenario: 组件错误处理
- **WHEN** 某个组件发生错误
- **THEN** 错误被 ErrorBoundary 捕获
- **AND** 显示友好的错误页面
- **AND** 其他组件继续正常工作

### Requirement: 隐私政策与用户协议
系统应提供隐私政策和用户协议页面。

#### Scenario: 用户查看协议
- **WHEN** 用户访问隐私政策页面
- **THEN** 显示完整的隐私政策内容
- **AND** 说明数据收集、使用、存储方式

### Requirement: 组件拆分
系统应将巨型组件拆分为职责单一的小组件。

#### Scenario: AIResumeGenerator 拆分
- **WHEN** 重构 AIResumeGenerator 组件
- **THEN** 拆分为文件上传、简历类型选择、问题收集、AI 生成、预览展示、版本管理等独立组件
- **AND** 每个组件不超过 300 行

### Requirement: Store 拆分
系统应将巨型 Store 拆分为领域 Store。

#### Scenario: ResumeStore 拆分
- **WHEN** 重构 useResumeStore
- **THEN** 拆分为 useBasicInfoStore、useEducationStore、useExperienceStore、useHistoryStore、useBackupStore
- **AND** 每个 Store 职责单一

### Requirement: 类型安全
系统应减少 `any` 类型使用，增强类型安全。

#### Scenario: 类型检查
- **WHEN** 编译项目
- **THEN** 无隐式 any 类型警告
- **AND** 所有类型定义完整

### Requirement: 测试覆盖
系统应有足够的测试覆盖率。

#### Scenario: 核心功能测试
- **WHEN** 运行测试
- **THEN** 核心业务逻辑测试覆盖率 >= 60%
- **AND** 所有测试通过

### Requirement: 资源正确释放
系统应正确管理资源生命周期。

#### Scenario: 组件卸载
- **WHEN** 组件卸载
- **THEN** 所有定时器被清除
- **AND** 所有事件监听器被移除
- **AND** 所有 Observer 被断开

### Requirement: 错误提示友好
系统应提供用户友好的错误提示。

#### Scenario: 错误发生
- **WHEN** 发生错误
- **THEN** 显示用户可理解的错误信息
- **AND** 提供解决建议
- **AND** 提供重试选项

### Requirement: 国际化完整
系统应支持完整的中英文切换。

#### Scenario: 语言切换
- **WHEN** 用户切换语言
- **THEN** 所有文本正确显示对应语言
- **AND** 无硬编码字符串

### Requirement: 无障碍访问
系统应支持基本的无障碍访问。

#### Scenario: 屏幕阅读器
- **WHEN** 用户使用屏幕阅读器
- **THEN** 所有交互元素有正确的 ARIA 标签
- **AND** 可以通过键盘完成所有操作

### Requirement: 构建优化
系统应优化构建产物。

#### Scenario: 生产构建
- **WHEN** 执行生产构建
- **THEN** JS 体积合理（< 500KB gzip）
- **AND** 首屏加载时间 < 3s
- **AND** 无构建警告

### Requirement: CI/CD 配置
系统应配置持续集成和部署。

#### Scenario: 代码提交
- **WHEN** 提交代码到仓库
- **THEN** 自动运行测试
- **AND** 自动运行 lint 检查
- **AND** 自动构建

### Requirement: 健康检查
系统应提供健康检查端点。

#### Scenario: 服务监控
- **WHEN** 访问 /health 端点
- **THEN** 返回服务状态
- **AND** 返回数据库连接状态
- **AND** 返回 AI 服务可用状态

---

## MODIFIED Requirements

### Requirement: 代码规范
所有代码应遵循统一的编码规范。

#### Scenario: 代码审查
- **WHEN** 提交代码
- **THEN** 通过 ESLint 检查
- **AND** 通过 TypeScript 类型检查
- **AND** 无魔法数字
- **AND** 函数长度 < 100 行

### Requirement: 文档完整
项目应有完整的技术文档。

#### Scenario: 新开发者上手
- **WHEN** 新开发者加入项目
- **THEN** 可以通过 README 了解项目
- **AND** 可以通过架构文档理解系统设计
- **AND** 可以通过 API 文档了解接口规范
