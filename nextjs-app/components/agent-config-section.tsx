"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Settings, Save, Plus, Trash2, Network, Cloud, CloudOff, AlertTriangle, Headphones, Truck } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import type { AgentConfig, NodeBasedConversationFlow } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"
import { NodeEditor } from "./node-editor"
import { ApiClient } from "@/lib/api-client"
import { RetellApiClient } from "@/lib/retell-api"

export function AgentConfigSection() {
  const [configs, setConfigs] = useState<AgentConfig[]>([])
  const [selectedConfig, setSelectedConfig] = useState<AgentConfig | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isNewConfigModalOpen, setIsNewConfigModalOpen] = useState(false)
  const [retellStatus, setRetellStatus] = useState<"online" | "offline" | "checking" | "not_configured">("checking")
  const [retellError, setRetellError] = useState<string | null>(null)
  const [retellAgents, setRetellAgents] = useState<any[]>([])
  const [newConfigData, setNewConfigData] = useState({
    name: "",
    system_prompt: "You are a professional AI assistant calling drivers about their loads.",
    conversation_flow: {
      greeting: "Hello, this is an automated call regarding your load.",
      questions: ["What is the current status of your load?"],
      closing: "Thank you for the update.",
      use_node_based: false,
      node_based_flow: {
        global_prompt: "You are a professional dispatch agent calling drivers for load check-ins.",
        start_node_id: "",
        nodes: [],
        default_dynamic_variables: {
          driver_name: "Driver",
          load_number: "Unknown",
        },
      } as NodeBasedConversationFlow,
    },
    voice_settings: {
      voice: "professional",
      speed: "normal",
      language: "en-US",
    },
  })
  const { toast } = useToast()
  const supabase = createClient()

  useEffect(() => {
    loadConfigs()
    checkRetellStatus()
  }, [])

  const checkRetellStatus = async () => {
    try {
      const configStatus = RetellApiClient.getConfigurationStatus()

      if (!configStatus.configured) {
        setRetellStatus("not_configured")
        setRetellError(configStatus.error || "Configuration error")
        return
      }

      const health = await ApiClient.checkRetellHealth()
      setRetellStatus(health.status === "healthy" ? "online" : "offline")
      setRetellError(null)

      if (health.status === "healthy") {
        const agents = await ApiClient.getRetellAgents()
        setRetellAgents(agents)
      }
    } catch (error) {
      console.error("[v0] Retell status check failed:", error)
      setRetellStatus("offline")

      let displayError = error instanceof Error ? error.message : "Connection failed"

      if (displayError.length > 200) {
        const lines = displayError.split("\n")
        displayError = lines[0] + (lines.length > 1 ? "\n\nSee console for full details." : "")
      }

      setRetellError(displayError)
    }
  }

  const loadConfigs = async () => {
    try {
      const { data, error } = await supabase.from("agent_configs").select("*").order("created_at", { ascending: false })

      if (error) throw error
      setConfigs(data || [])
      if (data && data.length > 0 && !selectedConfig) {
        setSelectedConfig(data[0])
      }
    } catch (error) {
      console.error("Error loading configs:", error)
      toast({
        title: "Error",
        description: "Failed to load agent configurations",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const saveConfig = async () => {
    if (!selectedConfig) return

    try {
      const configToSave = {
        ...selectedConfig,
        updated_at: new Date().toISOString(),
      }

      if (!selectedConfig.id || selectedConfig.id === "") {
        delete configToSave.id
      }

      const { data, error } = await supabase.from("agent_configs").upsert(configToSave).select()

      if (error) throw error

      if (data && data[0]) {
        setSelectedConfig(data[0])
      }

      toast({
        title: "Success",
        description: "Agent configuration saved successfully",
      })

      setIsEditing(false)
      loadConfigs()
    } catch (error) {
      console.error("Error saving config:", error)
      toast({
        title: "Error",
        description: "Failed to save configuration",
        variant: "destructive",
      })
    }
  }

  const createNewConfig = async () => {
    if (!newConfigData.name.trim()) {
      toast({
        title: "Error",
        description: "Please enter a configuration name",
        variant: "destructive",
      })
      return
    }

    try {
      const { data, error } = await supabase.from("agent_configs").insert(newConfigData).select()

      if (error) throw error

      if (data && data[0]) {
        setSelectedConfig(data[0])
        setIsEditing(false)
        loadConfigs()
        setIsNewConfigModalOpen(false)
        setNewConfigData({
          name: "",
          system_prompt: "You are a professional AI assistant calling drivers about their loads.",
          conversation_flow: {
            greeting: "Hello, this is an automated call regarding your load.",
            questions: ["What is the current status of your load?"],
            closing: "Thank you for the update.",
            use_node_based: false,
            node_based_flow: {
              global_prompt: "You are a professional dispatch agent calling drivers for load check-ins.",
              start_node_id: "",
              nodes: [],
              default_dynamic_variables: {
                driver_name: "Driver",
                load_number: "Unknown",
              },
            },
          },
          voice_settings: {
            voice: "professional",
            speed: "normal",
            language: "en-US",
          },
        })

        toast({
          title: "Success",
          description: "New configuration created successfully",
        })
      }
    } catch (error) {
      console.error("Error creating config:", error)
      toast({
        title: "Error",
        description: "Failed to create configuration",
        variant: "destructive",
      })
    }
  }

  const deleteConfig = async (configId: string) => {
    try {
      const { error } = await supabase.from("agent_configs").delete().eq("id", configId)

      if (error) throw error

      if (selectedConfig?.id === configId) {
        const remainingConfigs = configs.filter((c) => c.id !== configId)
        setSelectedConfig(remainingConfigs.length > 0 ? remainingConfigs[0] : null)
      }

      loadConfigs()

      toast({
        title: "Success",
        description: "Configuration deleted successfully",
      })
    } catch (error) {
      console.error("Error deleting config:", error)
      toast({
        title: "Error",
        description: "Failed to delete configuration",
        variant: "destructive",
      })
    }
  }

  if (isLoading) {
    return (
      <Card className="glass-effect border-border/50">
        <CardHeader>
          <div className="animate-pulse space-y-3">
            <div className="h-8 gradient-secondary rounded-lg w-1/3" />
            <div className="h-5 gradient-secondary rounded-lg w-2/3" />
          </div>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card className="glass-effect border-border/50 overflow-hidden">
      <CardHeader className="gradient-secondary border-b border-border/50">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <CardTitle className="flex items-center gap-3 text-2xl">
              <div className="gradient-primary p-2 rounded-lg">
                <Settings className="h-5 w-5 text-white" />
              </div>
              Agent Configuration
            </CardTitle>
            <CardDescription className="text-base text-muted-foreground">
              Configure the AI agent's prompts, conversation flow, and voice settings
            </CardDescription>
          </div>
          <div className="flex gap-3 items-center">
            <div className="flex items-center gap-2 text-sm">
              {retellStatus === "online" ? (
                <>
                  <Cloud className="h-4 w-4 text-green-400" />
                  <span className="text-green-400">Retell API Online</span>
                </>
              ) : retellStatus === "not_configured" ? (
                <>
                  <AlertTriangle className="h-4 w-4 text-yellow-400" />
                  <span className="text-yellow-400">API Not Configured</span>
                </>
              ) : retellStatus === "offline" ? (
                <>
                  <CloudOff className="h-4 w-4 text-red-400" />
                  <span className="text-red-400">Retell API Offline</span>
                </>
              ) : (
                <>
                  <div className="w-4 h-4 border-2 border-muted-foreground border-t-transparent rounded-full animate-spin" />
                  <span className="text-muted-foreground">Checking...</span>
                </>
              )}
            </div>

            <div className="flex gap-2">
              <Button
                onClick={async () => {
                  try {
                    const agent = await ApiClient.createCustomerServiceAgent()
                    toast({
                      title: "Success",
                      description: "Customer service agent created successfully",
                    })
                    console.log("[v0] Created customer service agent:", agent)
                  } catch (error) {
                    toast({
                      title: "Error",
                      description: "Failed to create customer service agent",
                      variant: "destructive",
                    })
                  }
                }}
                variant="outline"
                size="sm"
                disabled={retellStatus !== "online"}
                className="glass-effect border-blue-500/20 text-blue-400 hover:bg-blue-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Headphones className="h-4 w-4 mr-2" />
                Customer Service
              </Button>
              <Button
                onClick={async () => {
                  try {
                    const agent = await ApiClient.createDispatchAgent()
                    toast({
                      title: "Success",
                      description: "Dispatch agent created successfully",
                    })
                    console.log("[v0] Created dispatch agent:", agent)
                  } catch (error) {
                    toast({
                      title: "Error",
                      description: "Failed to create dispatch agent",
                      variant: "destructive",
                    })
                  }
                }}
                variant="outline"
                size="sm"
                disabled={retellStatus !== "online"}
                className="glass-effect border-orange-500/20 text-orange-400 hover:bg-orange-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Truck className="h-4 w-4 mr-2" />
                Dispatch
              </Button>
            </div>

            <Dialog open={isNewConfigModalOpen} onOpenChange={setIsNewConfigModalOpen}>
              <DialogTrigger asChild>
                <Button size="lg" className="gradient-primary glow-primary">
                  <Plus className="h-4 w-4 mr-2" />
                  New Config
                </Button>
              </DialogTrigger>
              <DialogContent className="glass-effect border-border/50 max-w-6xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create New Configuration</DialogTitle>
                  <DialogDescription>Configure your new AI agent with all settings.</DialogDescription>
                </DialogHeader>
                <div className="space-y-6 py-4">
                  {/* Basic Settings */}
                  <div className="section-frame p-4 rounded-xl border border-border/50">
                    <h3 className="text-lg font-semibold mb-4 text-foreground">Basic Settings</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="new-config-name" className="text-sm font-medium text-foreground">
                          Configuration Name
                        </Label>
                        <Input
                          id="new-config-name"
                          value={newConfigData.name}
                          onChange={(e) => setNewConfigData({ ...newConfigData, name: e.target.value })}
                          placeholder="Enter configuration name"
                          className="mt-2 input-framed focus:ring-primary/50"
                        />
                      </div>

                      <div>
                        <Label htmlFor="new-system-prompt" className="text-sm font-medium text-foreground">
                          System Prompt
                        </Label>
                        <Textarea
                          id="new-system-prompt"
                          value={newConfigData.system_prompt}
                          onChange={(e) => setNewConfigData({ ...newConfigData, system_prompt: e.target.value })}
                          placeholder="Enter the system prompt for the AI agent"
                          rows={3}
                          className="mt-2 input-framed focus:ring-primary/50"
                        />
                      </div>

                      <div>
                        <Label htmlFor="new-voice" className="text-sm font-medium text-foreground">
                          Voice Type
                        </Label>
                        <Select
                          value={newConfigData.voice_settings.voice}
                          onValueChange={(value) =>
                            setNewConfigData({
                              ...newConfigData,
                              voice_settings: { ...newConfigData.voice_settings, voice: value },
                            })
                          }
                        >
                          <SelectTrigger className="mt-2 input-framed">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="glass-effect border-border/50">
                            <SelectItem value="professional">Professional</SelectItem>
                            <SelectItem value="friendly">Friendly</SelectItem>
                            <SelectItem value="formal">Formal</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="new-speed" className="text-sm font-medium text-foreground">
                          Speech Speed
                        </Label>
                        <Select
                          value={newConfigData.voice_settings.speed}
                          onValueChange={(value) =>
                            setNewConfigData({
                              ...newConfigData,
                              voice_settings: { ...newConfigData.voice_settings, speed: value },
                            })
                          }
                        >
                          <SelectTrigger className="mt-2 input-framed">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="glass-effect border-border/50">
                            <SelectItem value="slow">Slow</SelectItem>
                            <SelectItem value="normal">Normal</SelectItem>
                            <SelectItem value="fast">Fast</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>

                  {/* Conversation Flow Type Selector */}
                  <div className="section-frame p-4 rounded-xl border border-border/50">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-foreground">Conversation Flow</h3>
                      <div className="flex items-center gap-3">
                        <Label htmlFor="use-node-based" className="text-sm font-medium">
                          Use Node-Based Flow
                        </Label>
                        <Switch
                          id="use-node-based"
                          checked={newConfigData.conversation_flow.use_node_based}
                          onCheckedChange={(checked) =>
                            setNewConfigData({
                              ...newConfigData,
                              conversation_flow: {
                                ...newConfigData.conversation_flow,
                                use_node_based: checked,
                              },
                            })
                          }
                        />
                        <Network className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>

                    {newConfigData.conversation_flow.use_node_based ? (
                      <NodeEditor
                        flow={newConfigData.conversation_flow.node_based_flow!}
                        onChange={(flow) =>
                          setNewConfigData({
                            ...newConfigData,
                            conversation_flow: {
                              ...newConfigData.conversation_flow,
                              node_based_flow: flow,
                            },
                          })
                        }
                      />
                    ) : (
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="new-greeting" className="text-sm font-medium text-foreground">
                            Greeting Message
                          </Label>
                          <Textarea
                            id="new-greeting"
                            value={newConfigData.conversation_flow.greeting}
                            onChange={(e) =>
                              setNewConfigData({
                                ...newConfigData,
                                conversation_flow: {
                                  ...newConfigData.conversation_flow,
                                  greeting: e.target.value,
                                },
                              })
                            }
                            placeholder="Enter the greeting message"
                            rows={2}
                            className="mt-2 input-framed focus:ring-primary/50"
                          />
                        </div>

                        <div>
                          <Label htmlFor="new-questions" className="text-sm font-medium text-foreground">
                            Key Questions (one per line)
                          </Label>
                          <Textarea
                            id="new-questions"
                            value={newConfigData.conversation_flow.questions?.join("\n") || ""}
                            onChange={(e) =>
                              setNewConfigData({
                                ...newConfigData,
                                conversation_flow: {
                                  ...newConfigData.conversation_flow,
                                  questions: e.target.value.split("\n").filter((q) => q.trim()),
                                },
                              })
                            }
                            placeholder="Enter questions, one per line"
                            rows={4}
                            className="mt-2 input-framed focus:ring-primary/50"
                          />
                        </div>

                        <div>
                          <Label htmlFor="new-closing" className="text-sm font-medium text-foreground">
                            Closing Message
                          </Label>
                          <Textarea
                            id="new-closing"
                            value={newConfigData.conversation_flow.closing}
                            onChange={(e) =>
                              setNewConfigData({
                                ...newConfigData,
                                conversation_flow: {
                                  ...newConfigData.conversation_flow,
                                  closing: e.target.value,
                                },
                              })
                            }
                            placeholder="Enter the closing message"
                            rows={2}
                            className="mt-2 input-framed focus:ring-primary/50"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsNewConfigModalOpen(false)
                      setNewConfigData({
                        name: "",
                        system_prompt: "You are a professional AI assistant calling drivers about their loads.",
                        conversation_flow: {
                          greeting: "Hello, this is an automated call regarding your load.",
                          questions: ["What is the current status of your load?"],
                          closing: "Thank you for the update.",
                          use_node_based: false,
                          node_based_flow: {
                            global_prompt: "You are a professional dispatch agent calling drivers for load check-ins.",
                            start_node_id: "",
                            nodes: [],
                            default_dynamic_variables: {
                              driver_name: "Driver",
                              load_number: "Unknown",
                            },
                          },
                        },
                        voice_settings: {
                          voice: "professional",
                          speed: "normal",
                          language: "en-US",
                        },
                      })
                    }}
                    className="glass-effect"
                  >
                    Cancel
                  </Button>
                  <Button onClick={createNewConfig} className="gradient-primary">
                    Create Configuration
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            {isEditing && (
              <Button onClick={saveConfig} size="lg" variant="secondary" className="glass-effect">
                <Save className="h-4 w-4 mr-2" />
                Save
              </Button>
            )}
          </div>
        </div>
        {retellStatus === "not_configured" && (
          <div className="mt-4 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-yellow-400 mt-0.5" />
              <div>
                <h4 className="text-sm font-medium text-yellow-400">Retell API Not Configured</h4>
                <p className="text-sm text-yellow-300/80 mt-1">
                  To enable Retell AI integration, add the{" "}
                  <code className="bg-yellow-500/20 px-1 rounded">NEXT_PUBLIC_RETELL_API_URL</code> environment variable
                  in your Project Settings.
                </p>
                <p className="text-xs text-yellow-300/60 mt-2">
                  Example: <code className="bg-yellow-500/20 px-1 rounded">https://your-retell-api.com</code>
                </p>
              </div>
            </div>
          </div>
        )}
        {retellStatus === "offline" && retellError && (
          <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
            <div className="flex items-start gap-3">
              <CloudOff className="h-5 w-5 text-red-400 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <h4 className="text-sm font-medium text-red-400">Retell API Connection Failed</h4>
                <div className="text-sm text-red-300/80 mt-1">
                  {retellError.includes("\n") ? (
                    <pre className="whitespace-pre-wrap text-xs bg-red-500/10 p-2 rounded mt-2 border border-red-500/20">
                      {retellError}
                    </pre>
                  ) : (
                    <p>{retellError}</p>
                  )}
                </div>
                <div className="flex gap-2 mt-3">
                  <Button
                    onClick={checkRetellStatus}
                    variant="outline"
                    size="sm"
                    className="border-red-500/20 text-red-400 hover:bg-red-500/10 bg-transparent"
                  >
                    Retry Connection
                  </Button>
                  <Button
                    onClick={() => {
                      const status = RetellApiClient.getConfigurationStatus()
                      alert(`Configuration Help:\n\n${status.suggestions.map((s) => `• ${s}`).join("\n")}`)
                    }}
                    variant="outline"
                    size="sm"
                    className="border-red-500/20 text-red-400 hover:bg-red-500/10 bg-transparent"
                  >
                    Help
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </CardHeader>
      <CardContent className="p-8 space-y-8">
        <div className="flex gap-3 flex-wrap">
          {configs.map((config) => (
            <div key={config.id} className="flex items-center gap-2">
              <Badge
                variant={selectedConfig?.id === config.id ? "default" : "secondary"}
                className={`cursor-pointer px-4 py-2 text-sm font-medium transition-all duration-200 ${
                  selectedConfig?.id === config.id
                    ? "gradient-primary glow-primary text-white"
                    : "glass-effect hover:bg-accent/50"
                }`}
                onClick={() => {
                  setSelectedConfig(config)
                  setIsEditing(false)
                }}
              >
                {config.name}
              </Badge>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="glass-effect border-border/50">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Configuration</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to delete "{config.name}"? This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="glass-effect">Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => deleteConfig(config.id)}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          ))}
        </div>

        {selectedConfig && (
          <div className="space-y-8">
            {/* Node-Based Flow Toggle for Existing Configs */}
            <div className="flex items-center justify-between p-4 section-frame rounded-xl border border-border/50">
              <div>
                <h3 className="text-lg font-semibold text-foreground">Conversation Flow Type</h3>
                <p className="text-sm text-muted-foreground">
                  Choose between simple linear flow or advanced node-based conversation flow
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Label htmlFor="existing-use-node-based" className="text-sm font-medium">
                  Use Node-Based Flow
                </Label>
                <Switch
                  id="existing-use-node-based"
                  checked={selectedConfig.conversation_flow.use_node_based || false}
                  onCheckedChange={(checked) => {
                    setSelectedConfig({
                      ...selectedConfig,
                      conversation_flow: {
                        ...selectedConfig.conversation_flow,
                        use_node_based: checked,
                        node_based_flow: checked
                          ? selectedConfig.conversation_flow.node_based_flow || {
                              global_prompt: selectedConfig.system_prompt,
                              start_node_id: "",
                              nodes: [],
                              default_dynamic_variables: {
                                driver_name: "Driver",
                                load_number: "Unknown",
                              },
                            }
                          : undefined,
                      },
                    })
                    setIsEditing(true)
                  }}
                />
                <Network className="h-4 w-4 text-muted-foreground" />
              </div>
            </div>

            {selectedConfig.conversation_flow.use_node_based ? (
              <div className="section-frame p-6 rounded-xl border border-border/50">
                <h3 className="text-lg font-semibold mb-4 text-foreground flex items-center gap-2">
                  <Network className="h-5 w-5" />
                  Node-Based Conversation Flow
                </h3>
                <NodeEditor
                  flow={selectedConfig.conversation_flow.node_based_flow!}
                  onChange={(flow) => {
                    setSelectedConfig({
                      ...selectedConfig,
                      conversation_flow: {
                        ...selectedConfig.conversation_flow,
                        node_based_flow: flow,
                      },
                    })
                    setIsEditing(true)
                  }}
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                {/* Basic Settings */}
                <div className="space-y-6">
                  <div className="section-frame p-6 rounded-xl border border-border/50">
                    <h3 className="text-lg font-semibold mb-4 text-foreground">Basic Settings</h3>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="config-name" className="text-sm font-medium text-foreground">
                          Configuration Name
                        </Label>
                        <Input
                          id="config-name"
                          value={selectedConfig.name}
                          onChange={(e) => {
                            setSelectedConfig({ ...selectedConfig, name: e.target.value })
                            setIsEditing(true)
                          }}
                          placeholder="Enter configuration name"
                          className="mt-2 input-framed focus:ring-primary/50"
                        />
                      </div>

                      <div>
                        <Label htmlFor="system-prompt" className="text-sm font-medium text-foreground">
                          System Prompt
                        </Label>
                        <Textarea
                          id="system-prompt"
                          value={selectedConfig.system_prompt}
                          onChange={(e) => {
                            setSelectedConfig({ ...selectedConfig, system_prompt: e.target.value })
                            setIsEditing(true)
                          }}
                          placeholder="Enter the system prompt for the AI agent"
                          rows={5}
                          className="mt-2 input-framed focus:ring-primary/50"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="voice" className="text-sm font-medium text-foreground">
                            Voice Type
                          </Label>
                          <Select
                            value={selectedConfig.voice_settings.voice}
                            onValueChange={(value) => {
                              setSelectedConfig({
                                ...selectedConfig,
                                voice_settings: { ...selectedConfig.voice_settings, voice: value },
                              })
                              setIsEditing(true)
                            }}
                          >
                            <SelectTrigger className="mt-2 input-framed">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="glass-effect border-border/50">
                              <SelectItem value="professional">Professional</SelectItem>
                              <SelectItem value="friendly">Friendly</SelectItem>
                              <SelectItem value="formal">Formal</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label htmlFor="speed" className="text-sm font-medium text-foreground">
                            Speech Speed
                          </Label>
                          <Select
                            value={selectedConfig.voice_settings.speed}
                            onValueChange={(value) => {
                              setSelectedConfig({
                                ...selectedConfig,
                                voice_settings: { ...selectedConfig.voice_settings, speed: value },
                              })
                              setIsEditing(true)
                            }}
                          >
                            <SelectTrigger className="mt-2 input-framed">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="glass-effect border-border/50">
                              <SelectItem value="slow">Slow</SelectItem>
                              <SelectItem value="normal">Normal</SelectItem>
                              <SelectItem value="fast">Fast</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Simple Conversation Flow */}
                  <div className="section-frame p-6 rounded-xl border border-border/50">
                    <h3 className="text-lg font-semibold mb-4 text-foreground">Conversation Flow</h3>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="greeting" className="text-sm font-medium text-foreground">
                          Greeting Message
                        </Label>
                        <Textarea
                          id="greeting"
                          value={selectedConfig.conversation_flow.greeting || ""}
                          onChange={(e) => {
                            setSelectedConfig({
                              ...selectedConfig,
                              conversation_flow: {
                                ...selectedConfig.conversation_flow,
                                greeting: e.target.value,
                              },
                            })
                            setIsEditing(true)
                          }}
                          placeholder="Enter the greeting message"
                          rows={3}
                          className="mt-2 input-framed focus:ring-primary/50"
                        />
                      </div>

                      <div>
                        <Label htmlFor="questions" className="text-sm font-medium text-foreground">
                          Key Questions (one per line)
                        </Label>
                        <Textarea
                          id="questions"
                          value={selectedConfig.conversation_flow.questions?.join("\n") || ""}
                          onChange={(e) => {
                            setSelectedConfig({
                              ...selectedConfig,
                              conversation_flow: {
                                ...selectedConfig.conversation_flow,
                                questions: e.target.value.split("\n").filter((q) => q.trim()),
                              },
                            })
                            setIsEditing(true)
                          }}
                          placeholder="Enter questions, one per line"
                          rows={5}
                          className="mt-2 input-framed focus:ring-primary/50"
                        />
                      </div>

                      <div>
                        <Label htmlFor="closing" className="text-sm font-medium text-foreground">
                          Closing Message
                        </Label>
                        <Textarea
                          id="closing"
                          value={selectedConfig.conversation_flow.closing || ""}
                          onChange={(e) => {
                            setSelectedConfig({
                              ...selectedConfig,
                              conversation_flow: {
                                ...selectedConfig.conversation_flow,
                                closing: e.target.value,
                              },
                            })
                            setIsEditing(true)
                          }}
                          placeholder="Enter the closing message"
                          rows={3}
                          className="mt-2 input-framed focus:ring-primary/50"
                        />
                      </div>
                    </div>
                  </div>
                </div>
                {/* Preview Section */}
                <div className="space-y-6">
                  <div className="section-frame p-6 rounded-xl border border-border/50">
                    <h3 className="text-lg font-semibold mb-4 text-foreground">Configuration Preview</h3>
                    <div className="space-y-3 text-sm">
                      <div>
                        <span className="font-medium text-foreground">Voice:</span>{" "}
                        <span className="text-muted-foreground capitalize">{selectedConfig.voice_settings.voice}</span>
                      </div>
                      <div>
                        <span className="font-medium text-foreground">Speed:</span>{" "}
                        <span className="text-muted-foreground capitalize">{selectedConfig.voice_settings.speed}</span>
                      </div>
                      <div>
                        <span className="font-medium text-foreground">Questions:</span>{" "}
                        <span className="text-muted-foreground">
                          {selectedConfig.conversation_flow.questions?.length || 0} configured
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
