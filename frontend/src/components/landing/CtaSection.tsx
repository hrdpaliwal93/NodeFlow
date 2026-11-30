import { Link } from 'react-router-dom'
import { ArrowRight, Workflow, Sparkles } from 'lucide-react'

export default function CtaSection() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <section className="py-20 md:py-24 bg-[#F8FAFC]">
      <div className="mx-auto max-w-7xl px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#171725] to-slate-900 px-8 py-14 sm:px-14 sm:py-20 text-center shadow-2xl shadow-slate-950/20">
          {/* Subtle Ambient Violet Glow */}
          <div className="absolute top-0 right-1/4 -translate-y-1/2 w-96 h-96 bg-[#5138FF]/25 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/4 translate-y-1/2 w-96 h-96 bg-[#F97316]/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 mx-auto max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-white border border-white/15 mb-6 backdrop-blur-sm">
              <Sparkles className="h-3 w-3 text-amber-400" />
              Visual Orchestration Platform
            </span>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">
              Your next workflow starts with a connection.
            </h2>

            <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed font-normal">
              Bring your operations together. Build your logic visually. Turn disconnected tasks into
              executable workflows with NodeFlow.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/create-workflow"
                className="inline-flex items-center gap-2 rounded-xl bg-[#5138FF] px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-[#5138FF]/30 hover:bg-[#432DE0] transition transform hover:-translate-y-0.5"
              >
                <span>Start Building</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <button
                type="button"
                onClick={scrollToTop}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-7 py-3.5 text-base font-medium text-white hover:bg-white/15 transition backdrop-blur-sm cursor-pointer"
              >
                <Workflow className="h-4 w-4" />
                <span>Explore NodeFlow</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
