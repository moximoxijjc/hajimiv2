import { logger } from "./logger"

export interface PerformanceMetric {
  name: string
  value: number
  unit: "ms" | "s" | "bytes" | "count"
  timestamp: string
  category: "loading" | "ai" | "export" | "interaction" | "network"
  metadata?: Record<string, unknown>
}

export interface PerformanceReport {
  sessionId: string
  startTime: string
  endTime: string
  metrics: PerformanceMetric[]
  summary: {
    averageLoadTime: number
    averageAIResponseTime: number
    averageExportTime: number
    totalOperations: number
    errorRate: number
  }
  webVitals?: {
    FCP?: number
    LCP?: number
    FID?: number
    CLS?: number
    TTFB?: number
  }
}

interface PerformanceConfig {
  enabled: boolean
  sampleRate: number
  reportEndpoint?: string
  maxMetricsInMemory: number
  enableWebVitals: boolean
}

const defaultConfig: PerformanceConfig = {
  enabled: true,
  sampleRate: 1.0,
  reportEndpoint: undefined,
  maxMetricsInMemory: 200,
  enableWebVitals: true,
}

let config: PerformanceConfig = { ...defaultConfig }
let metricsBuffer: PerformanceMetric[] = []
let sessionStartTime: string = new Date().toISOString()
let sessionId: string = generateSessionId()

function generateSessionId(): string {
  return `session-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`
}

function shouldSample(): boolean {
  return Math.random() <= config.sampleRate
}

function getTimestamp(): string {
  return new Date().toISOString()
}

function addMetric(metric: PerformanceMetric): void {
  if (!config.enabled || !shouldSample()) return
  
  metricsBuffer.push(metric)
  
  if (metricsBuffer.length > config.maxMetricsInMemory) {
    metricsBuffer.shift()
  }
  
  logger.debug(`[Performance] ${metric.name}: ${metric.value}${metric.unit}`, {
    category: metric.category,
    metadata: metric.metadata,
  })
}

function measureTime(
  name: string,
  category: PerformanceMetric["category"],
  metadata?: Record<string, unknown>
): () => number {
  const startTime = performance.now()
  
  return () => {
    const duration = performance.now() - startTime
    addMetric({
      name,
      value: duration,
      unit: "ms",
      timestamp: getTimestamp(),
      category,
      metadata,
    })
    return duration
  }
}

async function measureAsync<T>(
  name: string,
  category: PerformanceMetric["category"],
  fn: () => Promise<T>,
  metadata?: Record<string, unknown>
): Promise<{ result: T; duration: number }> {
  const startTime = performance.now()
  
  try {
    const result = await fn()
    const duration = performance.now() - startTime
    
    addMetric({
      name,
      value: duration,
      unit: "ms",
      timestamp: getTimestamp(),
      category,
      metadata: { ...metadata, success: true },
    })
    
    return { result, duration }
  } catch (error) {
    const duration = performance.now() - startTime
    
    addMetric({
      name,
      value: duration,
      unit: "ms",
      timestamp: getTimestamp(),
      category,
      metadata: { 
        ...metadata, 
        success: false, 
        error: error instanceof Error ? error.message : String(error) 
      },
    })
    
    throw error
  }
}

function measureFirstPaint(): void {
  if (typeof window === "undefined" || !window.performance) return
  
  try {
    const paintEntries = performance.getEntriesByType("paint")
    
    paintEntries.forEach(entry => {
      addMetric({
        name: entry.name === "first-paint" ? "FP" : "FCP",
        value: entry.startTime,
        unit: "ms",
        timestamp: getTimestamp(),
        category: "loading",
        metadata: {
          entryType: entry.entryType,
        },
      })
    })
  } catch (error) {
    logger.warn("[Performance] Failed to measure paint timing", { error })
  }
}

