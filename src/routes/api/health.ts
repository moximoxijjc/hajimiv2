import { createFileRoute } from "@tanstack/react-router";

interface HealthStatus {
  status: "healthy" | "unhealthy" | "degraded";
  timestamp: string;
  version: string;
  uptime: number;
  checks: {
    server: {
      status: "ok" | "error";
      message?: string;
    };
    ai: {
      status: "ok" | "error" | "not_configured";
      message?: string;
      providers?: string[];
    };
    memory: {
      status: "ok" | "warning" | "error";
      used: number;
      total: number;
      percentage: number;
    };
  };
}

const startTime = Date.now();

function getMemoryUsage() {
  const usage = process.memoryUsage();
  const usedMB = Math.round(usage.heapUsed / 1024 / 1024);
  const totalMB = Math.round(usage.heapTotal / 1024 / 1024);
  const percentage = Math.round((usage.heapUsed / usage.heapTotal) * 100);
  
  let status: "ok" | "warning" | "error" = "ok";
  if (percentage > 90) {
    status = "error";
  } else if (percentage > 75) {
    status = "warning";
  }
  
  return {
    status,
    used: usedMB,
    total: totalMB,
    percentage,
  };
}

function checkAIProviders(): { status: "ok" | "error" | "not_configured"; providers?: string[]; message?: string } {
  const providers: string[] = [];
  
  // Check environment variables (server-side)
  if (process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY) {
    providers.push("gemini");
  }
  if (process.env.DEEPSEEK_API_KEY || process.env.VITE_DEEPSEEK_API_KEY) {
    providers.push("deepseek");
  }
  if (process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY) {
    providers.push("openai");
  }
  if (process.env.DOUBAO_API_KEY || process.env.VITE_DOUBAO_API_KEY) {
    providers.push("doubao");
  }
  // NVIDIA has a default key configured
  providers.push("nvidia");
  
  return {
    status: "ok",
    providers,
    message: providers.length > 0 ? "AI providers available" : "Configure AI in browser settings",
  };
}

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const memoryCheck = getMemoryUsage();
          const aiCheck = checkAIProviders();
          
          const overallStatus: "healthy" | "unhealthy" | "degraded" = 
            memoryCheck.status === "error" ? "unhealthy" :
            memoryCheck.status === "warning" || aiCheck.status === "error" ? "degraded" : 
            "healthy";
          
          const healthStatus: HealthStatus = {
            status: overallStatus,
            timestamp: new Date().toISOString(),
            version: process.env.npm_package_version || "2.1.0",
            uptime: Math.floor((Date.now() - startTime) / 1000),
            checks: {
              server: {
                status: "ok",
              },
              ai: aiCheck,
              memory: memoryCheck,
            },
          };
          
          const statusCode = overallStatus === "unhealthy" ? 503 : 200;
          
          return new Response(JSON.stringify(healthStatus, null, 2), {
            status: statusCode,
            headers: {
              "Content-Type": "application/json",
              "Cache-Control": "no-cache, no-store, must-revalidate",
            },
          });
        } catch (error) {
          return new Response(
            JSON.stringify({
              status: "unhealthy",
              timestamp: new Date().toISOString(),
              error: error instanceof Error ? error.message : "Unknown error",
            }),
            {
              status: 503,
              headers: {
                "Content-Type": "application/json",
              },
            }
          );
        }
      },
    },
  },
});
