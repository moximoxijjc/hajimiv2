'use client';

import { ScrollReveal, CountUp } from '@/components/animations/ScrollReveal';
import { Brain, Layers, Download, Shield, Sparkles, TrendingUp, Target, Award, Users, Globe } from 'lucide-react';
import { cn } from '@/lib/utils';

const features = [
  {
    icon: Brain,
    title: '智能内容优化',
    description: '运用先进的自然语言处理技术，深度分析简历内容结构，智能优化表达方式，让每一句话都更具说服力',
    gradient: 'from-orange-500/10 to-amber-500/10',
    highlight: 'NLP 驱动',
  },
  {
    icon: Layers,
    title: '专业模板系统',
    description: '由资深设计师精心打造的多行业模板库，覆盖互联网、金融、咨询等领域，每个细节都经过反复推敲',
    gradient: 'from-blue-500/10 to-cyan-500/10',
    highlight: '50+ 精品模板',
  },
  {
    icon: Download,
    title: '多格式导出',
    description: '支持 PDF、Word、Markdown 等主流格式导出，完美保留排版细节，确保在任何设备上都能呈现最佳效果',
    gradient: 'from-green-500/10 to-emerald-500/10',
    highlight: '无损转换',
  },
  {
    icon: Shield,
    title: '企业级安全',
    description: '采用端到端加密技术，数据完全本地存储，您的职业信息永远不会上传到第三方服务器',
    gradient: 'from-purple-500/10 to-violet-500/10',
    highlight: '零数据泄露',
  },
  {
    icon: Sparkles,
    title: '实时协作预览',
    description: '所见即所得的编辑体验，每一次修改都能即时呈现，支持多人协作，让简历打磨更加高效',
    gradient: 'from-pink-500/10 to-rose-500/10',
    highlight: '毫秒级响应',
  },
  {
    icon: TrendingUp,
    title: 'ATS 兼容优化',
    description: '深度优化简历的 ATS（申请人跟踪系统）兼容性，确保您的简历能够顺利通过企业筛选系统',
    gradient: 'from-yellow-500/10 to-orange-500/10',
    highlight: '98% 通过率',
  },
];

const stats = [
  { value: 50000, suffix: '+', label: '专业简历', desc: '已帮助用户创建' },
  { value: 98, suffix: '%', label: '满意度', desc: '用户好评率' },
  { value: 200, suffix: '+', label: '合作企业', desc: '来自全球顶尖' },
  { value: 4.9, suffix: '', label: '平均评分', desc: '满分 5.0', decimals: true },
];

const useCases = [
  {
    title: '技术岗位求职',
    description: '针对工程师、产品经理等技术岗位，突出技术栈、项目经验和量化成果',
    icon: Target,
    tags: ['工程师', '产品经理', '设计师'],
  },
  {
    title: '管理岗位晋升',
    description: '强调领导力、团队管理经验和战略思维，展现管理者的综合素质',
    icon: Award,
    tags: ['团队Leader', '部门总监', '高管'],
  },
  {
    title: '跨行业转型',
    description: '挖掘可迁移技能，重构职业叙事，帮助您在新领域建立专业形象',
    icon: TrendingUp,
    tags: ['职业转型', '行业切换'],
  },
  {
    title: '海外求职申请',
    description: '符合国际标准的简历格式，支持多语言，助力全球职业发展',
    icon: Globe,
    tags: ['外企申请', '海外机会'],
  },
];

const testimonials = [
  {
    quote: '这款工具帮助我成功拿到了三家大厂的 offer，AI 优化功能让我的简历脱颖而出。',
    author: '张先生',
    role: '高级前端工程师',
    company: '字节跳动',
  },
  {
    quote: '从产品经理转型到技术管理，简历优化建议非常专业，帮助我顺利完成了职业跃迁。',
    author: '李女士',
    role: '技术总监',
    company: '阿里巴巴',
  },
];

