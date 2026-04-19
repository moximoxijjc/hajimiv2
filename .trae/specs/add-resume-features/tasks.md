# Tasks

## Task 1: 职位描述智能匹配功能
实现职位描述输入和智能匹配功能，让简历针对性优化。

- [x] SubTask 1.1: 在前端AIResumeGenerator.tsx添加职位描述输入框（textarea）
- [x] SubTask 1.2: 添加JD关键词提取显示区域
- [x] SubTask 1.3: 修改generate-resume.ts API接收jobDescription参数
- [x] SubTask 1.4: 修改analyze-resume-materials.ts API接收jobDescription参数
- [x] SubTask 1.5: 优化提示词，根据JD关键词优化简历内容
- [x] SubTask 1.6: 前端显示提取的关键词列表

## Task 2: 简历质量评分功能
实现简历生成后的质量评分和优化建议。

- [x] SubTask 2.1: 创建src/routes/api/score-resume.ts评分API
- [x] SubTask 2.2: 实现评分逻辑：完整性(30分)、专业性(40分)、匹配度(30分)
- [x] SubTask 2.3: 在generate-resume.ts中集成评分功能
- [x] SubTask 2.4: 前端显示评分结果和优化建议
- [x] SubTask 2.5: 添加评分可视化组件（进度条/雷达图）

## Task 3: Word格式导出功能
实现简历导出为Word(.docx)格式。

- [x] SubTask 3.1: 安装docx库（pnpm add docx）
- [x] SubTask 3.2: 创建src/routes/api/export-resume.ts导出API
- [x] SubTask 3.3: 实现简历数据转Word文档逻辑
- [x] SubTask 3.4: 前端添加导出按钮和格式选择下拉菜单
- [x] SubTask 3.5: 实现文件下载功能

## Task 4: 智能问答提示功能
优化问答环节，提供回答提示和示例。

- [x] SubTask 4.1: 修改analyze-resume-materials.ts返回问题提示和示例
- [x] SubTask 4.2: 更新QuestionItem接口添加hint和example字段
- [x] SubTask 4.3: 前端QuestionCollector组件显示提示和示例
- [x] SubTask 4.4: 添加点击示例填入功能
- [x] SubTask 4.5: 按重要性排序问题，必填问题标记星号

## Task 5: 简历版本管理功能
实现简历版本保存和管理。

- [x] SubTask 5.1: 添加版本管理状态（versions数组、currentVersionIndex）
- [x] SubTask 5.2: 实现保存版本功能（弹窗输入版本名）
- [x] SubTask 5.3: 实现版本列表显示和切换
- [x] SubTask 5.4: 添加版本删除功能
- [x] SubTask 5.5: 限制最多10个版本，超出提示删除

## Task 6: 求职信一键生成功能
实现基于简历内容生成求职信。

- [x] SubTask 6.1: 创建src/routes/api/generate-cover-letter.ts API
- [x] SubTask 6.2: 实现求职信生成提示词
- [x] SubTask 6.3: 前端添加"生成求职信"按钮
- [x] SubTask 6.4: 创建求职信预览和编辑弹窗
- [x] SubTask 6.5: 支持求职信复制和导出

## Task 7: 关键信息高亮预览
优化预览组件，高亮显示关键信息。

- [x] SubTask 7.1: 技能关键词以彩色标签显示
- [x] SubTask 7.2: 量化数据（百分比、数字）加粗高亮
- [x] SubTask 7.3: 公司名称、职位名称突出显示
- [x] SubTask 7.4: 添加高亮样式CSS

## Task 8: 验证和测试
验证所有功能正常工作。

- [x] SubTask 8.1: 测试职位匹配功能
- [x] SubTask 8.2: 测试评分功能
- [x] SubTask 8.3: 测试Word导出功能
- [x] SubTask 8.4: 测试问答提示功能
- [x] SubTask 8.5: 测试版本管理功能
- [x] SubTask 8.6: 测试求职信生成功能
- [x] SubTask 8.7: 构建项目确保无错误

# Task Dependencies
- Task 2 依赖 Task 1（评分需要职位匹配）
- Task 6 依赖 Task 1（求职信需要职位信息）
- Task 8 依赖 Task 1-7（测试需要所有功能完成）
