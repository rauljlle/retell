import { Suspense } from "react"
import { DashboardNav } from "@/components/dashboard-nav"
import { AgentConfigSection } from "@/components/agent-config-section"
import { CallDashboardSection } from "@/components/call-dashboard-section"
import { ResultsSection } from "@/components/results-section"

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-background">
      <DashboardNav />
      <main className="container mx-auto px-6 py-12">
        <div className="space-y-12">
          <div className="text-center space-y-6">
            <div className="space-y-4">
              <h1 className="text-5xl font-bold text-gradient leading-tight">AI Voice Agent Admin</h1>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                Configure, test, and review AI voice agent calls with enterprise-grade precision
              </p>
            </div>

            <div className="flex items-center justify-center gap-8 pt-4">
              <div className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                <span className="text-muted-foreground">System Online</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
                <span className="text-muted-foreground">AI Models Ready</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse" />
                <span className="text-muted-foreground">Database Connected</span>
              </div>
            </div>
          </div>

          <Suspense fallback={<div className="animate-pulse glass-effect h-96 rounded-2xl" />}>
            <AgentConfigSection />
          </Suspense>

          <Suspense fallback={<div className="animate-pulse glass-effect h-96 rounded-2xl" />}>
            <CallDashboardSection />
          </Suspense>

          <Suspense fallback={<div className="animate-pulse glass-effect h-96 rounded-2xl" />}>
            <ResultsSection />
          </Suspense>
        </div>
      </main>
    </div>
  )
}