function measureWebVitals(): void {
  if (typeof window === "undefined" || !config.enableWebVitals) return
  
  try {
    if ("PerformanceObserver" in window) {
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries()
        const lastEntry = entries[entries.length - 1]
        
        addMetric({
          name: "LCP",
          value: lastEntry.startTime,
          unit: "ms",
          timestamp: getTimestamp(),
          category: "loading",
          metadata: {
            element: (lastEntry as PerformanceEntry & { element?: string }).element,
            url: (lastEntry as PerformanceEntry & { url?: string }).url,
          },
        })
      })
      
      lcpObserver.observe({ type: "largest-contentful-paint", buffered: true })
      
      const fidObserver = new PerformanceObserver((list) => {
        list.getEntries().forEach(entry => {
          addMetric({
            name: "FID",
            value: (entry as PerformanceEventTiming).processingStart - entry.startTime,
            unit: "ms",
            timestamp: getTimestamp(),
            category: "interaction",
            metadata: {
              eventType: entry.name,
            },
          })
        })
      })
      
      fidObserver.observe({ type: "first-input", buffered: true })
      
      const clsObserver = new PerformanceObserver((list) => {
        let clsValue = 0
        
        list.getEntries().forEach(entry => {
          if (!(entry as any).hadRecentInput) {
            clsValue += (entry as any).value
          }
        })
        
        addMetric({
          name: "CLS",
          value: clsValue * 1000,
          unit: "ms",
          timestamp: getTimestamp(),
          category: "loading",
        })
      })
      
      clsObserver.observe({ type: "layout-shift", buffered: true })
    }
    
    const navigationEntry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming
    if (navigationEntry) {
      addMetric({
        name: "TTFB",
        value: navigationEntry.responseStart - navigationEntry.requestStart,
        unit: "ms",
        timestamp: getTimestamp(),
        category: "loading",
        metadata: {
          domContentLoaded: navigationEntry.domContentLoadedEventEnd - navigationEntry.domContentLoadedEventStart,
          loadComplete: navigationEntry.loadEventEnd - navigationEntry.loadEventStart,
        },
      })
      
      addMetric({
        name: "DOM_LOAD",
        value: navigationEntry.domContentLoadedEventEnd,
        unit: "ms",
        timestamp: getTimestamp(),
        category: "loading",
      })
      
      addMetric({
        name: "WINDOW_LOAD",
        value: navigationEntry.loadEventEnd,
        unit: "ms",
        timestamp: getTimestamp(),
        category: "loading",
      })
    }
  } catch (error) {
    logger.warn("[Performance] Failed to measure web vitals", { error })
  }
}

function measureAIResponse(
  operation: string,
  model: string,
  metadata?: Record<string, unknown>
): () => number {
  return measureTime(`AI_${operation}`, "ai", { model, ...metadata })
}

async function measureAIResponseAsync<T>(
  operation: string,
  model: string,
  fn: () => Promise<T>,
  metadata?: Record<string, unknown>
): Promise<{ result: T; duration: number }> {
  return measureAsync(`AI_${operation}`, "ai", fn, { model, ...metadata })
}

function measureExport(
  format: string,
  metadata?: Record<string, unknown>
): () => number {
  return measureTime(`EXPORT_${format.toUpperCase()}`, "export", { format, ...metadata })
}

async function measureExportAsync<T>(
  format: string,
  fn: () => Promise<T>,
  metadata?: Record<string, unknown>
): Promise<{ result: T; duration: number }> {
  return measureAsync(`EXPORT_${format.toUpperCase()}`, "export", fn, { format, ...metadata })
}

function measureNetworkRequest(
  url: string,
  method: string
): () => number {
  return measureTime(`NETWORK_${method}`, "network", { url, method })
}

async function measureNetworkRequestAsync<T>(
  url: string,
  method: string,
  fn: () => Promise<T>
): Promise<{ result: T; duration: number }> {
  return measureAsync(`NETWORK_${method}`, "network", fn, { url, method })
}

