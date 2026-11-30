import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Play,
  CheckCircle2,
  Sparkles,
  Search,
  Mail,
  FileText,
  Radio,
} from 'lucide-react'

export default function HeroSection() {
  const [activeNode, setActiveNode] = useState<string>('ai')
  const [isSimulating, setIsSimulating] = useState(false)
  const [simStep, setSimStep] = useState<number>(3)

  const handleSimulate = () => {
    setIsSimulating(true)
    setSimStep(0)
    const timer1 = setTimeout(() => setSimStep(1), 600)
    const timer2 = setTimeout(() => setSimStep(2), 1400)
    const timer3 = setTimeout(() => setSimStep(3), 2200)
    const timer4 = setTimeout(() => {
      setSimStep(4)
      setIsSimulating(false)
    }, 3000)
    return () => {
      clearTimeout(timer1)
      clearTimeout(timer2)
      clearTimeout(timer3)
      clearTimeout(timer4)
    }
  }

  return (
    <section className="relative overflow-hidden pt-12 pb-20 md:pt-16 md:pb-28">
      {/* Background ambient lighting */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-b from-[#5138FF]/10 via-[#5138FF]/5 to-transparent blur-3xl pointer-events-none -z-10" />

      <div className="mx-auto max-w-7xl px-6">
        {/* Editorial Header */}
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#5138FF]/20 bg-[#EEF0FF] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#5138FF] shadow-sm mb-6">
            <span className="flex h-1.5 w-1.5 rounded-full bg-[#5138FF] animate-pulse" />
            VISUAL WORKFLOW ORCHESTRATION
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#171725] tracking-tight leading-[1.12]">
            From individual tasks to{' '}
            <span className="text-[#5138FF] relative inline-block">
              intelligent workflows
              <svg
                className="absolute -bottom-2 left-0 w-full h-2.5 text-[#5138FF]/30 -z-10"
                viewBox="0 0 100 20"
                preserveAspectRatio="none"
              >
                <path d="M0,15 Q50,0 100,15" stroke="currentColor" strokeWidth="4" fill="none" />
              </svg>
            </span>
            .
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-slate-600 leading-relaxed font-normal">
            Connect AI models, APIs, databases and custom operations into powerful automated workflows.
            Design your logic visually, execute it seamlessly, and see everything come together.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/create-workflow"
              className="inline-flex items-center gap-2 rounded-xl bg-[#5138FF] px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-[#5138FF]/25 hover:bg-[#432DE0] hover:shadow-[#5138FF]/35 transition transform hover:-translate-y-0.5"
            >
              <span>Start Building</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-base font-medium text-slate-700 shadow-sm hover:bg-slate-50 hover:border-slate-300 transition"
            >
              <span>Explore How It Works</span>
            </a>
          </div>

          <div className="mt-6 flex items-center justify-center gap-6 text-xs text-slate-500 font-medium">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> No script boilerplate
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> Live streaming execution
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> Built-in integrations
            </span>
          </div>
        </div>

        {/* Visual Product Editor Canvas Mockup */}
        <div className="mt-14 relative mx-auto max-w-5xl rounded-2xl border border-slate-200/90 bg-white shadow-2xl shadow-slate-900/10 overflow-hidden">
          {/* Top Window Bar */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex gap-1.5">
                <span className="h-3 w-3 rounded-full bg-red-400" />
                <span className="h-3 w-3 rounded-full bg-amber-400" />
                <span className="h-3 w-3 rounded-full bg-emerald-400" />
              </div>
              <span className="ml-3 text-xs font-semibold text-slate-600 font-mono">
                workspace / Research &amp; Dispatch Flow
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleSimulate}
                disabled={isSimulating}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#5138FF] px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-[#432DE0] transition disabled:opacity-50"
              >
                <Play className="h-3 w-3 fill-current" />
                <span>{isSimulating ? 'Executing...' : 'Simulate Flow'}</span>
              </button>
            </div>
          </div>

          {/* Interactive Flow Canvas Area */}
          <div className="relative h-[440px] bg-[#F8FAFC] p-6 overflow-hidden select-none">
            {/* Grid Dots */}
            <div
              className="absolute inset-0 opacity-40"
              style={{
                backgroundImage: 'radial-gradient(#CBD5E1 1.2px, transparent 1.2px)',
                backgroundSize: '24px 24px',
              }}
            />

            {/* SVG Connecting Edges with Animated Flow */}
            <svg className="absolute inset-0 h-full w-full pointer-events-none z-10">
              <defs>
                <linearGradient id="edge-active" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#5138FF" />
                  <stop offset="100%" stopColor="#16A34A" />
                </linearGradient>
              </defs>

              {/* Edge 1: Trigger -> Web Search */}
              <path
                d="M 180 180 C 230 180, 240 120, 290 120"
                stroke={simStep >= 1 ? '#5138FF' : '#CBD5E1'}
                strokeWidth={simStep >= 1 ? '2.5' : '1.5'}
                fill="none"
                strokeDasharray={simStep === 1 ? '4 4' : 'none'}
                className={simStep === 1 ? 'animate-pulse' : ''}
              />

              {/* Edge 2: Web Search -> AI Chatbot */}
              <path
                d="M 450 120 C 500 120, 510 180, 560 180"
                stroke={simStep >= 2 ? '#5138FF' : '#CBD5E1'}
                strokeWidth={simStep >= 2 ? '2.5' : '1.5'}
                fill="none"
              />

              {/* Edge 3: AI Chatbot -> Branch (Top to Notion, Bottom to Email) */}
              <path
                d="M 720 180 C 760 180, 770 110, 810 110"
                stroke={simStep >= 3 ? '#16A34A' : '#CBD5E1'}
                strokeWidth={simStep >= 3 ? '2.5' : '1.5'}
                fill="none"
              />
              <path
                d="M 720 180 C 760 180, 770 260, 810 260"
                stroke={simStep >= 3 ? '#16A34A' : '#CBD5E1'}
                strokeWidth={simStep >= 3 ? '2.5' : '1.5'}
                fill="none"
              />
            </svg>

            {/* Node 1: Manual Trigger */}
            <div
              onClick={() => setActiveNode('trigger')}
              className={`absolute left-8 top-36 w-44 rounded-xl border bg-white p-3 shadow-md transition-all cursor-pointer z-20 ${
                activeNode === 'trigger'
                  ? 'border-[#5138FF] ring-2 ring-[#5138FF]/20 shadow-lg'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                  <Radio className="h-3 w-3" /> Trigger
                </span>
                <span className="flex h-2 w-2 rounded-full bg-emerald-500" />
              </div>
              <h4 className="mt-2 text-xs font-bold text-slate-800">Manual Trigger</h4>
              <p className="mt-0.5 text-[10px] text-slate-500 truncate">Run on user demand</p>
            </div>

            {/* Node 2: Web Search (Tavily) */}
            <div
              onClick={() => setActiveNode('search')}
              className={`absolute left-[290px] top-14 w-44 rounded-xl border bg-white p-3 shadow-md transition-all cursor-pointer z-20 ${
                activeNode === 'search'
                  ? 'border-[#5138FF] ring-2 ring-[#5138FF]/20 shadow-lg'
                  : 'border-slate-200 hover:border-slate-300'
              } ${simStep === 1 ? 'ring-2 ring-[#5138FF] bg-[#5138FF]/5' : ''}`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                  <Search className="h-3 w-3" /> Tavily Search
                </span>
                {simStep >= 1 ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                ) : (
                  <span className="text-[10px] text-slate-400">Idle</span>
                )}
              </div>
              <h4 className="mt-2 text-xs font-bold text-slate-800">Web Search</h4>
              <p className="mt-0.5 text-[10px] text-slate-500 font-mono truncate">
                q: "AI agents 2026"
              </p>
            </div>

            {/* Node 3: AI Chatbot (Gemini / Groq) */}
            <div
              onClick={() => setActiveNode('ai')}
              className={`absolute left-[560px] top-36 w-44 rounded-xl border bg-white p-3 shadow-md transition-all cursor-pointer z-20 ${
                activeNode === 'ai'
                  ? 'border-[#5138FF] ring-2 ring-[#5138FF]/20 shadow-lg'
                  : 'border-slate-200 hover:border-slate-300'
              } ${simStep === 2 ? 'ring-2 ring-[#5138FF] bg-[#5138FF]/5 animate-pulse' : ''}`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-semibold text-purple-700">
                  <Sparkles className="h-3 w-3" /> AI Model
                </span>
                {simStep >= 2 ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                ) : (
                  <span className="text-[10px] text-slate-400">Waiting</span>
                )}
              </div>
              <h4 className="mt-2 text-xs font-bold text-slate-800">AI Chatbot</h4>
              <p className="mt-0.5 text-[10px] text-slate-500 font-mono truncate">
                Summarize &amp; format
              </p>
            </div>

            {/* Node 4: Notion Page Creator */}
            <div
              onClick={() => setActiveNode('notion')}
              className={`absolute left-[810px] top-14 w-44 rounded-xl border bg-white p-3 shadow-md transition-all cursor-pointer z-20 ${
                activeNode === 'notion'
                  ? 'border-[#5138FF] ring-2 ring-[#5138FF]/20 shadow-lg'
                  : 'border-slate-200 hover:border-slate-300'
              } ${simStep >= 3 ? 'border-emerald-300' : ''}`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-800">
                  <FileText className="h-3 w-3 text-slate-700" /> Notion SDK
                </span>
                {simStep >= 3 ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                ) : (
                  <span className="text-[10px] text-slate-400">Ready</span>
                )}
              </div>
              <h4 className="mt-2 text-xs font-bold text-slate-800">Append to Notion</h4>
              <p className="mt-0.5 text-[10px] text-slate-500 truncate">Workspace page entry</p>
            </div>

            {/* Node 5: Send Email (Brevo) */}
            <div
              onClick={() => setActiveNode('email')}
              className={`absolute left-[810px] top-56 w-44 rounded-xl border bg-white p-3 shadow-md transition-all cursor-pointer z-20 ${
                activeNode === 'email'
                  ? 'border-[#5138FF] ring-2 ring-[#5138FF]/20 shadow-lg'
                  : 'border-slate-200 hover:border-slate-300'
              } ${simStep >= 3 ? 'border-emerald-300' : ''}`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                  <Mail className="h-3 w-3" /> Email
                </span>
                {simStep >= 3 ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                ) : (
                  <span className="text-[10px] text-slate-400">Ready</span>
                )}
              </div>
              <h4 className="mt-2 text-xs font-bold text-slate-800">Send Email</h4>
              <p className="mt-0.5 text-[10px] text-slate-500 truncate">Project report dispatch</p>
            </div>

            {/* Interactive Inspector Pill (Bottom) */}
            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between rounded-xl border border-slate-200 bg-white/95 px-4 py-2.5 shadow-sm text-xs text-slate-600 backdrop-blur-sm z-30">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#5138FF] animate-pulse" />
                <span className="font-semibold text-slate-800">Active Node:</span>
                <span className="font-mono text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                  {activeNode === 'trigger' && 'Manual Trigger — Initiator (id: trigger-1)'}
                  {activeNode === 'search' && 'Web Search — Tavily API query with depth: basic'}
                  {activeNode === 'ai' && 'AI Chatbot — Prompt template {{prev.content}}'}
                  {activeNode === 'notion' && 'Notion Node — Official SDK blocks.children.append'}
                  {activeNode === 'email' && 'Send Email — System Brevo SMTP pipeline'}
                </span>
              </div>
              <span className="hidden sm:inline-block text-[11px] text-slate-400">
                Click any node to inspect configuration
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
