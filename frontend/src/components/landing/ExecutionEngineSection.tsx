import { useState } from 'react'
import {
  Cpu,
  CheckCircle2,
} from 'lucide-react'

export default function ExecutionEngineSection() {
  const [activeStage, setActiveStage] = useState<number>(2)

  const concepts = [
    {
      title: 'Dependency-aware execution',
      summary: 'Nodes execute according to true dependencies, not canvas positions.',
      detail:
        'The backend computes an in-degree dependency graph (DAG) and traverses it using topological ordering, guaranteeing every node receives resolved data before executing.',
    },
    {
      title: 'Parallel processing',
      summary: 'Independent operations execute simultaneously.',
      detail:
        'When a node fans out into multiple branches (e.g. concurrent search and database queries), NodeFlow executes them in parallel, drastically reducing workflow run time.',
    },
    {
      title: 'Conditional routing',
      summary: 'Workflows branch dynamically based on runtime evaluations.',
      detail:
        'Condition nodes evaluate criteria against upstream variables. The active branch proceeds while non-selected paths are marked as skipped without failing the run.',
    },
    {
      title: 'Live execution visibility',
      summary: 'Observe real-time progress via Server-Sent Events.',
      detail:
        'The backend streams node lifecycle events (node_start, node_success, node_error, node_skipped) to the browser over SSE, updating canvas visual states dynamically.',
    },
  ]

  const stages = [
    {
      stage: 1,
      title: 'Stage 1: Ingestion & Trigger',
      desc: 'Manual or Cron triggers initiate workflow context and inject initial payload.',
      nodes: ['Manual Trigger (or Cron Schedule)'],
      status: 'Completed (24ms)',
    },
    {
      stage: 2,
      title: 'Stage 2: Parallel Fetching',
      desc: 'Independent branches execute concurrently to gather external data.',
      nodes: ['Tavily Web Search', 'Database Customer Query'],
      status: 'Parallel Execution (310ms)',
    },
    {
      stage: 3,
      title: 'Stage 3: AI Inference & Decision',
      desc: 'LLM processes aggregated sources; Conditional logic evaluates criteria.',
      nodes: ['Gemini 1.5 Pro', 'If / Else Branch Condition'],
      status: 'Active (480ms)',
    },
    {
      stage: 4,
      title: 'Stage 4: Delivery & Integrations',
      desc: 'Final action nodes append data to Notion workspace and send transactional email.',
      nodes: ['Notion Official SDK', 'Brevo Email Service'],
      status: 'Scheduled',
    },
  ]

  return (
    <section id="how-it-works" className="py-20 md:py-28 bg-[#F8FAFC]">
      <div className="mx-auto max-w-7xl px-6">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5138FF]">
            Execution Architecture
          </span>
          <h2 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#171725] tracking-tight">
            More than connected boxes. An execution engine behind every workflow.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
            Every connection represents a dependency. NodeFlow interprets these relationships to
            determine what should run, when it should run and which operations can run together.
          </p>
        </div>

        {/* 4 Technical Principles Grid */}
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {concepts.map((concept, idx) => (
            <div
              key={idx}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#5138FF]/10 text-xs font-bold text-[#5138FF]">
                  0{idx + 1}
                </span>
                <h3 className="mt-3 text-base font-bold text-[#171725]">{concept.title}</h3>
                <p className="mt-1 text-xs font-semibold text-[#5138FF]">{concept.summary}</p>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">{concept.detail}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Interactive DAG Execution Stages Diagram */}
        <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#5138FF]">
                Directed Acyclic Graph (DAG) Pipeline
              </span>
              <h4 className="text-xl font-bold text-[#171725]">
                Stage-by-Stage Topological Resolution
              </h4>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                Topological Sorter Active
              </span>
            </div>
          </div>

          {/* Connected Stage Blocks */}
          <div className="mt-8 grid gap-4 md:grid-cols-4 relative">
            {stages.map((stg) => {
              const isActive = activeStage === stg.stage
              const isPast = stg.stage < activeStage
              return (
                <div
                  key={stg.stage}
                  onClick={() => setActiveStage(stg.stage)}
                  className={`rounded-xl border p-4 transition cursor-pointer relative flex flex-col justify-between ${
                    isActive
                      ? 'border-[#5138FF] bg-[#EEF0FF]/40 ring-2 ring-[#5138FF]/20 shadow-md'
                      : isPast
                      ? 'border-emerald-200 bg-emerald-50/30'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                          isActive
                            ? 'bg-[#5138FF] text-white'
                            : isPast
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        Stage {stg.stage}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {stg.status}
                      </span>
                    </div>

                    <h5 className="mt-3 text-sm font-bold text-slate-900">{stg.title}</h5>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{stg.desc}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/60 space-y-1">
                    {stg.nodes.map((nodeName, nIdx) => (
                      <div
                        key={nIdx}
                        className="flex items-center gap-1.5 rounded bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 border border-slate-200/60 shadow-xs"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-[#5138FF]" />
                        <span>{nodeName}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Academic / Technical Summary Note */}
          <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-xs text-slate-700 flex items-start gap-3">
            <Cpu className="h-4 w-4 text-[#5138FF] mt-0.5 shrink-0" />
            <p className="leading-relaxed">
              <strong>College Presentation Note:</strong> The execution algorithm utilizes Kahn's
              topological sorting algorithm on a directed acyclic graph (DAG). Nodes with an in-degree of 0
              are scheduled concurrently into the async event loop. Output state maps are updated immutably
              and streamed down via an open HTTP text/event-stream connection.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