export function FeaturesSection() {
  return (
    <section className="py-28 md:py-40 bg-gradient-to-b from-background via-muted/5 to-background">
      <div className="container mx-auto px-4 md:px-6 max-w-7xl">
        <ScrollReveal>
          <div className="text-center mb-20">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/8 border border-primary/15 mb-6">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span className="text-xs font-medium text-foreground/70 tracking-wide">核心能力</span>
            </div>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-serif font-semibold tracking-tight mb-5">
              重新定义简历创作体验
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto leading-relaxed">
              融合人工智能与设计美学，打造专业级简历创作平台
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <ScrollReveal key={index} delay={index * 0.08}>
              <div className="group relative p-7 rounded-2xl border border-border/30 bg-card/30 backdrop-blur-sm hover:bg-card/50 hover:border-border/50 transition-all duration-500 hover:-translate-y-1">
                <div className="absolute top-0 right-0 px-3 py-1 text-xs font-medium text-primary/70 bg-primary/5 rounded-bl-lg rounded-tr-2xl">
                  {feature.highlight}
                </div>
                <div className={cn(
                  "w-14 h-14 rounded-2xl bg-gradient-to-br flex items-center justify-center mb-5",
                  feature.gradient
                )}>
                  <feature.icon className="w-7 h-7 text-foreground/70" />
                </div>
                <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function StatsSection() {
  return (
    <section className="py-24 md:py-32 bg-gradient-to-b from-background to-muted/5">
      <div className="container mx-auto px-4 md:px-6 max-w-6xl">
        <ScrollReveal>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-4xl md:text-5xl lg:text-6xl font-serif font-semibold text-foreground mb-2">
                  {stat.decimals ? (
                    <CountUp end={stat.value * 10} duration={2.5} />
                  ) : (
                    <CountUp end={stat.value} duration={2.5} />
                  )}
                  {stat.suffix}
                </div>
                <div className="text-base font-medium text-foreground/80 mb-1">{stat.label}</div>
                <div className="text-xs text-muted-foreground">{stat.desc}</div>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

export function UseCasesSection() {
  return (
    <section className="py-28 md:py-40 bg-gradient-to-b from-muted/5 to-background">
      <div className="container mx-auto px-4 md:px-6 max-w-6xl">
        <ScrollReveal>
          <div className="text-center mb-20">
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-serif font-semibold tracking-tight mb-5">
              为每个职业阶段赋能
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto leading-relaxed">
              无论您处于职业生涯的哪个阶段，我们都能提供专业的解决方案
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {useCases.map((useCase, index) => (
            <ScrollReveal key={index} delay={index * 0.1} direction="left">
              <div className="group flex flex-col p-7 rounded-2xl border border-border/30 bg-card/30 backdrop-blur-sm hover:bg-card/50 hover:border-border/50 transition-all duration-500">
                <div className="flex items-start gap-5 mb-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/15 transition-colors">
                    <useCase.icon className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold mb-2">{useCase.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{useCase.description}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mt-auto pt-4 border-t border-border/20">
                  {useCase.tags.map((tag, i) => (
                    <span key={i} className="px-3 py-1 text-xs font-medium text-muted-foreground bg-muted/30 rounded-full">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function TestimonialsSection() {
  return (
    <section className="py-24 md:py-32 bg-gradient-to-b from-background to-muted/5">
      <div className="container mx-auto px-4 md:px-6 max-w-5xl">
        <ScrollReveal>
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-serif font-semibold tracking-tight mb-5">
              用户真实反馈
            </h2>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {testimonials.map((testimonial, index) => (
            <ScrollReveal key={index} delay={index * 0.15}>
              <div className="p-7 rounded-2xl border border-border/30 bg-card/30 backdrop-blur-sm">
                <p className="text-base text-foreground/80 leading-relaxed mb-6 italic">
                  "{testimonial.quote}"
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Users className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <div className="font-medium">{testimonial.author}</div>
                    <div className="text-sm text-muted-foreground">{testimonial.role} · {testimonial.company}</div>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CTASection() {
  return (
    <section className="py-28 md:py-40 bg-gradient-to-b from-background via-primary/3 to-background">
      <div className="container mx-auto px-4 md:px-6 max-w-4xl">
        <ScrollReveal>
          <div className="relative text-center p-14 md:p-20 rounded-3xl border border-border/20 bg-card/30 backdrop-blur-sm overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/3 via-transparent to-accent/3" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[150px] -z-10" />
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-primary/10 rounded-full blur-3xl animate-float-gentle" />
            <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-accent/10 rounded-full blur-3xl animate-float-gentle animation-delay-2000" />
            
            <div className="relative z-10">
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-serif font-semibold tracking-tight mb-5">
                开启职业新篇章
              </h2>
              <p className="text-muted-foreground text-lg mb-10 max-w-xl mx-auto leading-relaxed">
                加入数万职场精英的行列，用专业简历赢得理想机会
              </p>
              <a
                href="/app/dashboard/resumes"
                className="inline-flex items-center justify-center gap-2 px-9 py-4 rounded-xl font-medium bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.98] transition-all duration-200 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25"
              >
                立即开始创作
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </a>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
