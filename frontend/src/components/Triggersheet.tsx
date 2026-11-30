import { useState, useMemo } from 'react'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Button } from './ui/button'
import { useWorkflowstore } from '../store'
import {
  Plus,
  Search,
  Radio,
  Clock,
  Sparkles,
  Search as SearchIcon,
  Mail,
  Send,
  FileText,
  Database,
  Globe,
  GitBranch,
  Sliders,
  Binary,
  Code2,
  Hourglass,
  Layers,
} from 'lucide-react'

function getNodeIcon(label: string) {
  switch (label) {
    case 'Manual Trigger':
      return Radio
    case 'Schedule Trigger':
      return Clock
    case 'AI Chatbot':
    case 'AI Extractor':
      return Sparkles
    case 'Web Search':
    case 'Tavily Search':
      return SearchIcon
    case 'Send Email':
    case 'Email':
      return Mail
    case 'Telegram Bot':
      return Send
    case 'Notion':
      return FileText
    case 'Database Query':
      return Database
    case 'HTTP Request':
      return Globe
    case 'If / Else':
      return GitBranch
    case 'Text Formatter':
      return Sliders
    case 'Data Extractor':
      return Binary
    case 'Code Runner':
      return Code2
    case 'Delay':
      return Hourglass
    default:
      return Layers
  }
}

function getNodeCategory(label: string, type: string): string {
  if (type === 'trigger') return 'Triggers'
  if (label.includes('AI')) return 'AI'
  if (['Notion', 'Send Email', 'Email', 'Web Search', 'Tavily Search', 'Telegram Bot'].includes(label))
    return 'Integrations'
  if (['Database Query', 'Data Extractor', 'Text Formatter', 'Code Runner'].includes(label))
    return 'Data'
  if (['If / Else', 'Delay', 'Display Output'].includes(label))
    return 'Logic & Utilities'
  return 'General'
}

export default function Triggersheet() {
  const nodelist = useWorkflowstore((state) => state.nodelist)
  const nodes = useWorkflowstore((state) => state.nodes)
  const addnode = useWorkflowstore((state) => state.addnodes)

  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('All')

  const hasTrigger = nodes.some((n) => n.type === 'trigger')

  const categories = ['All', 'Triggers', 'AI', 'Integrations', 'Data', 'Logic & Utilities']

  const allAvailableNodes = useMemo(() => {
    const list = [...nodelist]
    if (!list.some((n) => n.label === 'Manual Trigger')) {
      list.unshift({
        _id: 'default-manual',
        type: 'trigger',
        label: 'Manual Trigger',
        description: 'Initiate workflow execution manually on demand.',
      })
    }
    if (!list.some((n) => n.label === 'Schedule Trigger')) {
      list.unshift({
        _id: 'default-schedule',
        type: 'trigger',
        label: 'Schedule Trigger',
        description: 'Run workflow automatically on a recurring cron interval.',
      })
    }
    return list
  }, [nodelist])

  const filteredNodes = useMemo(() => {
    return allAvailableNodes.filter((node) => {
      const matchesSearch =
        node.label.toLowerCase().includes(search.toLowerCase()) ||
        (node.description || '').toLowerCase().includes(search.toLowerCase())

      if (!matchesSearch) return false

      if (selectedCategory === 'All') return true
      const cat = getNodeCategory(node.label, node.type)
      return cat === selectedCategory
    })
  }, [allAvailableNodes, search, selectedCategory])

  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button className="bg-[#5138FF] hover:bg-[#432DE0] text-white font-semibold text-xs h-9 px-3.5 rounded-lg flex items-center gap-1.5 shadow-sm shadow-[#5138FF]/20 cursor-pointer">
            <Plus className="h-4 w-4" />
            <span>Add Node</span>
          </Button>
        }
      />
      <SheetContent className="w-full sm:max-w-md overflow-hidden flex flex-col p-0" side="right">
        {/* Fixed Header */}
        <div className="border-b border-slate-200 px-5 py-4 bg-slate-50/70">
          <SheetHeader className="p-0">
            <SheetTitle className="text-base font-bold text-slate-900">
              Component Library
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-500">
              Select and add nodes to build your workflow graph.
            </SheetDescription>
          </SheetHeader>

          {/* Search Field */}
          <div className="relative mt-3">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search nodes by name or description..."
              className="h-8.5 w-full rounded-lg border border-slate-200 bg-white pl-8.5 pr-3 text-xs shadow-xs focus:border-[#5138FF] focus:outline-hidden"
            />
          </div>

          {/* Category Filter Pills */}
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#5138FF] text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Node List Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2">
          {filteredNodes.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-xs">
              No matching nodes found for "{search}".
            </div>
          ) : (
            filteredNodes.map((node) => {
              const Icon = getNodeIcon(node.label)
              const isTrigger = node.type === 'trigger'
              const isDisabled = isTrigger && hasTrigger

              return (
                <div
                  key={node._id || node.label}
                  onClick={() => {
                    if (isDisabled) return
                    addnode(isTrigger ? 'trigger' : 'ordinary', node.label)
                  }}
                  className={`group rounded-xl border p-3 transition flex items-start gap-3 ${
                    isDisabled
                      ? 'border-slate-200 bg-slate-50/50 opacity-60 cursor-not-allowed'
                      : 'border-slate-200 bg-white hover:border-[#5138FF] hover:shadow-xs cursor-pointer'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                      isTrigger
                        ? 'border-amber-200 bg-amber-50 text-amber-700'
                        : 'border-slate-200 bg-slate-100 text-slate-700 group-hover:border-[#5138FF]/30 group-hover:bg-[#EEF0FF] group-hover:text-[#5138FF]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-slate-900 group-hover:text-[#5138FF] transition">
                        {node.label}
                      </h4>
                      <span className="text-[10px] font-mono text-slate-400 uppercase">
                        {getNodeCategory(node.label, node.type)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 leading-normal line-clamp-2">
                      {node.description || 'Configurable workflow node.'}
                    </p>
                    {isDisabled && (
                      <span className="mt-1.5 inline-block text-[10px] font-semibold text-amber-600 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                        Workflow already contains a Trigger node
                      </span>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Fixed Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 flex items-center justify-between text-xs text-slate-500">
          <span>Click any node to insert into canvas</span>
          <SheetClose render={<Button variant="outline" size="sm" className="h-7 text-xs">Close</Button>} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
