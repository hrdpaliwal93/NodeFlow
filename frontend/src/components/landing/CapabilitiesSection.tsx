import { useState } from 'react'
import {
  Sparkles,
  Globe,
  Binary,
  Database,
  GitFork,
  Plug,
  CheckCircle2,
} from 'lucide-react'

export default function CapabilitiesSection() {
  const [selectedCap, setSelectedCap] = useState<number>(0)

  const capabilities = [
    {
      id: 'ai',
      category: 'AI Integration',
      headline: 'Bring intelligence into your workflows',
      description:
        'Connect leading LLM providers (Google Gemini, Groq Llama 3) to summarize research, extract structured JSON schemas, or generate nuanced copy.',
      icon: Sparkles,
      color: 'text-purple-600 bg-purple-50 border-purple-200',
      badge: 'Gemini 1.5 & Groq Llama 3',
      nodes: ['AI Chatbot', 'AI Extractor'],
      codeSample: `// Prompt with dynamic template injection
const prompt = "Analyze the following sources: {{prev.sources}}";
const structuredResult = await gemini.generateContent(prompt);`,
    },
    {
      id: 'api',
      category: 'API Operations',
      headline: 'Connect to external services seamlessly',
      description:
        'Dispatch dynamic HTTP requests with customizable methods, headers, authentication headers, and JSON payloads to bridge any external REST API.',
      icon: Globe,
      color: 'text-blue-600 bg-blue-50 border-blue-200',
      badge: 'REST • JSON • Auth',
      nodes: ['HTTP Request', 'Webhook Trigger'],
      codeSample: `POST https://api.service.com/v1/sync
Headers: { "Authorization": "Bearer {{env.KEY}}" }
Body: { "payload": "{{prev.reply}}" }`,
    },
    {
      id: 'data',
      category: 'Data Processing',
      headline: 'Transform information as it moves',
      description:
        'Parse regex patterns, extract emails/URLs, template strings, or run isolated JavaScript code blocks safely inside a sandboxed VM runtime.',
      icon: Binary,
      color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
      badge: 'Regex • JS Sandbox • Formatter',
      nodes: ['Data Extractor', 'Text Formatter', 'Code Runner'],
      codeSample: `// Sandboxed JavaScript VM execution
const items = input.results.map(r => r.score > 0.8 ? r.title : null).filter(Boolean);
return { topTitles: items };`,
    },
    {
      id: 'database',
      category: 'Database Operations',
      headline: 'Work with structured data stores',
      description:
        'Query, count, insert, or update documents directly inside your MongoDB collections without having to write separate backend database connectors.',
      icon: Database,
      color: 'text-amber-600 bg-amber-50 border-amber-200',
      badge: 'MongoDB Native Queries',
      nodes: ['Database Query'],
      codeSample: `db.collection("analytics").insertOne({
  executedAt: new Date(),
  workflowId: "{{prev.id}}",
  status: "success"
});`,
    },
    {
      id: 'logic',
      category: 'Conditional Logic',
      headline: 'Make workflows respond to conditions',
      description:
        'Evaluate conditions using equals, contains, regex, or numerical comparisons. Downstream execution automatically branches through active or skipped paths.',
      icon: GitFork,
      color: 'text-indigo-600 bg-indigo-50 border-indigo-200',
      badge: 'Branching • Evaluators',
      nodes: ['If / Else', 'Delay'],
      codeSample: `if (prev.confidence >= 0.85) {
  routeToHandle("true");  // Continues to priority queue
} else {
  routeToHandle("false"); // Diverts to review branch
}`,
    },
    {
      id: 'integrations',
      category: 'Platform Integrations',
      headline: 'Connect your existing tools',
      description:
        'Integrate built-in services: Tavily for web search, Brevo for transactional email, Telegram bots for instant notifications, and the official Notion SDK.',
      icon: Plug,
      color: 'text-rose-600 bg-rose-50 border-rose-200',
      badge: 'Notion SDK • Brevo • Tavily • Telegram',
      nodes: ['Notion', 'Send Email', 'Web Search', 'Telegram Bot'],
      codeSample: `// Official Notion SDK page appending
await notion.blocks.children.append({
  block_id: pageId,
  children: [{ paragraph: { rich_text: [{ text: { content: summary } }] } }]
});`,
    },
  ]

  const active = capabilities[selectedCap]!

  return (
    <section id="capabilities" className="py-20 md:py-28 bg-slate-100/50 border-t border-slate-200">
      <div className="mx-auto max-w-7xl px-6">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5138FF]">
            Core Capabilities
          </span>
          <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-[#171725] tracking-tight">
            Everything your workflow needs, working together.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
            Combine different types of operations in one connected environment instead of building
            isolated automations for every task.
          </p>
        </div>

        {/* Asymmetric Interactive Layout */}
        <div className="mt-14 grid gap-8 lg:grid-cols-12 items-start">
          {/* Left Column: Capability Selector Tabs */}
          <div className="lg:col-span-5 space-y-3">
            {capabilities.map((cap, idx) => {
              const Icon = cap.icon
              const isSelected = selectedCap === idx
              return (
                <div
                  key={cap.id}
                  onClick={() => setSelectedCap(idx)}
                  className={`p-4 rounded-xl border transition cursor-pointer flex items-start gap-3.5 ${
                    isSelected
                      ? 'border-[#5138FF] bg-white shadow-md ring-1 ring-[#5138FF]/20'
                      : 'border-slate-200 bg-white/60 hover:bg-white hover:border-slate-300'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${cap.color}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        {cap.category}
                      </span>
                      {isSelected && (
                        <span className="h-2 w-2 rounded-full bg-[#5138FF]" />
                      )}
                    </div>
                    <h3 className="mt-0.5 text-sm font-bold text-slate-900 truncate">
                      {cap.headline}
                    </h3>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Right Column: Deep Dive Visual Card */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
              <div>
                <span className="inline-block rounded-full bg-[#EEF0FF] border border-[#5138FF]/20 px-2.5 py-0.5 text-xs font-semibold text-[#5138FF]">
                  {active.badge}
                </span>
                <h3 className="mt-2 text-2xl font-bold text-slate-900">{active.headline}</h3>
              </div>
            </div>

            <p className="mt-4 text-sm text-slate-600 leading-relaxed">{active.description}</p>

            {/* Implemented Nodes in this category */}
            <div className="mt-5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Implemented Production Nodes:
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {active.nodes.map((node, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-800"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                    {node}
                  </span>
                ))}
              </div>
            </div>

            {/* Live Schema / Syntax preview */}
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-slate-200 shadow-inner">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-[11px] text-slate-400">
                <span>Execution Spec &amp; Node Behavior</span>
                <span className="text-emerald-400">Validated</span>
              </div>
              <pre className="mt-3 overflow-x-auto text-[11.5px] leading-relaxed text-slate-300">
                {active.codeSample}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
