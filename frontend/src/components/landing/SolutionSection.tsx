import { useState } from 'react'
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Layers,
  Zap,
  Workflow,
} from 'lucide-react'

export default function SolutionSection() {
  const [activeTab, setActiveTab] = useState<'build' | 'connect' | 'execute'>('connect')

  const pillars = [
    {
      id: 'build',
      icon: Layers,
      title: 'Build visually',
      summary: 'Add and arrange nodes on an interactive canvas.',
      detail:
        'Select triggers, AI prompts, APIs, and data transformers from the component library. Drag, position, and organize your system logic intuitively without touching code.',
    },
    {
      id: 'connect',
      icon: GitBranch,
      title: 'Connect intelligently',
      summary: 'Define how information and execution move between operations.',
      detail:
        'Draw edges between nodes. Dynamic interpolation tags like {{prev}} automatically feed the response of one node into the parameters of downstream operations.',
    },
    {
      id: 'execute',
      icon: Zap,
      title: 'Execute and inspect',
      summary: 'Run workflows and observe their progress directly on the canvas.',
      detail:
        'Trigger single runs or schedules. Watch real-time execution states stream live across every node, with inspectable payloads and pinpoint failure isolation.',
    },
  ]

  return (
    <section id="solution" className="py-20 md:py-28 bg-[#F8FAFC]">
      <div className="mx-auto max-w-7xl px-6">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5138FF]">
            The Solution
          </span>
          <h2 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#171725] tracking-tight">
            Design the logic. Connect the operations. Let the workflow run.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
            NodeFlow turns complex automation logic into visual workflows. Add nodes, configure their
            behaviour, connect dependencies and execute the entire process through one unified environment.
          </p>
        </div>

        {/* 3 Interactive Pillars Grid */}
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {pillars.map((pillar) => {
            const Icon = pillar.icon
            const isSelected = activeTab === pillar.id
            return (
              <div
                key={pillar.id}
                onClick={() => setActiveTab(pillar.id as any)}
                className={`flex flex-col justify-between rounded-2xl border p-6 transition cursor-pointer ${
                  isSelected
                    ? 'border-[#5138FF] bg-white ring-2 ring-[#5138FF]/15 shadow-md transform -translate-y-1'
                    : 'border-slate-200 bg-white/70 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div>
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl transition ${
                      isSelected
                        ? 'bg-[#5138FF] text-white shadow-md shadow-[#5138FF]/30'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-[#171725]">{pillar.title}</h3>
                  <p className="mt-1 text-sm font-semibold text-[#5138FF]">{pillar.summary}</p>
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">{pillar.detail}</p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center text-xs font-semibold text-[#5138FF]">
                  <span>{isSelected ? 'Currently Viewing' : 'Explore Mode'}</span>
                  <ArrowRight className="ml-1 h-3.5 w-3.5" />
                </div>
              </div>
            )
          })}
        </div>

        {/* Transformation Visual Diagram */}
        <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Visual Paradigm Shift
              </span>
              <h4 className="text-base font-bold text-[#171725]">
                {activeTab === 'build' && 'Stage 1: Composable Node Architecture'}
                {activeTab === 'connect' && 'Stage 2: Graph-Driven Dependency Routing'}
                {activeTab === 'execute' && 'Stage 3: Real-Time Streamed Execution Engine'}
              </h4>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-[#16A34A] animate-ping" />
              <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-0.5">
                Deterministic DAG Engine
              </span>
            </div>
          </div>

          {/* Interactive Graph Simulation */}
          <div className="relative mt-6 h-72 rounded-xl bg-slate-50 border border-slate-200/80 p-6 flex items-center justify-center overflow-hidden">
            <div
              className="absolute inset-0 opacity-40 pointer-events-none"
              style={{
                backgroundImage: 'radial-gradient(#94A3B8 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            />

            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 w-full max-w-4xl px-4">
              {/* Step 1 */}
              <div className="flex flex-col items-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-md shadow-amber-500/20">
                  <Workflow className="h-6 w-6" />
                </div>
                <span className="mt-2 text-xs font-bold text-slate-800">1. Trigger</span>
                <span className="text-[11px] text-slate-500 font-mono">Manual / Schedule</span>
              </div>

              {/* Connecting Link */}
              <div className="hidden md:flex flex-1 items-center justify-center">
                <div className="h-0.5 w-full bg-gradient-to-r from-amber-400 via-[#5138FF] to-[#5138FF] relative">
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-[10px] font-mono text-slate-500 bg-white px-1 rounded border border-slate-200">
                    params
                  </span>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex flex-col items-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#5138FF] text-white shadow-md shadow-[#5138FF]/30">
                  <Sparkles className="h-6 w-6" />
                </div>
                <span className="mt-2 text-xs font-bold text-slate-800">2. Processing</span>
                <span className="text-[11px] text-slate-500 font-mono">AI Model + Logic</span>
              </div>

              {/* Connecting Link */}
              <div className="hidden md:flex flex-1 items-center justify-center">
                <div className="h-0.5 w-full bg-gradient-to-r from-[#5138FF] via-[#16A34A] to-[#16A34A] relative">
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-[10px] font-mono text-slate-500 bg-white px-1 rounded border border-slate-200">
                    &#123;&#123;prev&#125;&#125;
                  </span>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex flex-col items-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#16A34A] text-white shadow-md shadow-emerald-500/20">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <span className="mt-2 text-xs font-bold text-slate-800">3. Delivery</span>
                <span className="text-[11px] text-slate-500 font-mono">Notion / Brevo</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
