const EXPERIENCE = [
  {
    range: 'Jun 2025 – Present',
    role: 'Cybersecurity Analyst · Textron Aviation',
    bullets: [
      'Built a Microsoft Copilot Studio baseline orchestrator (7 specialized agents across 135 application folders) checking corporate policy, NIST SP 800-171, and CMMC Level 2.',
      'Built a Python CVE monitor correlating ~1,900 CVEs with internal assets, CISA KEV, EPSS, and 8 threat-intel sources; supported EY audits, DIBCAC assessments, and CMMC reviews.',
    ],
    tags: ['Copilot Studio', 'Claude Opus', 'Python', 'CISA KEV', 'NIST SP 800-171', 'CMMC L2'],
  },
  {
    range: 'Summer 2024',
    role: 'Information Systems Security Analyst Intern · Textron Aviation',
    bullets: [
      'Supported IT Risk Management security analysis and vulnerability investigations using Python, PowerShell, Nmap, network traffic analysis, and firewall configuration.',
    ],
    tags: ['Python', 'PowerShell', 'Nmap', 'Network Analysis'],
  },
  {
    range: 'Project',
    role: 'LNB Airlines · Scheduling Assistant',
    bullets: [
      'Built a C#, Azure OpenAI, and Azure SQL scheduling & email-classification app with API retries, fallbacks, environment-based secrets, and GitHub Actions CI.',
    ],
    tags: ['C#', 'Azure OpenAI', 'Azure SQL', 'GitHub Actions'],
  },
]

const SECURITY_SKILLS = [
  'Vulnerability management',
  'CISA KEV',
  'NIST SP 800-171',
  'CMMC Level 2',
  'DFARS',
  'Audit evidence',
]

const DEVELOPMENT_SKILLS = [
  'Copilot Studio',
  'Agent orchestration',
  'Python',
  'PowerShell',
  'SQL',
  'C#',
  'Azure OpenAI',
  'REST APIs',
  'GitHub Actions',
]

export default function AboutSection() {
  return (
    <section id="about" className="about shell">
      <div className="about-lead">
        <p className="eyebrow">02 / About</p>
        <h2>
          Curiosity, with
          <br />
          a security mindset.
        </h2>
      </div>
      <div className="about-body">
        <p className="intro">
          I’m Jesus Bustillos-Molina, a Cybersecurity Analyst at Textron Aviation in Wichita, KS. I build
          AI-assisted security tools for configuration reviews and vulnerability prioritization, and write open
          research guides.
        </p>
        <dl className="credentials">
          <div className="credential-item">
            <dt>Education</dt>
            <dd>
              M.S. Cybersecurity &amp; Information Assurance, Western Governors University (in progress) · B.S.
              Management Information Systems &amp; Data Analytics Certificate, Kansas State University
            </dd>
          </div>
          <div className="credential-item">
            <dt>Certifications</dt>
            <dd>ISC2 Certified in Cybersecurity (CC) · CompTIA CySA+</dd>
          </div>
          <div className="credential-item">
            <dt>Languages &amp; Links</dt>
            <dd>
              English &amp; Spanish ·{' '}
              <a
                href="https://www.linkedin.com/in/jesus-bm/"
                target="_blank"
                rel="noopener noreferrer"
                className="credential-link"
              >
                LinkedIn ↗
              </a>
            </dd>
          </div>
        </dl>
      </div>

      <div className="about-experience">
        <p className="eyebrow experience-eyebrow">Experience &amp; Selected Builds</p>
        <ul className="experience-list">
          {EXPERIENCE.map((entry) => (
            <li key={entry.role} className="experience-item">
              <div className="experience-meta">
                <time dateTime={entry.range}>{entry.range}</time>
                <p className="experience-role">{entry.role}</p>
              </div>
              <div className="experience-body">
                <ul className="experience-bullets">
                  {entry.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
                <div className="tag-row" aria-label="Technologies">
                  {entry.tags.map((tag) => (
                    <span key={tag} className="tag-pill">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="about-skills">
        <p className="eyebrow skills-eyebrow">Technical Skills</p>
        <div className="skills-grid">
          <div className="skill-group">
            <h3>Security</h3>
            <div className="tag-row">
              {SECURITY_SKILLS.map((skill) => (
                <span key={skill} className="tag-pill">
                  {skill}
                </span>
              ))}
            </div>
          </div>
          <div className="skill-group">
            <h3>Development</h3>
            <div className="tag-row">
              {DEVELOPMENT_SKILLS.map((skill) => (
                <span key={skill} className="tag-pill">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}