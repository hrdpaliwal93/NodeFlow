import HeroSection from './HeroSection'
import ProblemSection from './ProblemSection'
import SolutionSection from './SolutionSection'
import CapabilitiesSection from './CapabilitiesSection'
import ExecutionEngineSection from './ExecutionEngineSection'
import ProductShowcaseSection from './ProductShowcaseSection'
import ArchitectureSection from './ArchitectureSection'
import CtaSection from './CtaSection'
import Footer from './Footer'

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC]">
      <HeroSection />
      <ProblemSection />
      <SolutionSection />
      <CapabilitiesSection />
      <ExecutionEngineSection />
      <ProductShowcaseSection />
      <ArchitectureSection />
      <CtaSection />
      <Footer />
    </div>
  )
}
