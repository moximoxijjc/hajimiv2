type LogLevel = "debug" | "info" | "warn" | "error"

interface UserContext {
  userId?: string
  sessionId?: string
  userAgent?: string
  page?: string
}

interface LogEntry {
  level: LogLevel
  message: string
  timestamp: string
  data?: Record<string, unknown>
  userContext?: UserContext
  stack?: string
  traceId?: string
}

interface LoggerConfig {
  minLevel: LogLevel
  enableStackTrace: boolean
  enableSampling: boolean
  sampleRate: number
  enableUserContext: boolean
  enableRemoteLogging: boolean
  remoteEndpoint?: string
}

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
}

const isProduction = import.meta.env.PROD
const isDevelopment = import.meta.env.DEV

const LOG_COLORS: Record<LogLevel, string> = {
  debug: "\x1b[36m",
  info: "\x1b[32m",
  warn: "\x1b[33m",
  error: "\x1b[31m",
}

const RESET_COLOR = "\x1b[0m"

const defaultConfig: LoggerConfig = {
  minLevel: isProduction ? "info" : "debug",
  enableStackTrace: isDevelopment || isProduction,
  enableSampling: isProduction,
  sampleRate: 0.1,
  enableUserContext: true,
  enableRemoteLogging: isProduction,
  remoteEndpoint: undefined,
}

let config: LoggerConfig = { ...defaultConfig }
let userContext: UserContext = {}
let logBuffer: LogEntry[] = []
const MAX_BUFFER_SIZE = 100

function formatTimestamp(): string {
  return new Date().toISOString()
}

function generateTraceId(): string {
  return `trace-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`
}

function getStackTrace(): string {
  const stack = new Error().stack
  if (!stack) return ""
  
  const lines = stack.split("\n")
  const relevantLines = lines.filter(line => 
    !line.includes("logger.ts") && 
    !line.includes("Error") &&
    line.trim().length > 0
  )
  
  return relevantLines.slice(0, 5).join("\n")
}

function getCurrentPage(): string {
  if (typeof window !== "undefined") {
    return window.location.pathname
  }
  return ""
}

function getUserContext(): UserContext {
  if (!config.enableUserContext) return {}
  
  return {
    ...userContext,
    page: getCurrentPage(),
    userAgent: typeof window !== "undefined" ? window.navigator.userAgent : undefined,
  }
}

function formatMessage(
  level: LogLevel, 
  message: string, 
  data?: Record<string, unknown>,
  includeStack: boolean = false
): LogEntry {
  const entry: LogEntry = {
    level,
    message,
    timestamp: formatTimestamp(),
    traceId: generateTraceId(),
    userContext: getUserContext(),
    ...(data && { data }),
  }
  
  if (includeStack && config.enableStackTrace) {
    entry.stack = getStackTrace()
  }
  
  return entry
}

function shouldLog(level: LogLevel): boolean {
  const currentLevel = LOG_LEVELS[level]
  const minLevel = LOG_LEVELS[config.minLevel]
  
  if (currentLevel < minLevel) {
    return false
  }
  
  if (config.enableSampling && level !== "error") {
    if (Math.random() > config.sampleRate) {
      return false
    }
  }
  
  return true
}

function addToBuffer(entry: LogEntry): void {
  logBuffer.push(entry)
  if (logBuffer.length > MAX_BUFFER_SIZE) {
    logBuffer.shift()
  }
}

function consoleOutput(entry: LogEntry): void {
  const prefix = `[${entry.timestamp}] [${entry.level.toUpperCase()}]`
  const color = LOG_COLORS[entry.level]
  
  const formattedPrefix = `${color}${prefix}${RESET_COLOR}`
  
  const outputData = entry.data ?? ""
  
  switch (entry.level) {
    case "debug":
      console.debug(formattedPrefix, entry.message, outputData)
      break
    case "info":
      console.info(formattedPrefix, entry.message, outputData)
      break
    case "warn":
      console.warn(formattedPrefix, entry.message, outputData)
      break
    case "error":
      console.error(formattedPrefix, entry.message, outputData)
      if (entry.stack) {
        console.error("Stack trace:", entry.stack)
      }
      break
  }
}

function sendToRemoteLogging(entry: LogEntry): void {
  if (!config.enableRemoteLogging || !config.remoteEndpoint) return
  
  if (typeof window !== "undefined" && window.navigator.onLine) {
    const payload = {
      level: entry.level,
      message: entry.message,
      timestamp: entry.timestamp,
      traceId: entry.traceId,
      data: entry.data,
      userContext: entry.userContext,
      stack: entry.stack,
      url: window.location.href,
    }
    
    fetch(config.remoteEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      // Silently fail for remote logging
    })
  }
}

function log(level: LogLevel, message: string, data?: Record<string, unknown>): void {
  if (!shouldLog(level)) {
    return
  }
  
  const includeStack = level === "error" || level === "warn"
  const entry = formatMessage(level, message, data, includeStack)
  
  addToBuffer(entry)
  consoleOutput(entry)
  
  if (config.enableRemoteLogging && (level === "error" || level === "warn")) {
    sendToRemoteLogging(entry)
  }
}

function setConfig(newConfig: Partial<LoggerConfig>): void {
  config = { ...config, ...newConfig }
}

function getConfig(): LoggerConfig {
  return { ...config }
}

function setUserContext(context: Partial<UserContext>): void {
  userContext = { ...userContext, ...context }
}

function clearUserContext(): void {
  userContext = {}
}

function getLogBuffer(): LogEntry[] {
  return [...logBuffer]
}

function clearLogBuffer(): void {
  logBuffer = []
}

function getLogsByLevel(level: LogLevel): LogEntry[] {
  return logBuffer.filter(entry => entry.level === level)
}

function getLogsByTimeRange(startTime: Date, endTime: Date): LogEntry[] {
  return logBuffer.filter(entry => {
    const entryTime = new Date(entry.timestamp)
    return entryTime >= startTime && entryTime <= endTime
  })
}

function exportLogs(): string {
  return JSON.stringify(logBuffer, null, 2)
}

const logger = {
  debug(message: string, data?: Record<string, unknown>): void {
    log("debug", message, data)
  },

  info(message: string, data?: Record<string, unknown>): void {
    log("info", message, data)
  },

  warn(message: string, data?: Record<string, unknown>): void {
    log("warn", message, data)
  },

  error(message: string, data?: Record<string, unknown>): void {
    log("error", message, data)
  },

  group(label: string): void {
    if (!isProduction) {
      console.group(label)
    }
  },

  groupEnd(): void {
    if (!isProduction) {
      console.groupEnd()
    }
  },

  time(label: string): void {
    if (!isProduction) {
      console.time(label)
    }
  },

  timeEnd(label: string): void {
    if (!isProduction) {
      console.timeEnd(label)
    }
  },

  table(data: unknown[]): void {
    if (!isProduction) {
      console.table(data)
    }
  },

  setConfig,
  getConfig,
  setUserContext,
  clearUserContext,
  getLogBuffer,
  clearLogBuffer,
  getLogsByLevel,
  getLogsByTimeRange,
  exportLogs,
}

export { logger }
export type { LogLevel, LogEntry, UserContext, LoggerConfig }
