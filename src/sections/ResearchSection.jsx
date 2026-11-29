import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { projects } from '../projects'
import { SpotlightSurface } from '../motion/primitives'

const FILTER_TABS = ['All', 'AI Security', 'AI Systems', 'Economics & Infrastructure']

const RESEARCH_GROUPS = [
  {
    key: 'AI Security',
    label: 'AI Security & Threat Intelligence',
    range: '01 – 05',
    categories: ['AI Security'],
  },
  {
    key: 'AI Systems',
    label: 'AI Systems & Architecture',
    range: '06 – 07',
    categories: ['AI Systems'],
  },
  {
    key: 'Economics & Infrastructure',
    label: 'Economics & Infrastructure',
    range: '08 – 09',
    categories: ['Economics & Infrastructure'],
  },
]

function isFeaturedProject(project, activeFilter) {
  return (
    project.number === '01' &&
    (activeFilter === 'All' || activeFilter === 'AI Security')
  )
}

function ProjectCard({ project, featured }) {
  const tools = project.tools.slice(0, 4)

  return (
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
  )
}

function ResearchGroup({ group, items, activeFilter }) {
  return (
    <div className="research-group" key={group.key}>
      <div className="research-group-head">
        <h3 className="research-group-title">{group.label}</h3>
        <span className="research-group-meta">
          {group.range} · {items.length} guides
        </span>
      </div>
      <div className="research-grid">
        {items.map((project) => (
          <motion.div
            key={`${project.number}-${project.title}`}
            layout
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            style={{ display: 'contents' }}
          >
            <ProjectCard
              project={project}
              featured={isFeaturedProject(project, activeFilter)}
            />
          </motion.div>
        ))}
      </div>
    </div>
  )
}

export default function ResearchSection() {
  const [activeFilter, setActiveFilter] = useState('All')

  const groupsToRender = useMemo(() => {
    const withItems = RESEARCH_GROUPS.map((group) => ({
      ...group,
      items: projects.filter((p) => group.categories.includes(p.category)),
    }))

    if (activeFilter === 'All') {
      return withItems
    }

    return withItems.filter((group) => group.key === activeFilter)
  }, [activeFilter])

  return (
    <section id="work" className="research shell">
      <header className="section-head">
        <div>
          <p className="eyebrow">01 / Selected research</p>
          <h2>Understand the systems you use.</h2>
        </div>
        <p>
          Nine visual guides and technical dossiers with everyday examples, clear explanations,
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

      <div className="research-groups">
        <AnimatePresence mode="popLayout">
          {groupsToRender.map((group) => (
            <motion.div
              key={group.key}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            >
              <ResearchGroup
                group={group}
                items={group.items}
                activeFilter={activeFilter}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </section>
  )
}