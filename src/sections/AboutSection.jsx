import { SpotlightSurface, StaggerGroup, StaggerItem } from '../motion/primitives'

const CAPABILITIES = [
  {
    index: '01',
    title: 'Build',
    body: 'Create AI tools and automate tasks with Python, Azure OpenAI, and software workflows',
  },
  {
    index: '02',
    title: 'Check',
    body: 'Test whether a system completes its task, at what cost, and with what mistakes',
  },
  {
    index: '03',
    title: 'Protect',
    body: 'Limit what tools can access, record their actions, and check software before release',
  },
  {
    index: '04',
    title: 'Investigate',
    body: 'Review activity records, find security weaknesses, and explain risk to decision-makers',
  },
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
          I’m Jesus. I work in cybersecurity and build AI tools. I’m interested in what happens when
          software can plan steps, use other systems, and make decisions on our behalf.
        </p>
        <p>
          I’m a Cyber Security Analyst at Textron Aviation in Wichita, where I have worked full time since
          June 2025. I investigate security weaknesses, help teams plan fixes, coordinate risk reviews, and
          develop security automation. That work shapes the questions I bring to AI: does it work, where can
          it fail, and which checks help?
        </p>
        <dl className="credentials">
          <div className="credential-item">
            <dt>Education</dt>
            <dd>
              Bachelor of Science in Management Information Systems, Kansas State University · Data Analytics
              Certificate
            </dd>
          </div>
          <div className="credential-item">
            <dt>Continuing study</dt>
            <dd>
              Master of Science in Cybersecurity and Information Assurance, Western Governors University · In
              progress
            </dd>
          </div>
          <div className="credential-item">
            <dt>Certifications</dt>
            <dd>ISC2 Certified in Cybersecurity (CC) · CompTIA CySA+</dd>
          </div>
        </dl>
      </div>

      <StaggerGroup className="capabilities">
        {CAPABILITIES.map((cap) => (
          <StaggerItem key={cap.index}>
            <SpotlightSurface className="capability-card">
              <p className="capability-index">{cap.index}</p>
              <h3>{cap.title}</h3>
              <p>{cap.body}</p>
            </SpotlightSurface>
          </StaggerItem>
        ))}
      </StaggerGroup>
    </section>
  )
}