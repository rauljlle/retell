import { Bot, Zap, Shield, Activity } from "lucide-react"
import { RealtimeStatus } from "./realtime-status"

export function DashboardNav() {
  return (
    <nav className="glass-effect border-b border-border/50 sticky top-0 z-50">
      <div className="container mx-auto px-6">
        <div className="flex items-center justify-between h-20">
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-3">
              <div className="gradient-primary p-2.5 rounded-xl glow-primary">
                <Bot className="h-6 w-6 text-white" />
              </div>
              <div>
                <span className="text-xl font-bold text-foreground">Voice Agent</span>
                <div className="text-xs text-muted-foreground font-medium">ADMIN CONSOLE</div>
              </div>
            </div>

            <div className="hidden md:flex items-center space-x-1 ml-8">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-sm font-medium">
                <Zap className="h-4 w-4" />
                <span>Dashboard</span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-6">
            <RealtimeStatus />

            <div className="hidden sm:flex items-center space-x-4">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg glass-effect text-sm">
                <Shield className="h-4 w-4 text-green-400" />
                <span className="text-muted-foreground">Secure</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg glass-effect text-sm">
                <Activity className="h-4 w-4 text-blue-400" />
                <span className="text-muted-foreground">Active</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}
