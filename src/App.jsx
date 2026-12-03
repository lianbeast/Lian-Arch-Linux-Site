import ErrorBoundary from './components/ui/ErrorBoundary'
import Backdrop from './components/ui/Backdrop'
import Navbar from './components/ui/Navbar'
import BackToTop from './components/ui/BackToTop'
import Tweaks from './components/ui/Tweaks'
import ScrollProgress from './components/ui/ScrollProgress'
import LazySection from './components/ui/LazySection'
import useReveal from './hooks/useReveal'
import useActiveSection from './hooks/useActiveSection'

import SpecHero from './components/sections/SpecHero'
import About from './components/sections/About'
import History from './components/sections/History'
import Features from './components/sections/Features'
import Download from './components/sections/Download'
import UseCases from './components/sections/UseCases'
import Faq from './components/sections/Faq'
import Community from './components/sections/Community'
import Footer from './components/sections/Footer'

/**
 * A thin wrapper so LazySection isn't invoked at module-evaluation time.
 * Calling it directly at the top level runs its useState before createRoot
 * has mounted React's dispatcher — "Cannot read properties of null
 * (reading 'useState')". Each renderFn is called inside the render tree
 * where the dispatcher is active.
 */
function LazyTerminal() {
  return (
    <LazySection
      id="terminal"
      fallback={<div className="term reveal" aria-busy>Loading terminal…</div>}
      loader={() => import('./components/sections/Terminal')}
    />
  )
}
function LazyPackageSearch() {
  return (
    <LazySection
      id="packages"
      fallback={<div className="pkg-box reveal" aria-busy>Loading package search…</div>}
      loader={() => import('./components/sections/PackageSearch')}
    />
  )
}
function LazyArchitectures() {
  return (
    <LazySection
      id="architectures"
      fallback={<div className="plat reveal" aria-busy>Loading architectures…</div>}
      loader={() => import('./components/sections/Architectures')}
    />
  )
}

/**
 * Composition only.
 *
 * The chrome (nav, progress bar, back-to-top, tweaks) and the scroll utilities
 * used to live in this file, which made one module own both the page's argument
 * and four unrelated widgets. They now live in `components/ui` and `hooks`;
 * what is left here is the order of the argument, which is the only thing
 * App.jsx should be deciding.
 */
export default function App() {
  const active = useActiveSection()
  useReveal()

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>

      {/* Fixed behind everything, at z-index 0. `main`, `.nav`, `.foot` and the
          fixed controls all sit above it. */}
      <Backdrop />

      <ScrollProgress />

      {/* Film grain texture — fixed overlay, 4% opacity, mix-blend-mode overlay.
          Borrowed from the Debian site's register. Purely decorative. */}
      <div className="grain" aria-hidden="true" />

      {/* HUD corner frame — four brand-bracket corners, like a CRT or terminal.
          Purely decorative, zero JS. */}
      <div className="hud" aria-hidden="true">
        <div className="hud-corner top-left" />
        <div className="hud-corner top-right" />
        <div className="hud-corner bottom-left" />
        <div className="hud-corner bottom-right" />
      </div>

      <Navbar active={active} />
      <BackToTop />
      <Tweaks />

      {/* One boundary per section: a single broken subtree degrades to a
          readable message instead of taking the whole page down with it. */}
      <main id="main-content">
        <ErrorBoundary><SpecHero /></ErrorBoundary>
        <ErrorBoundary><About /></ErrorBoundary>
        <ErrorBoundary><History /></ErrorBoundary>
        <ErrorBoundary><Features /></ErrorBoundary>
        <LazyTerminal />
        <LazyPackageSearch />
        <ErrorBoundary><Download /></ErrorBoundary>
        <LazyArchitectures />
        <ErrorBoundary><UseCases /></ErrorBoundary>
        <ErrorBoundary><Faq /></ErrorBoundary>
        <ErrorBoundary><Community /></ErrorBoundary>
      </main>

      <ErrorBoundary><Footer /></ErrorBoundary>
    </>
  )
}
