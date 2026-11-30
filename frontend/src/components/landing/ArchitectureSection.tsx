import {
  Layers,
  Server,
  Database,
  Cloud,
  ArrowDown,
  Lock,
} from 'lucide-react'

export default function ArchitectureSection() {
  const layers = [
    {
      level: 'Layer 1',
      title: 'Presentation & Client Layer',
      tech: 'React 19 • React Flow (xyflow) • Zustand • Tailwind CSS',
      role: 'Interactive graph canvas, drag-and-drop node placement, reactive configuration drawers, client-side session auth, and SSE stream consumer.',
      icon: Layers,
      color: 'border-purple-200 bg-purple-50/70 text-purple-700',
    },
    {
      level: 'Layer 2',
      title: 'Orchestration & Backend Engine',
      tech: 'Node.js • Express • TypeScript • VM Sandbox • Node-Cron',
      role: 'Topological sorting of DAG dependencies, async parallel branch resolution, sandboxed JavaScript evaluation, scheduled cron runner, and token-authenticated REST API.',
      icon: Server,
      color: 'border-blue-200 bg-blue-50/70 text-blue-700',
    },
    {
      level: 'Layer 3',
      title: 'Persistence & Data Store',
      tech: 'MongoDB • Mongoose Schemas',
      role: 'Relational workflow definitions (nodes, edges, titles), user accounts with bcrypt security, and isolated per-user credential collections.',
      icon: Database,
      color: 'border-emerald-200 bg-emerald-50/70 text-emerald-700',
    },
    {
      level: 'Layer 4',
      title: 'External Services & SDK Integrations',
      tech: 'Google Gemini • Groq (Llama 3) • Notion Official SDK • Brevo • Tavily • Telegram',
      role: 'LLM inference endpoints, official Notion workspace SDK client, transactional email delivery, AI-powered web search, and bot messaging webhook pipelines.',
      icon: Cloud,
      color: 'border-amber-200 bg-amber-50/70 text-amber-700',
    },
  ]

  return (
    <section id="architecture" className="py-20 md:py-28 bg-white border-t border-slate-200">
      <div className="mx-auto max-w-7xl px-6">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5138FF]">
            System Architecture
          </span>
          <h2 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#171725] tracking-tight">
            Built with a clear separation between design and execution.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
            NodeFlow combines a modern web interface with a backend orchestration engine to manage
            workflow creation, persistence and execution.
          </p>
        </div>

        {/* 4 Layered Architecture Cards with Downward Arrows */}
        <div className="mt-14 mx-auto max-w-4xl space-y-4">
          {layers.map((layer, idx) => {
            const Icon = layer.icon
            return (
              <div key={idx} className="relative">
                <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 shadow-xs hover:border-slate-300 transition">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/60 pb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl border ${layer.color}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          {layer.level}
                        </span>
                        <h3 className="text-base font-bold text-slate-900">{layer.title}</h3>
                      </div>
                    </div>

                    <div className="rounded-md border border-slate-200 bg-white px-3 py-1 font-mono text-xs font-semibold text-slate-700 shadow-2xs">
                      {layer.tech}
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">{layer.role}</p>
                </div>

                {/* Connecting Arrow between layers */}
                {idx < layers.length - 1 && (
                  <div className="flex justify-center my-1.5">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200/80 text-slate-600">
                      <ArrowDown className="h-3.5 w-3.5" />
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Security & Isolation Callout */}
        <div className="mt-12 mx-auto max-w-4xl rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 flex items-start gap-3 text-xs text-emerald-900">
          <Lock className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
          <p className="leading-relaxed">
            <strong>Security Boundary:</strong> Credentials and third-party tokens are securely stored
            and queried on the backend per user session ID. Execution requests require verified JWT tokens,
            and execution results stream back without exposing credentials to the client.
          </p>
        </div>
      </div>
    </section>
  )
}