function getMetrics(): PerformanceMetric[] {
  return [...metricsBuffer]
}

function getMetricsByCategory(category: PerformanceMetric["category"]): PerformanceMetric[] {
  return metricsBuffer.filter(m => m.category === category)
}

function getMetricsByName(name: string): PerformanceMetric[] {
  return metricsBuffer.filter(m => m.name === name)
}

function calculateAverage(metrics: PerformanceMetric[]): number {
  if (metrics.length === 0) return 0
  return metrics.reduce((sum, m) => sum + m.value, 0) / metrics.length
}

function generateReport(): PerformanceReport {
  const loadMetrics = getMetricsByCategory("loading")
  const aiMetrics = getMetricsByCategory("ai")
  const exportMetrics = getMetricsByCategory("export")
  
  const errorCount = metricsBuffer.filter(m => 
    m.metadata && m.metadata.success === false
  ).length
  
  const webVitals: PerformanceReport["webVitals"] = {}
  
  const fcp = getMetricsByName("FCP")[0]
  const lcp = getMetricsByName("LCP")[0]
  const fid = getMetricsByName("FID")[0]
  const cls = getMetricsByName("CLS")[0]
  const ttfb = getMetricsByName("TTFB")[0]
  
  if (fcp) webVitals.FCP = fcp.value
  if (lcp) webVitals.LCP = lcp.value
  if (fid) webVitals.FID = fid.value
  if (cls) webVitals.CLS = cls.value
  if (ttfb) webVitals.TTFB = ttfb.value
  
  return {
    sessionId,
    startTime: sessionStartTime,
    endTime: getTimestamp(),
    metrics: [...metricsBuffer],
    summary: {
      averageLoadTime: calculateAverage(loadMetrics),
      averageAIResponseTime: calculateAverage(aiMetrics),
      averageExportTime: calculateAverage(exportMetrics),
      totalOperations: metricsBuffer.length,
      errorRate: metricsBuffer.length > 0 ? errorCount / metricsBuffer.length : 0,
    },
    webVitals: Object.keys(webVitals).length > 0 ? webVitals : undefined,
  }
}

function sendReport(): void {
  if (!config.reportEndpoint || !config.enabled) return
  
  const report = generateReport()
  
  if (typeof window !== "undefined" && window.navigator.onLine) {
    fetch(config.reportEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(report),
      keepalive: true,
    }).catch(() => {
      // Silently fail
    })
  }
}

function clearMetrics(): void {
  metricsBuffer = []
}

function resetSession(): void {
  sessionId = generateSessionId()
  sessionStartTime = getTimestamp()
  clearMetrics()
}

function setConfig(newConfig: Partial<PerformanceConfig>): void {
  config = { ...config, ...newConfig }
}

function getConfig(): PerformanceConfig {
  return { ...config }
}

function init(): void {
  if (typeof window === "undefined") return
  
  measureFirstPaint()
  
  if (document.readyState === "complete") {
    measureWebVitals()
  } else {
    window.addEventListener("load", () => {
      measureWebVitals()
    })
  }
  
  window.addEventListener("beforeunload", () => {
    sendReport()
  })
  
  logger.info("[Performance] Monitoring initialized", { sessionId })
}

const performanceMonitor = {
  init,
  measureTime,
  measureAsync,
  measureFirstPaint,
  measureWebVitals,
  measureAIResponse,
  measureAIResponseAsync,
  measureExport,
  measureExportAsync,
  measureNetworkRequest,
  measureNetworkRequestAsync,
  getMetrics,
  getMetricsByCategory,
  getMetricsByName,
  generateReport,
  sendReport,
  clearMetrics,
  resetSession,
  setConfig,
  getConfig,
  addMetric,
}

export { performanceMonitor }
export type { PerformanceMetric as PerformanceMetricType, PerformanceReport as PerformanceReportType, PerformanceConfig as PerformanceConfigType }
