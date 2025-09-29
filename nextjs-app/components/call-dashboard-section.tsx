"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Phone, Play, Loader2, Clock, CheckCircle, XCircle, Globe, ExternalLink } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { AgentConfig, Call } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"
import { ApiClient } from "@/lib/api-client"

export function CallDashboardSection() {
  const [isLoading, setIsLoading] = useState(false)
  const [isWebCallLoading, setIsWebCallLoading] = useState(false)
  const [configs, setConfigs] = useState<AgentConfig[]>([])
  const [recentCalls, setRecentCalls] = useState<Call[]>([])
  const [webCallUrl, setWebCallUrl] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    driverName: "",
    phoneNumber: "",
    loadNumber: "",
    agentConfigId: "",
  })
  const { toast } = useToast()
  const supabase = createClient()

  useEffect(() => {
    loadConfigs()
    loadRecentCalls()
  }, [])

  const loadConfigs = async () => {
    try {
      const { data, error } = await supabase.from("agent_configs").select("*").order("created_at", { ascending: false })

      if (error) throw error
      setConfigs(data || [])
      if (data && data.length > 0 && !formData.agentConfigId) {
        setFormData((prev) => ({ ...prev, agentConfigId: data[0].id }))
      }
    } catch (error) {
      console.error("Error loading configs:", error)
    }
  }

  const loadRecentCalls = async () => {
    try {
      const { data, error } = await supabase
        .from("calls")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5)

      if (error) throw error
      setRecentCalls(data || [])
    } catch (error) {
      console.error("Error loading recent calls:", error)
    }
  }

  const handleCreateWebCall = async () => {
    if (!formData.agentConfigId) {
      toast({
        title: "Missing Information",
        description: "Please select an agent configuration",
        variant: "destructive",
      })
      return
    }

    setIsWebCallLoading(true)

    try {
      const result = await ApiClient.createWebCall(formData.agentConfigId)

      if (result.call_url) {
        setWebCallUrl(result.call_url)
        toast({
          title: "Web Call Created",
          description: "Click the link below to start the web call",
        })
      }
    } catch (error) {
      console.error("Error creating web call:", error)
      toast({
        title: "Error",
        description: "Failed to create web call. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsWebCallLoading(false)
    }
  }

  const handleStartCall = async () => {
    if (!formData.driverName || !formData.phoneNumber || !formData.loadNumber || !formData.agentConfigId) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)

    try {
      const { data: callData, error: callError } = await supabase
        .from("calls")
        .insert({
          agent_config_id: formData.agentConfigId,
          driver_name: formData.driverName,
          phone_number: formData.phoneNumber,
          load_number: formData.loadNumber,
          status: "pending",
        })
        .select()
        .single()

      if (callError) throw callError

      await ApiClient.startCall(callData.id, formData)

      toast({
        title: "Call Started",
        description: `Initiating call to ${formData.driverName} at ${formData.phoneNumber}`,
      })

      setFormData({
        driverName: "",
        phoneNumber: "",
        loadNumber: "",
        agentConfigId: formData.agentConfigId, // Keep selected config
      })

      loadRecentCalls()
    } catch (error) {
      console.error("Error starting call:", error)
      toast({
        title: "Error",
        description: "Failed to start call. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "failed":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "in_progress":
        return <Clock className="h-4 w-4 text-yellow-500 animate-pulse" />
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-500/10 text-green-500 border-green-500/20"
      case "failed":
        return "bg-red-500/10 text-red-500 border-red-500/20"
      case "in_progress":
        return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20"
      default:
        return "bg-muted-foreground/10 text-muted-foreground border-muted-foreground/20"
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Call Form */}
      <div className="lg:col-span-2">
        <Card className="card-enhanced">
          <CardHeader className="gradient-secondary border-b border-border/50">
            <CardTitle className="flex items-center gap-2">
              <Phone className="h-5 w-5" />
              Call Dashboard
            </CardTitle>
            <CardDescription>Enter driver information and trigger test calls</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 p-6">
            {/* Agent Configuration Selection */}
            <div className="section-frame p-4 rounded-lg">
              <Label htmlFor="agent-config" className="text-sm font-medium text-foreground mb-2 block">
                Agent Configuration
              </Label>
              <Select
                value={formData.agentConfigId}
                onValueChange={(value) => setFormData({ ...formData, agentConfigId: value })}
              >
                <SelectTrigger className="input-framed">
                  <SelectValue placeholder="Select agent configuration" />
                </SelectTrigger>
                <SelectContent className="glass-effect border-border/50">
                  {configs.map((config) => (
                    <SelectItem key={config.id} value={config.id}>
                      {config.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Web Call */}
            <div className="section-frame p-4 rounded-lg">
              <h3 className="text-sm font-medium text-foreground mb-4 flex items-center gap-2">
                <Globe className="h-4 w-4" />
                Web Call
              </h3>
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Create a web-based call that can be accessed via browser
                </p>
                <Button
                  onClick={handleCreateWebCall}
                  disabled={isWebCallLoading || !formData.agentConfigId}
                  className="w-full gradient-primary bg-transparent"
                  variant="outline"
                >
                  {isWebCallLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creating Web Call...
                    </>
                  ) : (
                    <>
                      <Globe className="h-4 w-4 mr-2" />
                      Create Web Call
                    </>
                  )}
                </Button>
                {webCallUrl && (
                  <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                    <p className="text-sm text-green-400 mb-2">Web call created successfully!</p>
                    <Button
                      onClick={() => window.open(webCallUrl, "_blank")}
                      className="w-full bg-green-500 hover:bg-green-600 text-white"
                      size="sm"
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Open Web Call
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Driver Information */}
            <div className="section-frame p-4 rounded-lg">
              <h3 className="text-sm font-medium text-foreground mb-4">Phone Call - Driver Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="driver-name" className="text-sm font-medium text-foreground">
                    Driver Name *
                  </Label>
                  <Input
                    id="driver-name"
                    value={formData.driverName}
                    onChange={(e) => setFormData({ ...formData, driverName: e.target.value })}
                    placeholder="Enter driver name"
                    className="mt-2 input-framed"
                  />
                </div>

                <div>
                  <Label htmlFor="phone-number" className="text-sm font-medium text-foreground">
                    Phone Number *
                  </Label>
                  <Input
                    id="phone-number"
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                    placeholder="(555) 123-4567"
                    className="mt-2 input-framed"
                  />
                </div>

                <div>
                  <Label htmlFor="load-number" className="text-sm font-medium text-foreground">
                    Load Number *
                  </Label>
                  <Input
                    id="load-number"
                    value={formData.loadNumber}
                    onChange={(e) => setFormData({ ...formData, loadNumber: e.target.value })}
                    placeholder="Enter load number"
                    className="mt-2 input-framed"
                  />
                </div>
              </div>
            </div>

            <Button
              onClick={handleStartCall}
              disabled={
                isLoading ||
                !formData.driverName ||
                !formData.phoneNumber ||
                !formData.loadNumber ||
                !formData.agentConfigId
              }
              className="w-full md:w-auto gradient-primary glow-primary"
              size="lg"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Starting Call...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Start Phone Call
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent Calls */}
      <div>
        <Card className="card-enhanced">
          <CardHeader className="gradient-secondary border-b border-border/50">
            <CardTitle className="text-lg">Recent Calls</CardTitle>
            <CardDescription>Latest call activity</CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            {recentCalls.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <Phone className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No recent calls</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentCalls.map((call) => (
                  <div key={call.id} className="flex items-center justify-between p-3 section-frame rounded-lg">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(call.status)}
                      <div>
                        <p className="font-medium text-sm">{call.driver_name}</p>
                        <p className="text-xs text-muted-foreground">Load #{call.load_number}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge className={`${getStatusColor(call.status)} text-xs`}>
                        {call.status.replace("_", " ")}
                      </Badge>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(call.created_at).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
