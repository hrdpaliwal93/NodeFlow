import { useState, useEffect } from "react"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Button } from "./ui/button"
import { useWorkflowstore, type WorkflowCredentials, API_BASE } from "@/store"
import {
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  Sparkles,
  Send,
  FileText,
  Database,
  Trash2,
  Info,
  ExternalLink,
  Unlink,
  ChevronDown,
  ChevronUp,
  Loader2,
  Check,
} from "lucide-react"

export default function CredentialsSheet() {
  const credentials = useWorkflowstore((state) => state.credentials || {})
  const setCredential = useWorkflowstore((state) => state.setCredential)
  const saveCredentialsToBackend = useWorkflowstore((state) => state.saveCredentialsToBackend)
  const disconnectNotion = useWorkflowstore((state) => state.disconnectNotion)
  const clearCredentials = useWorkflowstore((state) => state.clearCredentials)
  const token = useWorkflowstore((state) => state.token)
  const isLoadingCredentials = useWorkflowstore((state) => state.isLoadingCredentials)

  const [formState, setFormState] = useState<WorkflowCredentials>({ ...credentials })
  const [visibleFields, setVisibleFields] = useState<Record<string, boolean>>({})
  const [saveStatus, setSaveStatus] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [showManualNotion, setShowManualNotion] = useState(false)

  useEffect(() => {
    setFormState({ ...credentials })
  }, [credentials])

  const toggleVisibility = (key: string) => {
    setVisibleFields((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const handleChange = (key: keyof WorkflowCredentials, value: string) => {
    setFormState((prev) => ({ ...prev, [key]: value }))
    setCredential(String(key), value)
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await saveCredentialsToBackend(formState)
      setSaveStatus("Credentials saved to your profile successfully!")
      setTimeout(() => setSaveStatus(null), 3000)
    } catch (err: any) {
      setSaveStatus(err.message || "Failed to save credentials")
      setTimeout(() => setSaveStatus(null), 4000)
    } finally {
      setIsSaving(false)
    }
  }

  const handleConnectNotion = () => {
    const userToken = token || localStorage.getItem("token")
    if (!userToken) {
      alert("Please log in before connecting Notion.")
      return
    }
    const width = 600
    const height = 700
    const left = window.screen.width / 2 - width / 2
    const top = window.screen.height / 2 - height / 2
    window.open(
      `${API_BASE}/auth/notion?token=${encodeURIComponent(userToken)}`,
      "NotionAuth",
      `width=${width},height=${height},top=${top},left=${left},toolbar=no,menubar=no,location=no,status=no`
    )
  }

  const handleDisconnectNotion = async () => {
    if (window.confirm("Are you sure you want to disconnect your Notion workspace?")) {
      await disconnectNotion()
      setFormState((prev) => ({
        ...prev,
        notionApiKey: "",
        notionConnected: false,
        notionWorkspaceName: "",
      }))
      setSaveStatus("Notion disconnected.")
      setTimeout(() => setSaveStatus(null), 3000)
    }
  }

  const handleClearAll = () => {
    if (window.confirm("Are you sure you want to clear all your saved credentials?")) {
      clearCredentials()
      setFormState({
        geminiApiKey: "",
        groqApiKey: "",
        telegramBotToken: "",
        notionApiKey: "",
        notionDatabaseId: "",
        mongoUri: "",
        notionConnected: false,
        notionWorkspaceName: "",
      })
      saveCredentialsToBackend({
        geminiApiKey: "",
        groqApiKey: "",
        telegramBotToken: "",
        notionApiKey: "",
        notionDatabaseId: "",
        mongoUri: "",
      }).catch(() => {})
      setSaveStatus("All credentials cleared for your profile.")
      setTimeout(() => setSaveStatus(null), 3000)
    }
  }

  const isNotionConnected = Boolean(formState.notionConnected || (typeof formState.notionApiKey === "string" && formState.notionApiKey.trim().length > 0))

  const configuredCount = Object.entries(formState).filter(([k, v]) => {
    if (k === "notionConnected" || k === "notionWorkspaceName" || k === "notionWorkspaceIcon") return false
    return typeof v === "string" && v.trim().length > 0
  }).length + (isNotionConnected ? 1 : 0)

  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button variant="outline" className="flex items-center gap-1.5 border-dashed">
            <KeyRound className="h-4 w-4 text-amber-500" />
            <span>Credentials</span>
            {configuredCount > 0 && (
              <span className="ml-1 rounded-full bg-emerald-100 px-1.5 py-0.2 text-[10px] font-semibold text-emerald-800">
                {configuredCount}
              </span>
            )}
          </Button>
        }
      />
      <SheetContent className="overflow-y-auto px-5 w-full sm:max-w-lg" side="right">
        <SheetHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <SheetTitle className="text-base font-bold">User Credentials &amp; Integrations</SheetTitle>
              <SheetDescription className="text-xs">
                Private to your account. Stored securely and isolated per user.
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* User Isolation Info */}
        <div className="my-3 rounded-lg border border-blue-100 bg-blue-50/70 p-3 text-xs text-blue-900">
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
            <p className="leading-relaxed">
              Your credentials are saved to your personal database profile and never shared with other users.
            </p>
          </div>
        </div>

        {/* System Managed Features Info */}
        <div className="mb-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px] text-slate-600">
          <span className="font-semibold text-slate-800">Platform Features (No setup needed):</span>
          <div className="mt-1 flex flex-wrap gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 rounded bg-slate-200/80 px-1.5 py-0.5 text-slate-700">
              <Check className="h-3 w-3 text-emerald-600" /> Email (Brevo)
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-slate-200/80 px-1.5 py-0.5 text-slate-700">
              <Check className="h-3 w-3 text-emerald-600" /> Web Search (Tavily)
            </span>
          </div>
        </div>

        {saveStatus && (
          <div className="mb-2 flex items-center gap-2 rounded-md bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            {saveStatus}
          </div>
        )}

        {isLoadingCredentials && (
          <div className="mb-2 flex items-center gap-2 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-500" />
            Loading your credentials from account...
          </div>
        )}

        <div className="space-y-5 py-2">
          {/* Notion Section */}
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                <FileText className="h-3.5 w-3.5 text-slate-800" />
                <span>Notion Integration</span>
              </div>
              {isNotionConnected ? (
                <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Connected
                </span>
              ) : (
                <span className="text-[10px] text-slate-500 font-medium">Not connected</span>
              )}
            </div>

            <p className="text-[11px] text-slate-500">
              Connect your Notion workspace to automatically append workflow content and create pages using the official Notion SDK.
            </p>

            {isNotionConnected ? (
              <div className="rounded-md border border-emerald-200 bg-emerald-50/60 p-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-emerald-900">
                    {formState.notionWorkspaceName ? `Workspace: ${formState.notionWorkspaceName}` : "Connected to Notion"}
                  </p>
                  <p className="text-[11px] text-emerald-700">
                    Authenticated with official Notion SDK
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDisconnectNotion}
                  className="h-7 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 border-red-200"
                >
                  <Unlink className="h-3 w-3 mr-1" /> Disconnect
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <Button
                  type="button"
                  onClick={handleConnectNotion}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center gap-2 text-xs font-medium h-9"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Connect with Notion</span>
                </Button>
                <p className="text-[10px] text-center text-slate-500">
                  Select which pages to share with AI Workflow in the Notion authorization popup.
                </p>
              </div>
            )}

            {/* Default Page or Database ID */}
            <div className="space-y-1 pt-1">
              <label className="text-xs font-medium text-slate-700 flex items-center justify-between">
                <span>Default Page URL or ID</span>
                {formState.notionDatabaseId && (
                  <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Set
                  </span>
                )}
              </label>
              <input
                type="text"
                value={formState.notionDatabaseId ?? ""}
                onChange={(e) => handleChange("notionDatabaseId", e.target.value)}
                placeholder="https://www.notion.so/Page-Name-... or 32-char ID"
                className="h-9 w-full rounded-md border border-input bg-white px-3 text-xs shadow-sm font-mono"
              />
              <p className="text-[10px] text-slate-400">
                Optional default page or database used if not specified inside a Notion node.
              </p>
            </div>

            {/* Manual Token Collapsible for Advanced Users */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowManualNotion(!showManualNotion)}
                className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-800 transition"
              >
                {showManualNotion ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                <span>Advanced: Manual Internal Integration Token</span>
              </button>

              {showManualNotion && (
                <div className="mt-2 space-y-1.5 rounded-md border border-slate-200 bg-white p-2.5">
                  <label className="text-[11px] font-medium text-slate-600">
                    Notion Internal Secret (PAT)
                  </label>
                  <div className="relative">
                    <input
                      type={visibleFields["notionApiKey"] ? "text" : "password"}
                      value={typeof formState.notionApiKey === "string" ? formState.notionApiKey : ""}
                      onChange={(e) => handleChange("notionApiKey", e.target.value)}
                      placeholder="ntn_... or secret_..."
                      className="h-8 w-full rounded-md border border-input bg-white px-3 pr-9 text-xs shadow-sm font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => toggleVisibility("notionApiKey")}
                      className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-600"
                    >
                      {visibleFields["notionApiKey"] ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Useful if your workspace uses internal integration tokens rather than public OAuth.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* AI Providers Section */}
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              <Sparkles className="h-3.5 w-3.5 text-purple-600" />
              <span>AI LLM Providers</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Powers AI Chatbot and AI Extractor nodes.
            </p>

            {/* Gemini */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 flex items-center justify-between">
                <span>Google Gemini API Key</span>
                {formState.geminiApiKey && (
                  <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Configured
                  </span>
                )}
              </label>
              <div className="relative">
                <input
                  type={visibleFields["geminiApiKey"] ? "text" : "password"}
                  value={formState.geminiApiKey ?? ""}
                  onChange={(e) => handleChange("geminiApiKey", e.target.value)}
                  placeholder="AIzaSy..."
                  className="h-9 w-full rounded-md border border-input bg-white px-3 pr-10 text-xs shadow-sm font-mono"
                />
                <button
                  type="button"
                  onClick={() => toggleVisibility("geminiApiKey")}
                  className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
                >
                  {visibleFields["geminiApiKey"] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Groq */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 flex items-center justify-between">
                <span>Groq API Key (Llama 3)</span>
                {formState.groqApiKey && (
                  <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Configured
                  </span>
                )}
              </label>
              <div className="relative">
                <input
                  type={visibleFields["groqApiKey"] ? "text" : "password"}
                  value={formState.groqApiKey ?? ""}
                  onChange={(e) => handleChange("groqApiKey", e.target.value)}
                  placeholder="gsk_..."
                  className="h-9 w-full rounded-md border border-input bg-white px-3 pr-10 text-xs shadow-sm font-mono"
                />
                <button
                  type="button"
                  onClick={() => toggleVisibility("groqApiKey")}
                  className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
                >
                  {visibleFields["groqApiKey"] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Telegram Section */}
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              <Send className="h-3.5 w-3.5 text-sky-500" />
              <span>Telegram Bot</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Sends automated messages and alerts to Telegram channels/users.
            </p>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 flex items-center justify-between">
                <span>Telegram Bot Token</span>
                {formState.telegramBotToken && (
                  <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Configured
                  </span>
                )}
              </label>
              <div className="relative">
                <input
                  type={visibleFields["telegramBotToken"] ? "text" : "password"}
                  value={formState.telegramBotToken ?? ""}
                  onChange={(e) => handleChange("telegramBotToken", e.target.value)}
                  placeholder="123456:ABC-DEF..."
                  className="h-9 w-full rounded-md border border-input bg-white px-3 pr-10 text-xs shadow-sm font-mono"
                />
                <button
                  type="button"
                  onClick={() => toggleVisibility("telegramBotToken")}
                  className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
                >
                  {visibleFields["telegramBotToken"] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Database Section */}
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              <Database className="h-3.5 w-3.5 text-emerald-700" />
              <span>MongoDB Database</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Default connection string for Database Query nodes.
            </p>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 flex items-center justify-between">
                <span>Connection URI</span>
                {formState.mongoUri && (
                  <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Configured
                  </span>
                )}
              </label>
              <div className="relative">
                <input
                  type={visibleFields["mongoUri"] ? "text" : "password"}
                  value={formState.mongoUri ?? ""}
                  onChange={(e) => handleChange("mongoUri", e.target.value)}
                  placeholder="mongodb+srv://user:pass@cluster.mongodb.net/..."
                  className="h-9 w-full rounded-md border border-input bg-white px-3 pr-10 text-xs shadow-sm font-mono"
                />
                <button
                  type="button"
                  onClick={() => toggleVisibility("mongoUri")}
                  className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
                >
                  {visibleFields["mongoUri"] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        <SheetFooter className="mt-4 flex flex-row items-center justify-between gap-2 border-t pt-4">
          <Button
            type="button"
            variant="ghost"
            onClick={handleClearAll}
            className="text-xs text-red-600 hover:bg-red-50 hover:text-red-700 flex items-center gap-1"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear All</span>
          </Button>

          <div className="flex items-center gap-2">
            <SheetClose render={<Button variant="outline" size="sm">Close</Button>} />
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={isSaving}
              className="bg-primary text-primary-foreground flex items-center gap-1.5"
            >
              {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Save Credentials</span>
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
