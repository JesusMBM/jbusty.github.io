//! Static portfolio copy ported from `src/projects.js` and the live section components.

pub const BASE: &str = "/jbusty.github.io/";
pub const EMAIL: &str = "jbustillosmolina@gmail.com";
pub const LINKEDIN: &str = "https://www.linkedin.com/in/jesus-bm/";
pub const GITHUB: &str = "https://github.com/JesusMBM";
pub const EYEBROW: &str = "Jesus Bustillos-Molina \u{00b7} Cybersecurity & Applied AI";

pub const SECTION_IDS: [&str; 4] = ["top", "work", "about", "contact"];

pub struct NavLink {
    pub id: &'static str,
    pub href: &'static str,
    pub label: &'static str,
    pub marked: bool,
}

pub const NAV_LINKS: &[NavLink] = &[
    NavLink { id: "work", href: "#work", label: "Research", marked: false },
    NavLink { id: "about", href: "#about", label: "About", marked: false },
    NavLink { id: "contact", href: "#contact", label: "Contact", marked: true },
];

pub const FILTERS: &[&str] = &[
    "All",
    "AI Security",
    "AI Systems",
    "Economics & Infrastructure",
];

pub struct ResearchGroup {
    pub key: &'static str,
    pub label: &'static str,
    pub range: &'static str,
}

pub const RESEARCH_GROUPS: &[ResearchGroup] = &[
    ResearchGroup {
        key: "AI Security",
        label: "AI Security & Threat Intelligence",
        range: "01 \u{2013} 05",
    },
    ResearchGroup {
        key: "AI Systems",
        label: "AI Systems & Architecture",
        range: "06 \u{2013} 07",
    },
    ResearchGroup {
        key: "Economics & Infrastructure",
        label: "Economics & Infrastructure",
        range: "08 \u{2013} 09",
    },
];

#[derive(Clone, Copy)]
pub struct Project {
    pub number: &'static str,
    pub category: &'static str,
    pub title: &'static str,
    pub kind: &'static str,
    pub description: &'static str,
    pub tools: &'static [&'static str],
    pub status: &'static str,
    pub url: &'static str,
}

pub const PROJECTS: &[Project] = &[
    Project {
        number: "01",
        category: "AI Security",
        title: "The rise of CVEs in correlation to AI (cyber) capabilities",
        kind: "AI security / threat intelligence",
        description: "Quarterly CVE surges vs. frontier AI releases, the ARTEX autonomous pentest framework, how APTs use jailbroken models, and why the defender patch window is collapsing.",
        tools: &["CVE Surge", "ARTEX", "APT Jailbreaks", "Defender Window"],
        status: "Interactive threat dossier",
        url: "/jbusty.github.io/research/jbm-cve-ai-correlation/",
    },
    Project {
        number: "02",
        category: "AI Security",
        title: "When AI agents become cyber capabilities",
        kind: "AI security / capability evaluation",
        description: "A technical research dossier on autonomous replication, adaptive worms, vulnerability reproduction, exploit capability ladders, benchmark math, and blue-team controls.",
        tools: &["ARA", "ExploitBench", "CyberGym", "Threat Modeling", "Benchmark Statistics"],
        status: "Technical research dossier",
        url: "/jbusty.github.io/research/jbm-ai-cybersecurity-frontier/",
    },
    Project {
        number: "03",
        category: "AI Security",
        title: "When AI agents cross security boundaries",
        kind: "AI security review",
        description: "What recent incidents tell us about access limits, testing environments, and the difference between a reported event and a proven finding.",
        tools: &["AI Security", "Sandboxing", "Threat Modeling"],
        status: "Field note",
        url: "/jbusty.github.io/research/jbm-agent-sandbox-review/",
    },
    Project {
        number: "04",
        category: "AI Security",
        title: "Can decoys mislead AI attackers?",
        kind: "AI security review",
        description: "What one study found when AI models were asked to choose between simulated files, links, and decoys\u{2014}and what it cannot prove.",
        tools: &["AI Security", "Cyber Deception", "LLM Evaluation"],
        status: "Visual research",
        url: "https://jesusmbm.github.io/jbusty.github.io/honeyquest/",
    },
    Project {
        number: "05",
        category: "AI Security",
        title: "How teams build safer software",
        kind: "Software security research",
        description: "An everyday guide to checking risks from planning through maintenance, with three common approaches explained.",
        tools: &["Secure SDLC", "STRIDE", "PASTA", "NIST SSDF"],
        status: "Visual research",
        url: "/jbusty.github.io/research/jbm-secure-sdlc/",
    },
    Project {
        number: "06",
        category: "AI Systems",
        title: "How AI agents work",
        kind: "AI systems research",
        description: "Follow a task from the first instruction to an action, a result, and a check. Learn where human approval and safety limits belong.",
        tools: &["Agent Loops", "Graph Workflows", "Evaluation", "Safety"],
        status: "Visual research",
        url: "/jbusty.github.io/research/jbm-agent-architecture/",
    },
    Project {
        number: "07",
        category: "AI Systems",
        title: "What \u{201c}open\u{201d} means for an AI model",
        kind: "AI ecosystem research",
        description: "Understand what you can download, change, and use\u{2014}and why the specific license matters.",
        tools: &["Open Weights", "Open Source AI", "Model Policy", "AI Infrastructure"],
        status: "Visual explainer",
        url: "/jbusty.github.io/research/jbm-open-models-explained/",
    },
    Project {
        number: "08",
        category: "Economics & Infrastructure",
        title: "What an AI agent actually costs",
        kind: "Agent economics research",
        description: "Try a cost calculator, compare dated provider prices, and see why repeated steps and reused text change the bill.",
        tools: &["Agent Harnesses", "Token Economics", "Prompt Caching", "Context Engineering"],
        status: "Interactive explainer",
        url: "/jbusty.github.io/research/jbm-harness-economics/",
    },
    Project {
        number: "09",
        category: "Economics & Infrastructure",
        title: "How satellite systems stay secure",
        kind: "Space systems security",
        description: "See how satellites, ground stations, radio links, and user devices work together\u{2014}and what each needs to stay secure.",
        tools: &["Space Systems", "Threat Modeling", "NIST"],
        status: "Visual investigation",
        url: "/jbusty.github.io/research/jbm-satellite-cyber/",
    },
];

