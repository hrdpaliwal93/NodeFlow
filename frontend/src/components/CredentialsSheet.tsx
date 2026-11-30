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
import { useWorkflowstore, type WorkflowCredentials } from "@/store"
import {
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  Sparkles,
  Mail,
  Search,
  Send,
  FileText,
  Database,
  Trash2,
  Info,
} from "lucide-react"

export default function CredentialsSheet() {
  const credentials = useWorkflowstore((state) => state.credentials || {})
  const setCredential = useWorkflowstore((state) => state.setCredential)
  const setCredentials = useWorkflowstore((state) => state.setCredentials)
  const clearCredentials = useWorkflowstore((state) => state.clearCredentials)

  const [formState, setFormState] = useState<WorkflowCredentials>({ ...credentials })
  const [visibleFields, setVisibleFields] = useState<Record<string, boolean>>({})
  const [saveStatus, setSaveStatus] = useState<string | null>(null)

  useEffect(() => {
    setFormState({ ...credentials })
  }, [credentials])

  const toggleVisibility = (key: string) => {
    setVisibleFields((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const handleChange = (key: keyof WorkflowCredentials, value: string) => {
    setFormState((prev) => ({ ...prev, [key]: value }))
    // Auto-sync immediately to Zustand and localStorage so keys are never lost
    setCredential(String(key), value)
  }

  const handleSave = () => {
    setCredentials(formState)
    setSaveStatus("Credentials saved successfully!")
    setTimeout(() => setSaveStatus(null), 3000)
  }

  const handleClearAll = () => {
    if (window.confirm("Are you sure you want to clear all saved credentials?")) {
      clearCredentials()
      setFormState({
        geminiApiKey: "",
        groqApiKey: "",
        tavilyApiKey: "",
        brevoApiKey: "",
        telegramBotToken: "",
        notionApiKey: "",
        notionDatabaseId: "",
        mongoUri: "",
      })
      setSaveStatus("All credentials cleared.")
      setTimeout(() => setSaveStatus(null), 3000)
    }
  }

  const configuredCount = Object.values(formState).filter(
    (v) => typeof v === "string" && v.trim().length > 0
  ).length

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
              <SheetTitle className="text-base font-bold">API Credentials</SheetTitle>
              <SheetDescription className="text-xs">
                Store API keys once to use across all nodes automatically.
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="my-3 rounded-lg border border-blue-100 bg-blue-50/70 p-3 text-xs text-blue-900">
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
            <p className="leading-relaxed">
              Keys are securely saved in your browser and injected into nodes at execution time.
              You can still override keys individually inside any node's config drawer.
            </p>
          </div>
        </div>

        {saveStatus && (
          <div className="mb-2 flex items-center gap-2 rounded-md bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            {saveStatus}
          </div>
        )}

        <div className="space-y-6 py-2">
          {/* Email Section */}
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              <Mail className="h-3.5 w-3.5 text-blue-600" />
              <span>Email Service (Brevo)</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Sends live transactional emails with sender fixed to{" "}
              <code className="rounded bg-slate-200 px-1 text-slate-800">
                webflow.orchestrator@gmail.com
              </code>
              .
            </p>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 flex items-center justify-between">
                <span>Brevo API Key</span>
                {formState.brevoApiKey?.trim() && (
                  <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Configured
                  </span>
                )}
              </label>
              <div className="relative">
                <input
                  type={visibleFields["brevoApiKey"] ? "text" : "password"}
                  value={formState.brevoApiKey ?? ""}
                  onChange={(e) => handleChange("brevoApiKey", e.target.value)}
                  placeholder="xkeysib-..."
                  className="h-9 w-full rounded-md border border-input bg-white px-3 pr-10 text-xs shadow-sm font-mono"
                />
                <button
                  type="button"
                  onClick={() => toggleVisibility("brevoApiKey")}
                  className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
                >
                  {visibleFields["brevoApiKey"] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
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
                {formState.geminiApiKey?.trim() && (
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
                {formState.groqApiKey?.trim() && (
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

          {/* Web Search Section */}
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              <Search className="h-3.5 w-3.5 text-emerald-600" />
              <span>Web Search (Tavily)</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Powers real-time AI web search in Web Search nodes.
            </p>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 flex items-center justify-between">
                <span>Tavily API Key</span>
                {formState.tavilyApiKey?.trim() && (
                  <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Configured
                  </span>
                )}
              </label>
              <div className="relative">
                <input
                  type={visibleFields["tavilyApiKey"] ? "text" : "password"}
                  value={formState.tavilyApiKey ?? ""}
                  onChange={(e) => handleChange("tavilyApiKey", e.target.value)}
                  placeholder="tvly-..."
                  className="h-9 w-full rounded-md border border-input bg-white px-3 pr-10 text-xs shadow-sm font-mono"
                />
                <button
                  type="button"
                  onClick={() => toggleVisibility("tavilyApiKey")}
                  className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
                >
                  {visibleFields["tavilyApiKey"] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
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
                {formState.telegramBotToken?.trim() && (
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

          {/* Notion Section */}
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              <FileText className="h-3.5 w-3.5 text-slate-800" />
              <span>Notion Workspace</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Creates pages or database entries in your Notion workspace.
            </p>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 flex items-center justify-between">
                <span>Notion Integration Secret</span>
                {formState.notionApiKey?.trim() && (
                  <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Configured
                  </span>
                )}
              </label>
              <div className="relative">
                <input
                  type={visibleFields["notionApiKey"] ? "text" : "password"}
                  value={formState.notionApiKey ?? ""}
                  onChange={(e) => handleChange("notionApiKey", e.target.value)}
                  placeholder="secret_... or ntn_..."
                  className="h-9 w-full rounded-md border border-input bg-white px-3 pr-10 text-xs shadow-sm font-mono"
                />
                <button
                  type="button"
                  onClick={() => toggleVisibility("notionApiKey")}
                  className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
                >
                  {visibleFields["notionApiKey"] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700 flex items-center justify-between">
                <span>Default Database / Page ID</span>
                {formState.notionDatabaseId?.trim() && (
                  <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Configured
                  </span>
                )}
              </label>
              <input
                type="text"
                value={formState.notionDatabaseId ?? ""}
                onChange={(e) => handleChange("notionDatabaseId", e.target.value)}
                placeholder="Database ID (32 chars) or page URL"
                className="h-9 w-full rounded-md border border-input bg-white px-3 text-xs shadow-sm font-mono"
              />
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
                {formState.mongoUri?.trim() && (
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
            <Button type="button" size="sm" onClick={handleSave} className="bg-primary text-primary-foreground">
              Save Credentials
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
