import { useEffect, useMemo, useRef, useState } from 'react'
import SectionHead from '../ui/SectionHead'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion'
import {
  BASE_COMMANDS, CHIPS, PKG_DB, SYU_SCRIPT,
  SYU_SUMMARY, SYU_STATIC, BAR_WIDTH,
} from './terminal-data'

/**
 * In-page shell. Everything is parsed locally — no network, no state leaves
 * the browser. Reduced motion gets the same output as static text instead of
 * a suppressed animation, so the feature never silently disappears.
 */

/* Keys are a module-level counter rather than crypto.randomUUID(), which is
   only defined in a secure context. This page must work on plain HTTP too. */
let uid = 0
const nextKey = () => `l${++uid}`

export default function Terminal() {
  const [lines, setLines] = useState([])
  const [input, setInput] = useState('')
  const [history, setHistory] = useState([])
  const [animating, setAnimating] = useState(false)
  const [liveMessage, setLiveMessage] = useState('')
  /* Live, not read once at module load: flipping the OS preference mid-session
     should change this terminal too, not only the canvas backdrop. */
  const reduced = usePrefersReducedMotion()

  const bodyRef = useRef(null)
  const inputRef = useRef(null)
  const histIdxRef = useRef(-1)
  const draftRef = useRef('')
  const timersRef = useRef([])
  const animatingRef = useRef(false)
  const barRefsRef = useRef(new Map()) // lineKey -> {el, label, progress}

  const knownCommands = useMemo(() => Object.keys(BASE_COMMANDS), [])

  const appendLines = (out) => {
    setLines((prev) => [...prev, ...out.map((o) => ({ ...o, key: nextKey() }))])
  }

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout)
    timersRef.current = []
  }

  useEffect(() => clearTimers, [])

  /* Follow new output, but respect a reduced-motion preference. */
  useEffect(() => {
    const el = bodyRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: reduced ? 'auto' : 'smooth' })
  }, [lines, reduced])

  /**
   * Close out a scripted run.
   *
   * The line-by-line output is deliberately NOT announced while the script is
   * playing — the log goes quiet (see the `aria-live` binding below) and this
   * single summary is announced instead. A live region that fires ~130 times in
   * four seconds is not communication, it is noise.
   */
  const finishScript = (summary) => {
    animatingRef.current = false
    setAnimating(false)
    setLiveMessage(summary)
  }

  const runScript = (script, summary) => {
    /* A new run takes ownership of the timer list. Without this, every
       `pacman -Syu` appended ~60 handles that were only ever cleared on
       unmount, so both the array and the cost of clearing it grew with each
       run. Deliberately NOT reset inside finishScript(): the final step and the
       tail of the last progress bar are still pending at that point, and
       dropping their handles would leave them running past a later `clear`. */
    clearTimers()
    animatingRef.current = true
    setAnimating(true)
    setLiveMessage('')
    setLines((prev) => [...prev, { ...script[0], key: nextKey() }])

    let t = script[0]?.delay ?? 100
    script.slice(1).forEach((step, i) => {
      timersRef.current.push(setTimeout(() => {
        if (step.kind === 'bar') {
          const lineKey = nextKey()
          // Add bar line to React state (initial)
          setLines((prev) => [...prev, { kind: 'bar', label: step.label, progress: 0, key: lineKey }])
          // Schedule progress updates via direct DOM manipulation (no React re-renders)
          for (let p = 1; p <= BAR_WIDTH; p++) {
            timersRef.current.push(setTimeout(() => {
              const barRefs = barRefsRef.current
              if (barRefs.has(lineKey)) {
                const { el, label } = barRefs.get(lineKey)
                const filled = '#'.repeat(p).padEnd(BAR_WIDTH, ' ')
                const pct = Math.round((p / BAR_WIDTH) * 100)
                el.textContent = ` ${label.padEnd(18, ' ')} [${filled}] ${pct}%`
              }
            }, (600 / BAR_WIDTH) * p))
          }
        } else {
          setLines((prev) => [...prev, { ...step, key: nextKey() }])
        }
        if (i === script.length - 2) finishScript(summary)
      }, t))
      t += step.delay ?? 80
    })

    /* Safety net: if the script ends on a bar line the check above never fires.
       Calling this twice is harmless — the second call sets an identical string,
       so React bails out and nothing is announced a second time. It fires after
       every step and every bar tail, so it is also the safe place to release
       the run's handles. */
    timersRef.current.push(setTimeout(() => { finishScript(summary); clearTimers() }, t + 800))
  }

  const renderSearch = (hits, term) => {
    if (!hits.length) {
      return [{
        kind: 'out-dim',
        text: `no packages matched "${term}" in this demo database - the live search section below covers the real index`,
      }]
    }
    return hits.flatMap((p) => [
      { kind: 'out', text: `${p.repo}/${p.name} ${p.ver}` },
      { kind: 'out-dim', text: `    ${p.desc}` },
    ])
  }

  const run = (raw) => {
    const cmd = raw.trim()
    if (!cmd || animatingRef.current) return

    setHistory((prev) => (prev[prev.length - 1] === cmd ? prev : [...prev, cmd]))
    histIdxRef.current = -1
    draftRef.current = ''
    setInput('')
    setLiveMessage('')

    if (cmd === 'clear') {
      clearTimers()
      setLines([])
      return
    }

    const prompt = { kind: 'cmd', text: cmd, key: nextKey() }

    if (cmd === 'pacman -Syu') {
      setLines((prev) => [...prev, prompt])
      /* Announce "Upgrading packages…" immediately so screen-reader users
         hear something the moment the animated script begins, before any
         progress bars or package names appear. */
      setLiveMessage('Upgrading packages…')
      /* Reduced motion appends the whole transcript at once, so it is announced
         as a batch and needs no separate summary. The animated path is the one
         that has to be summarised. */
      if (reduced) appendLines(SYU_STATIC)
      else runScript(SYU_SCRIPT, SYU_SUMMARY)
      return
    }

    if (cmd.startsWith('pacman -Ss ')) {
      const term = cmd.slice('pacman -Ss '.length).trim()
      const hits = term
        ? PKG_DB.filter((p) =>
            p.name.includes(term) || p.desc.toLowerCase().includes(term.toLowerCase()))
        : PKG_DB
      appendLines([prompt, ...renderSearch(hits, term)])
      return
    }

    if (cmd.startsWith('echo ')) {
      appendLines([prompt, { kind: 'out', text: cmd.slice(5) }])
      return
    }

    const out = BASE_COMMANDS[cmd] ?? [{ kind: 'out-dim', text: `command not found: ${cmd}` }]
    appendLines([prompt, ...out])
  }

  /* Ghost completion: longest known command that extends what is typed. */
  const ghost = useMemo(() => {
    if (!input) return ''
    const match = knownCommands.find((c) => c.startsWith(input) && c !== input)
    return match ? match.slice(input.length) : ''
  }, [input, knownCommands])

  const onKeyDown = (e) => {
    if (e.key === 'Enter') {
      run(input)
      return
    }
    if (e.key === 'Tab') {
      if (ghost) {
        e.preventDefault()
        setInput((prev) => prev + ghost)
      }
      // If no ghost, allow default tab navigation to proceed
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (!history.length) return
      if (histIdxRef.current === -1) {
        draftRef.current = input
        histIdxRef.current = history.length - 1
      } else {
        histIdxRef.current = Math.max(0, histIdxRef.current - 1)
      }
      setInput(history[histIdxRef.current])
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (histIdxRef.current === -1) return
      histIdxRef.current += 1
      if (histIdxRef.current >= history.length) {
        histIdxRef.current = -1
        setInput(draftRef.current)
      } else {
        setInput(history[histIdxRef.current])
      }
    }
  }

  const renderLine = (l) => {
    if (l.kind === 'cmd') {
      return (
        <div className="term-line">
          <span className="term-prompt">$</span>
          <span className="term-out">{l.text}</span>
        </div>
      )
    }
    if (l.kind === 'bar') {
      const filled = '#'.repeat(l.progress || 0).padEnd(BAR_WIDTH, ' ')
      const pct = Math.round(((l.progress || 0) / BAR_WIDTH) * 100)
      /* Decorative: a progress bar that is re-rendered sixteen times per package
         has nothing to say to a screen reader. We capture the DOM ref to update
         it directly during animation, avoiding React re-renders. */
      return (
        <div
          ref={(el) => {
            if (el) barRefsRef.current.set(l.key, { el, label: l.label })
            else barRefsRef.current.delete(l.key)
          }}
          className="term-line term-out-dim"
          aria-hidden="true"
        >
          {` ${l.label.padEnd(18, ' ')} [${filled}] ${pct}%`}
        </div>
      )
    }
    const cls = l.kind === 'out-ok' ? 'term-ok' : `term-${l.kind}`
    return <div className={`term-line ${cls}`}>{l.text}</div>
  }

  return (
    <section id="terminal" className="sec" aria-labelledby="terminal-title">
      <SectionHead
        name="terminal"
        id="terminal-title"
        title="The terminal front door"
        lead="Click the window, type a command, or pick a chip. Tab completes, arrows walk history. Every response is generated locally."
      />

      <div className="term reveal">
        <div className="term-bar">
          <span>root@archbox:~</span>
        </div>

        <div
          className="term-body"
          ref={bodyRef}
          onClick={() => inputRef.current?.focus()}
        >
          {/* The log goes quiet while a scripted command plays, so the animated
              upgrade announces one summary (in the assertive region below)
              instead of firing ~130 partial-line updates. It is deliberately NOT
              aria-atomic: an ordinary appended line is announced on its own,
              rather than re-reading the whole transcript. */}
          <div
            role="log"
            aria-live={animating ? 'off' : 'polite'}
            aria-label="Terminal output"
          >
            {lines.map((l) => <div key={l.key}>{renderLine(l)}</div>)}
          </div>

          <div className="term-line term-input-row">
            <span className="term-prompt">$</span>
            <span className="term-input-wrap">
              {ghost && (
                <span className="term-ghost" aria-hidden="true" style={{ left: `${input.length}ch` }}>
                  {ghost}
                </span>
              )}
              <input
                ref={inputRef}
                className="term-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="type a command"
                aria-label="Terminal command input"
                readOnly={animating}
                aria-busy={animating}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
              />
            </span>
            <span className="term-cursor" aria-hidden="true" />
          </div>
        </div>

        {/* Deliberately outside the log: this is the only thing a screen reader
            hears for a scripted command, so it must not be suppressed with it. */}
        <p className="sr-only" role="status" aria-live="assertive" aria-atomic="true">{liveMessage}</p>

        <div className="term-chips" role="group" aria-label="Quick commands">
          {CHIPS.map((c) => (
            <button key={c} type="button" className="chip" onClick={() => run(c)}>
              {c}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