pub struct SnapshotItem {
    pub tag: &'static str,
    pub title: &'static str,
    pub summary: &'static str,
    pub work_link: bool,
}

pub const SNAPSHOT: &[SnapshotItem] = &[
    SnapshotItem {
        tag: "NOW \u{00b7} JUN 2025 \u{2013} PRESENT",
        title: "Cybersecurity Analyst, Textron Aviation",
        summary: "Built a 7-agent Copilot Studio orchestrator across 135 application folders for NIST SP 800-171 and CMMC Level 2.",
        work_link: false,
    },
    SnapshotItem {
        tag: "AUTOMATION \u{00b7} PYTHON",
        title: "CVE Intelligence Monitor",
        summary: "Correlates ~1,900 CVEs with internal assets, CISA KEV, EPSS, and 8 threat-intel sources to prioritize remediation.",
        work_link: false,
    },
    SnapshotItem {
        tag: "RESEARCH \u{00b7} OPEN ACCESS",
        title: "9 Interactive AI & Security Dossiers",
        summary: "Plain-English guides on CVE surges, agent architecture, sandboxes, and orbital security.",
        work_link: true,
    },
];

pub const ASCII_MODES: &[(&str, &str)] = &[
    ("wave", "ASCII"),
    ("stars", "Stars"),
    ("folds", "Folds"),
    ("dotted", "Dotted"),
];

pub struct Experience {
    pub range: &'static str,
    pub role: &'static str,
    pub bullets: &'static [&'static str],
    pub tags: &'static [&'static str],
}

pub const EXPERIENCE: &[Experience] = &[
    Experience {
        range: "Jun 2025 \u{2013} Present",
        role: "Cybersecurity Analyst \u{00b7} Textron Aviation",
        bullets: &[
            "Built a Microsoft Copilot Studio baseline orchestrator (7 specialized agents across 135 application folders) checking corporate policy, NIST SP 800-171, and CMMC Level 2.",
            "Built a Python CVE monitor correlating ~1,900 CVEs with internal assets, CISA KEV, EPSS, and 8 threat-intel sources; supported EY audits, DIBCAC assessments, and CMMC reviews.",
        ],
        tags: &["Copilot Studio", "Claude Opus", "Python", "CISA KEV", "NIST SP 800-171", "CMMC L2"],
    },
    Experience {
        range: "Summer 2024",
        role: "Information Systems Security Analyst Intern \u{00b7} Textron Aviation",
        bullets: &[
            "Supported IT Risk Management security analysis and vulnerability investigations using Python, PowerShell, Nmap, network traffic analysis, and firewall configuration.",
        ],
        tags: &["Python", "PowerShell", "Nmap", "Network Analysis"],
    },
    Experience {
        range: "Project",
        role: "LNB Airlines \u{00b7} Scheduling Assistant",
        bullets: &[
            "Built a C#, Azure OpenAI, and Azure SQL scheduling & email-classification app with API retries, fallbacks, environment-based secrets, and GitHub Actions CI.",
        ],
        tags: &["C#", "Azure OpenAI", "Azure SQL", "GitHub Actions"],
    },
];

pub const SECURITY_SKILLS: &[&str] = &[
    "Vulnerability management",
    "CISA KEV",
    "NIST SP 800-171",
    "CMMC Level 2",
    "DFARS",
    "Audit evidence",
];

pub const DEVELOPMENT_SKILLS: &[&str] = &[
    "Copilot Studio",
    "Agent orchestration",
    "Python",
    "PowerShell",
    "SQL",
    "C#",
    "Azure OpenAI",
    "REST APIs",
    "GitHub Actions",
];

pub fn featured(project: &Project, filter: &str) -> bool {
    project.number == "01" && (filter == "All" || filter == "AI Security")
}

pub fn copyright_year() -> u32 {
    js_sys::Date::new_0().get_full_year() as u32
}

pub fn gate_starts_open() -> bool {
    let hash = web_sys::window()
        .and_then(|window| window.location().hash().ok())
        .unwrap_or_default();
    hash.is_empty() || hash == "#top"
}
