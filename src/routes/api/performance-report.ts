import { createFileRoute } from "@tanstack/react-router"
import { logger } from "@/lib/logger"

export const Route = createFileRoute("/api/performance-report")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json()
          
          const { 
            sessionId, 
            startTime, 
            endTime, 
            metrics, 
            summary, 
            webVitals 
          } = body as {
            sessionId: string
            startTime: string
            endTime: string
            metrics: Array<{
              name: string
              value: number
              unit: string
              timestamp: string
              category: string
              metadata?: Record<string, unknown>
            }>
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

          logger.info("[Performance Report] Received", {
            sessionId,
            duration: new Date(endTime).getTime() - new Date(startTime).getTime(),
            totalOperations: summary.totalOperations,
            errorRate: summary.errorRate,
            webVitals,
          })

          if (summary.errorRate > 0.1) {
            logger.warn("[Performance Report] High error rate detected", {
              sessionId,
              errorRate: summary.errorRate,
            })
          }

          if (webVitals) {
            const vitalsIssues: string[] = []
            
            if (webVitals.LCP && webVitals.LCP > 2500) {
              vitalsIssues.push("LCP")
            }
            if (webVitals.FID && webVitals.FID > 100) {
              vitalsIssues.push("FID")
            }
            if (webVitals.CLS && webVitals.CLS > 100) {
              vitalsIssues.push("CLS")
            }
            
            if (vitalsIssues.length > 0) {
              logger.warn("[Performance Report] Web vitals issues detected", {
                sessionId,
                issues: vitalsIssues,
                webVitals,
              })
            }
          }

          if (summary.averageAIResponseTime > 5000) {
            logger.warn("[Performance Report] Slow AI response time", {
              sessionId,
              averageAIResponseTime: summary.averageAIResponseTime,
            })
          }

          return new Response(
            JSON.stringify({ 
              success: true, 
              message: "Performance report received",
              sessionId,
            }),
            { 
              status: 200, 
              headers: { "Content-Type": "application/json" } 
            }
          )

        } catch (error) {
          logger.error("[Performance Report] Failed to process report", {
            error: error instanceof Error ? error.message : String(error),
          })
          
          return new Response(
            JSON.stringify({ 
              success: false, 
              error: "Failed to process performance report" 
            }),
            { 
              status: 500, 
              headers: { "Content-Type": "application/json" } 
            }
          )
        }
      },

      GET: async () => {
        try {
          const healthStatus = {
            status: "ok",
            timestamp: new Date().toISOString(),
            service: "performance-monitoring",
            features: {
              webVitals: true,
              aiMonitoring: true,
              exportMonitoring: true,
              networkMonitoring: true,
            },
          }

          return new Response(
            JSON.stringify(healthStatus),
            { 
              status: 200, 
              headers: { "Content-Type": "application/json" } 
            }
          )
        } catch (error) {
          return new Response(
            JSON.stringify({ 
              status: "error", 
              error: error instanceof Error ? error.message : "Unknown error" 
            }),
            { 
              status: 500, 
              headers: { "Content-Type": "application/json" } 
            }
          )
        }
      },
    },
  },
})
