import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { projects } from '../projects'
import { SpotlightSurface } from '../motion/primitives'

const FILTER_TABS = ['All', 'AI Security', 'AI Systems', 'Economics & Policy']

function categoryForProject(project) {
  const type = project.type.toLowerCase()
  const tools = project.tools.join(' ').toLowerCase()

  if (
    type.includes('economics') ||
    /token economics|agent harnesses|context engineering/.test(tools)
  ) {
    return 'Economics & Policy'
  }

  if (
    type.includes('security') ||
    type.includes('cyber') ||
    tools.includes('ai security') ||
    (type.includes('ai') && type.includes('capability'))
  ) {
    return 'AI Security'
  }

  return 'AI Systems'
}

export default function ResearchSection() {
  const [activeFilter, setActiveFilter] = useState('All')

  const filteredProjects = useMemo(() => {
    if (activeFilter === 'All') return projects
    return projects.filter((project) => categoryForProject(project) === activeFilter)
  }, [activeFilter])

  return (
    <section id="work" className="research shell">
      <header className="section-head">
        <div>
          <p className="eyebrow">01 / Selected research</p>
          <h2>Understand the systems you use.</h2>
        </div>
        <p>
          Eight visual guides and technical dossiers with everyday examples, clear explanations,
          and links to original evidence.
        </p>
      </header>

      <div className="filter-bar" role="tablist" aria-label="Filter research by topic">
        {FILTER_TABS.map((tab) => {
          const isActive = activeFilter === tab
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`filter-tab${isActive ? ' active' : ''}`}
              onClick={() => setActiveFilter(tab)}
            >
              {isActive ? (
                <motion.span
                  className="filter-pill"
                  layoutId="research-filter-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                />
              ) : null}
              <span className="filter-label">{tab}</span>
            </button>
          )
        })}
      </div>

      <div className="research-grid">
        <AnimatePresence mode="popLayout">
          {filteredProjects.map((project, index) => {
            const featured = activeFilter === 'All' && index === 0
            const tools = project.tools.slice(0, 4)

            return (
              <motion.div
                key={`${project.number}-${project.title}`}
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                style={{ display: 'contents' }}
              >
                <SpotlightSurface
                  as="a"
                  className={`research-card${featured ? ' featured' : ''}`}
                  href={project.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <div className="card-meta">
                    <span>
                      {project.number} / {project.type}
                    </span>
                    <span className="card-arrow" aria-hidden="true">
                      ↗
                    </span>
                  </div>
                  <div>
                    <h3>{project.title}</h3>
                    <p>{project.description}</p>
                    <div className="card-tags">
                      {tools.map((tool) => (
                        <span className="card-tag" key={tool}>
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="card-bottom">
                    <span>{project.status}</span>
                    <span>
                      Read research
                      <span className="sr-only"> (opens in a new tab)</span>{' '}
                      <span aria-hidden="true">↗</span>
                    </span>
                  </div>
                </SpotlightSurface>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </section>
  )
}