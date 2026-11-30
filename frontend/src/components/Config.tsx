import { useEffect, useState, type FormEvent } from "react"
import axios from "axios"
import { Send, CheckCircle2, AlertCircle } from "lucide-react"
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "./ui/button"
import { configSchema, getDefaultConfig, type Nodedefine } from "@/lib/node-definitions"
import { useWorkflowstore, API_BASE } from "@/store"
import { ScheduleConfigBuilder } from "./ScheduleConfigBuilder"

export function Config({
    open,
    onclose,
    node,
}: {
    open: boolean
    onclose: () => void
    node: Nodedefine | null
}) {
    const updateNodeConfig = useWorkflowstore((state) => state.updateNodeConfig)
    const credentials = useWorkflowstore((state) => state.credentials || {})
    const [formValues, setFormValues] = useState<Record<string, string>>({})
    const token = useWorkflowstore((state) => state.token)
    const [telegramLoading, setTelegramLoading] = useState(false)
    const [telegramMsg, setTelegramMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
    const [botLink, setBotLink] = useState<string>("https://t.me/HardikPaliwalBot")
    const [connectCode, setConnectCode] = useState<string>("")

    useEffect(() => {
        if (!open) return
        const fetchCode = async () => {
            const userToken = token || localStorage.getItem("token")
            if (!userToken) return
            try {
                const res = await axios.get(`${API_BASE}/telegram/connect-code`, {
                    headers: { Authorization: userToken }
                })
                if (res.data.connectCode) setConnectCode(res.data.connectCode)
                if (res.data.deepLink) setBotLink(res.data.deepLink)
            } catch {}
        }
        fetchCode()
    }, [open, token])

    const handleDetectTelegramChat = async () => {
        setTelegramLoading(true)
        setTelegramMsg(null)
        try {
            const url = connectCode
                ? `${API_BASE}/telegram/updates?code=${encodeURIComponent(connectCode)}`
                : `${API_BASE}/telegram/updates`
            const res = await axios.get(url)
            if (res.data.botLink) setBotLink(res.data.botLink)
            const targetChat = res.data.matchedChat || (res.data.chats && res.data.chats.length > 0 ? res.data.chats[0] : null)
            if (targetChat) {
                handleChange("chatId", targetChat.chatId)
                setTelegramMsg({
                    type: 'success',
                    text: `✓ Uniquely paired to ${targetChat.name}${targetChat.username ? ` (@${targetChat.username})` : ''} (Chat ID: ${targetChat.chatId})!`
                })
            } else {
                setTelegramMsg({
                    type: 'error',
                    text: `No matching Start command found for your code (${connectCode || 'pairing token'}). Please tap "Open Bot" and click Start in Telegram!`
                })
            }
        } catch (err: any) {
            setTelegramMsg({
                type: 'error',
                text: err?.response?.data?.message || err?.message || 'Failed to check Telegram updates.'
            })
        } finally {
            setTelegramLoading(false)
        }
    }

    const handleTestTelegram = async () => {
        if (!formValues.chatId) {
            setTelegramMsg({ type: 'error', text: 'Please enter or detect a Chat ID first.' })
            return
        }
        setTelegramLoading(true)
        setTelegramMsg(null)
        try {
            const res = await axios.post(`${API_BASE}/telegram/test`, {
                chatId: formValues.chatId,
                message: formValues.message || '🔔 Test notification from NodeFlow Workflow Orchestrator!',
            })
            setTelegramMsg({ type: 'success', text: res.data.message || 'Test notification sent to Telegram!' })
        } catch (err: any) {
            setTelegramMsg({
                type: 'error',
                text: err?.response?.data?.message || err?.message || 'Failed to send test message.'
            })
        } finally {
            setTelegramLoading(false)
        }
    }

    const schema = node?.data?.label ? configSchema[node.data.label] : undefined
    const execution = node?.data?.execution

    const getCredentialHint = (nodeLabel: string, fieldKey: string): string | null => {
        if (nodeLabel === "AI Chatbot" && fieldKey === "apikey") {
            return credentials.geminiApiKey || credentials.groqApiKey ? "Saved AI API key in Credentials tab" : null
        }
        if (nodeLabel === "AI Extractor" && fieldKey === "apikey") {
            return credentials.geminiApiKey || credentials.groqApiKey ? "Saved AI API key in Credentials tab" : null
        }
        if ((nodeLabel === "Telegram Bot" || nodeLabel === "Telegram") && fieldKey === "chatId") {
            return credentials.telegramChatId ? `Connected personal chat (ID: ${credentials.telegramChatId}) active` : null
        }
        if (nodeLabel === "Notion" && (fieldKey === "pageUrl" || fieldKey === "databaseId")) {
            return credentials.notionConnected || credentials.notionApiKey ? "Notion connected in Credentials panel" : null
        }
        if (nodeLabel === "Database Query" && fieldKey === "connectionString") {
            return credentials.mongoUri ? "Saved MongoDB URI in Credentials tab" : null
        }
        return null
    }

    useEffect(() => {
        if (!open || !node) return
        const defaults = getDefaultConfig(node.data.label)
        const existingConfig = node.data?.config ?? {}
        const merged: Record<string, string> = { ...defaults }

        for (const [key, val] of Object.entries(existingConfig)) {
            if (val === undefined || val === null) continue
            merged[key] = typeof val === "object" ? JSON.stringify(val, null, 2) : String(val)
        }

        setFormValues(merged)
    }, [open, node])

    const handleChange = (key: string, value: string) => {
        setFormValues((prev) => ({
            ...prev,
            [key]: value,
        }))
    }

    const handleSave = (e: FormEvent) => {
        e.preventDefault()
        if (!node) return
        updateNodeConfig(node.id, formValues)
        onclose()
    }

    return (
        <Sheet open={open} onOpenChange={(isOpen) => { if (!isOpen) onclose() }}>
            <SheetContent className="overflow-auto px-4" side="right">
                <SheetHeader>
                    <SheetTitle className="font-bold">
                        {node?.data?.label ? `${node.data.label} Configurations` : "Configurations"}
                    </SheetTitle>
                    <SheetDescription>
                        Set node configurations and inspect execution output.
                    </SheetDescription>
                </SheetHeader>

                <form onSubmit={handleSave} className="flex flex-1 flex-col">
                    {node && schema ? (
                        <div className="py-6 space-y-5">
                            {Object.entries(schema).map(([key, field]) => (
                                <div key={key} className="flex flex-col space-y-2">
                                    <label
                                        htmlFor={`config-${key}`}
                                        className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                                    >
                                        {key === "expression" && node.data.label === "Schedule Trigger" ? "Schedule Timer Builder" : key}
                                    </label>

                                    {node.data.label === "Schedule Trigger" && key === "expression" ? (
                                        <ScheduleConfigBuilder
                                            value={formValues.expression ?? "0 8 * * *"}
                                            descriptionValue={formValues.description}
                                            onChange={(expr, desc) => {
                                                setFormValues((prev) => ({
                                                    ...prev,
                                                    expression: expr,
                                                    description: desc,
                                                }))
                                            }}
                                        />
                                    ) : field.type === "input" ? (
                                        <input
                                            id={`config-${key}`}
                                            type="text"
                                            value={formValues[key] ?? ""}
                                            onChange={(e) => handleChange(key, e.target.value)}
                                            placeholder={field.placeholder ?? `Enter ${key}`}
                                            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
                                        />
                                    ) : null}

                                    {/* Telegram Helper Card */}
                                    {(node.data.label === "Telegram Bot" || node.data.label === "Telegram") && key === "chatId" && (
                                        <div className="rounded-xl border border-sky-200/80 bg-sky-50/70 p-3 text-xs space-y-2 mt-1">
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold text-sky-950 flex items-center gap-1.5">
                                                    <Send className="h-3.5 w-3.5 text-sky-600" />
                                                    Telegram Setup Guide
                                                </span>
                                                <a
                                                    href={botLink}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-sky-700 transition"
                                                >
                                                    Open @HardikPaliwalBot ↗
                                                </a>
                                            </div>
                                            <p className="text-[11px] text-slate-600 leading-relaxed">
                                                1. Open the bot on Telegram and tap <strong>Start</strong>.<br />
                                                2. Click <strong>Detect My Chat ID</strong> to automatically read your numerical ID.
                                            </p>

                                            <div className="flex items-center gap-2 pt-1 flex-wrap">
                                                <button
                                                    type="button"
                                                    disabled={telegramLoading}
                                                    onClick={handleDetectTelegramChat}
                                                    className="h-7 px-3 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-[11px] cursor-pointer disabled:opacity-50 transition"
                                                >
                                                    {telegramLoading ? "Detecting..." : "Detect My Chat ID"}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={telegramLoading || !formValues.chatId}
                                                    onClick={handleTestTelegram}
                                                    className="h-7 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-[11px] cursor-pointer disabled:opacity-50 transition"
                                                >
                                                    Send Test Message
                                                </button>
                                            </div>

                                            {telegramMsg && (
                                                <div
                                                    className={`p-2 rounded-lg text-[11px] flex items-start gap-1.5 ${
                                                        telegramMsg.type === "success"
                                                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                                            : "bg-amber-50 text-amber-800 border border-amber-200"
                                                    }`}
                                                >
                                                    {telegramMsg.type === "success" ? (
                                                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                                    ) : (
                                                        <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                                                    )}
                                                    <span>{telegramMsg.text}</span>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {getCredentialHint(node.data.label, key) && !formValues[key] && (
                                        <span className="text-[11px] font-medium text-emerald-600">
                                            ✓ {getCredentialHint(node.data.label, key)} (active automatically)
                                        </span>
                                    )}

                                    {field.type === "textarea" && (
                                        <textarea
                                            id={`config-${key}`}
                                            value={formValues[key] ?? ""}
                                            onChange={(e) => handleChange(key, e.target.value)}
                                            placeholder={field.placeholder ?? `Enter ${key}`}
                                            className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
                                        />
                                    )}

                                    {field.type === "select" && (
                                        <select
                                            id={`config-${key}`}
                                            value={formValues[key] ?? field.defaultValue ?? ""}
                                            onChange={(e) => handleChange(key, e.target.value)}
                                            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
                                        >
                                            {field.options?.map((option) => (
                                                <option key={option.value} value={option.value}>
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="py-4 text-sm text-muted-foreground">
                            No configurable fields for this node.
                        </p>
                    )}

                    {execution && execution.status !== "idle" && (
                        <div className="mb-4 rounded-md border p-3">
                            <div className="mb-2 flex items-center justify-between">
                                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Last Execution
                                </span>
                                <span
                                    className={`rounded px-2 py-0.5 text-xs font-medium ${
                                        execution.status === "success"
                                            ? "bg-green-100 text-green-800"
                                            : execution.status === "failed"
                                              ? "bg-red-100 text-red-800"
                                              : execution.status === "skipped"
                                                ? "bg-slate-200 text-slate-700"
                                                : "bg-blue-100 text-blue-800"
                                    }`}
                                >
                                    {execution.status}
                                </span>
                            </div>

                            {execution.status === "skipped" && (
                                <p className="text-xs text-muted-foreground">
                                    Skipped because an upstream condition routed to another branch.
                                </p>
                            )}

                            {execution.status === "failed" && execution.error && (
                                <div className="rounded bg-red-50 p-2 text-xs text-red-700 whitespace-pre-wrap break-words">
                                    {execution.error}
                                </div>
                            )}

                            {execution.status === "success" && (
                                <>
                                    {typeof execution.output === "object" &&
                                        execution.output !== null &&
                                        (execution.output as any).simulated === true && (
                                            <div className="mb-2 rounded bg-amber-50 border border-amber-200 p-2 text-xs text-amber-800">
                                                <strong>⚠️ Dry-run Simulation:</strong> No live email was dispatched. BREVO_API_KEY was not configured in the backend .env file.
                                                <p className="mt-1 text-[11px] text-amber-700">
                                                    Add <code>BREVO_API_KEY</code> to <code>backend/.env</code> to dispatch live emails from <code>webflow.orchestrator@gmail.com</code>.
                                                </p>
                                            </div>
                                        )}
                                    {typeof execution.output === "object" &&
                                        execution.output !== null &&
                                        (execution.output as any).provider === "brevo" && (
                                            <div className="mb-2 rounded bg-emerald-50 border border-emerald-200 p-2 text-xs text-emerald-800">
                                                <strong>✓ Live Email Dispatched via Brevo!</strong>
                                                <p className="mt-0.5 text-[11px] font-mono text-emerald-900">
                                                    Message ID: {(execution.output as any).messageId}
                                                </p>
                                                <p className="mt-1 text-[11px] text-emerald-700">
                                                    If not in your inbox, check your <strong>Spam / Junk</strong> folder, or verify that <code>webflow.orchestrator@gmail.com</code> is confirmed under Senders in your Brevo account (app.brevo.com/senders).
                                                </p>
                                            </div>
                                        )}
                                    <pre className="max-h-60 overflow-auto rounded bg-slate-950 p-2.5 text-xs text-slate-100 whitespace-pre-wrap break-words">
                                        {typeof execution.output === "string"
                                            ? execution.output
                                            : JSON.stringify(execution.output, null, 2)}
                                    </pre>
                                </>
                            )}

                            {execution.status === "executing" && (
                                <p className="text-xs text-blue-600">Executing node...</p>
                            )}
                        </div>
                    )}

                    <SheetFooter className="flex-row justify-end gap-2">
                        <SheetClose render={<Button type="button" variant="outline">Close</Button>} />
                        {schema && (
                            <Button type="submit" variant="default">
                                Save
                            </Button>
                        )}
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    )
}
