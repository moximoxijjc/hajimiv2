# AI简历生成器功能增强 Spec

## Why
当前简历生成器功能单一，用户反馈简历质量差、缺少实用功能。根据用户需求和竞品分析，需要增加以下核心功能：职位匹配、质量评分、多格式导出、版本管理、求职信生成等，全面提升用户价值和产品竞争力。

## What Changes
- 新增职位描述智能匹配功能
- 新增简历质量评分和优化建议
- 新增一键导出Word/PDF格式
- 新增智能问答提示和示例
- 新增简历版本管理
- 新增求职信一键生成
- 新增关键信息高亮预览
- 优化简历预览显示和排版

## Impact
- Affected code: 
  - `src/routes/api/generate-resume.ts` - 简历生成API
  - `src/routes/api/analyze-resume-materials.ts` - 材料分析API
  - `src/app/app/dashboard/resumes/AIResumeGenerator.tsx` - 前端组件
  - `src/lib/server/resumeHelpers.ts` - 公共辅助函数
  - `src/lib/server/fileParser.ts` - 文件解析器
- 新增文件:
  - `src/routes/api/export-resume.ts` - 导出API
  - `src/routes/api/generate-cover-letter.ts` - 求职信生成API
  - `src/routes/api/score-resume.ts` - 简历评分API

---

## ADDED Requirements

### Requirement: 职位描述智能匹配
系统应允许用户输入目标职位描述(JD)，AI根据JD关键词优化简历内容。

#### Scenario: 用户输入职位描述
- **WHEN** 用户在"目标职位描述"输入框粘贴职位描述
- **THEN** AI提取JD中的关键词、技能要求、职责描述
- **AND** 生成的简历针对性突出相关技能和经历
- **AND** 调整简历内容顺序，优先展示与JD匹配的经历

#### Scenario: JD关键词高亮
- **WHEN** 用户输入职位描述后
- **THEN** 系统显示提取的关键词列表
- **AND** 用户可以确认或修改关键词

### Requirement: 简历质量评分
系统应在生成简历后提供质量评分和优化建议。

#### Scenario: 简历生成完成自动评分
- **WHEN** AI完成简历生成
- **THEN** 系统显示简历质量评分(0-100分)
- **AND** 显示各维度评分：完整性、专业性、匹配度
- **AND** 显示具体优化建议列表

#### Scenario: 评分维度说明
- **完整性(30分)**: 基本信息、教育、工作经历是否完整
- **专业性(40分)**: 描述是否专业、是否有量化成果
- **匹配度(30分)**: 与目标职位关键词匹配程度

### Requirement: Word格式导出
系统应支持将简历导出为Word(.docx)格式。

#### Scenario: 用户导出Word简历
- **WHEN** 用户点击"导出"按钮
- **THEN** 系统提供PDF和Word两种格式选项
- **AND** 用户选择Word格式后下载.docx文件
- **AND** Word文件保持专业排版格式

#### Scenario: 导出文件命名
- **WHEN** 用户导出简历
- **THEN** 文件名格式为"姓名-岗位-日期.docx"
- **AND** 如果没有姓名则使用"简历-日期.docx"

### Requirement: 智能问答提示
系统应在问答环节提供回答提示和示例。

#### Scenario: 显示问答提示
- **WHEN** AI向用户提问缺失信息
- **THEN** 每个问题下方显示"回答提示"
- **AND** 显示"示例回答"帮助用户理解
- **AND** 用户可以点击示例直接填入

#### Scenario: 问题分类显示
- **WHEN** 显示问题列表时
- **THEN** 按重要性排序：必填问题在前，可选问题在后
- **AND** 必填问题标记红色星号

### Requirement: 简历版本管理
系统应支持保存和管理多个简历版本。

#### Scenario: 保存简历版本
- **WHEN** 用户生成简历后点击"保存"
- **THEN** 系统提示输入版本名称
- **AND** 保存当前简历为新版本

#### Scenario: 切换简历版本
- **WHEN** 用户在版本列表中选择某版本
- **THEN** 加载该版本的简历内容
- **AND** 可以继续编辑或重新生成

#### Scenario: 版本数量限制
- **WHEN** 用户保存版本
- **THEN** 最多保存10个版本
- **AND** 超出限制时提示删除旧版本

### Requirement: 求职信一键生成
系统应支持基于简历内容生成求职信。

#### Scenario: 生成求职信
- **WHEN** 用户点击"生成求职信"按钮
- **THEN** AI根据简历内容和目标职位生成求职信
- **AND** 求职信包含：自我介绍、能力匹配、求职动机
- **AND** 用户可以编辑修改求职信内容

#### Scenario: 求职信导出
- **WHEN** 用户满意求职信内容
- **THEN** 可以复制或导出为Word格式

### Requirement: 关键信息高亮预览
系统应在预览时高亮显示关键信息。

#### Scenario: 预览高亮显示
- **WHEN** 用户预览简历
- **THEN** 技能关键词以彩色标签显示
- **AND** 量化数据(如百分比、数字)加粗高亮
- **AND** 公司名称、职位名称突出显示

---

## MODIFIED Requirements

### Requirement: 简历生成提示词优化
优化AI生成简历的提示词，提高生成质量。

#### Scenario: 生成专业简历
- **WHEN** AI生成简历
- **THEN** 使用STAR法则描述工作经历
- **AND** 每段经历包含3-5条具体描述
- **AND** 描述使用动词开头，包含量化成果

### Requirement: 前端预览组件优化
优化简历预览组件的显示效果。

#### Scenario: 预览显示优化
- **WHEN** 用户预览简历
- **THEN** 使用合理字体大小(至少12px)
- **AND** 清晰的视觉层次和间距
- **AND** 支持滚动查看完整内容
