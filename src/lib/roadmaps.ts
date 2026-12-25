export type RoadmapTopic = { id: string; label: string };

export type RoadmapStage = {
  level: string;
  title: string;
  topics: RoadmapTopic[];
};
export type DomainRoadmap = { domain: string; branch: string; stages: RoadmapStage[] };

export const DOMAIN_BRANCHES: Record<string, string[]> = {
  "Web Development": ["Frontend", "Backend", "Full Stack"],
  "App Development": ["Android", "iOS", "Cross-Platform"],
  "UI/UX Design": ["UI Design", "UX Research", "Product Design"],
  "AI / Machine Learning": ["Machine Learning", "Deep Learning", "NLP"],
  "Data Science": ["Data Analysis", "Data Engineering", "Data Visualization"],
  Cybersecurity: ["Ethical Hacking", "SOC Analyst", "Application Security"],
  "Cloud / DevOps": ["Cloud Engineering", "DevOps", "SRE"],
  "Game Development": ["Game Design", "Unity Development", "Unreal Development"],
  "Digital Marketing": ["SEO", "Social Media Marketing", "Performance Marketing"],
  "Content Creation": ["Video Content", "Writing", "Graphic Content"],
};

type TopicBank = { basics: string[]; beginner: string[]; intermediate: string[]; advanced: string[] };

const BANKS: Record<string, TopicBank> = {
  "Web Development": {
    basics: ["How the web works (HTTP, browsers, DNS)", "HTML, CSS, responsive layout (Flexbox/Grid)", "JavaScript fundamentals", "Git and GitHub workflow", "Terminal and editor basics"],
    beginner: ["Build pages/components for {branch}", "Forms, validation and DOM/UI events", "Fetch APIs and JSON", "REST API basics (GET/POST/PUT/DELETE)", "Debugging with browser DevTools"],
    intermediate: ["Modern framework patterns for {branch}", "Database basics or state management", "Authentication (login/signup, sessions)", "File uploads and dashboards", "Deploy a real project end-to-end"],
    advanced: ["Testing and performance basics", "Security best practices (auth, validation, secrets)", "CI/CD and proper deployment", "Monitoring, logging and error handling", "Portfolio projects and code reviews"],
  },
  "App Development": {
    basics: ["Programming basics (variables, loops, functions, OOP)", "Mobile UI concepts and layouts", "Git/GitHub and IDE setup", "How apps are structured", "First hello-world app for {branch}"],
    beginner: ["Navigation and screens in {branch} apps", "Lists, forms and user input", "Local storage", "Permissions and app lifecycle", "API calls and showing remote data"],
    intermediate: ["Clean architecture (e.g. MVVM) for {branch}", "State management", "Authentication in mobile apps", "Device features (camera, notifications, location)", "Responsive design for many screen sizes"],
    advanced: ["Testing and debugging", "Performance and security hardening", "Play Store / App Store publishing", "Analytics and crash reporting", "CI/CD for mobile builds"],
  },
  "UI/UX Design": {
    basics: ["Color theory and typography", "Layout, spacing and visual hierarchy", "Figma basics", "What {branch} is and core principles", "Designing for users, not yourself"],
    beginner: ["Wireframes and low-fi prototypes", "UI components and consistency", "Mobile/web design patterns", "User flows and journeys", "Gathering feedback and iterating"],
    advanced: ["Advanced prototyping in Figma", "Design systems and tokens", "Accessibility (contrast, touch targets)", "Handoff to developers", "Portfolio case studies"],
    intermediate: ["Usability testing and research basics", "Accessibility and responsive design", "Interaction details and microcopy", "Design critique and iteration", "Measuring design impact"],
  },
  "AI / Machine Learning": {
    basics: ["Python and data tools (NumPy/Pandas)", "Statistics and linear algebra basics", "Data cleaning and exploration", "What {branch} means in practice", "Train/test concepts"],
    beginner: ["Supervised learning basics", "Regression vs classification", "Model evaluation metrics", "First models with scikit-learn / a framework", "Handling missing data"],
    intermediate: ["Feature engineering", "Cross-validation and tuning", "Working with real datasets end-to-end", "Experiment tracking", "Explaining model results"],
    advanced: ["Model deployment (APIs/apps)", "Monitoring and data drift", "Responsible AI and bias checks", "MLOps basics", "Capstone ML project"],
  },
  "Data Science": {
    basics: ["Spreadsheets and SQL basics", "Statistics fundamentals", "Data types and cleaning", "Charts and when to use them", "Thinking with data"],
    beginner: ["Python for analysis (Pandas)", "Exploratory data analysis", "SQL joins and aggregations", "Dashboards and reports", "Storytelling with charts"],
    intermediate: ["Metrics, KPIs and funnels", "A/B testing basics", "Stakeholder communication", "Automating reports", "Data quality checks"],
    advanced: ["Advanced {branch} workflows", "Experiment design", "Working with large datasets", "Data pipelines basics", "Portfolio analytics projects"],
  },
  Cybersecurity: {
    basics: ["Networking basics (TCP/IP, DNS)", "Linux and OS fundamentals", "How web apps and auth work", "Security mindset and ethics (labs only)", "Basic scripting"],
    beginner: ["OWASP Top 10", "Recon and enumeration basics", "Vulnerability scanning (labs)", "Logs and alert basics", "Common attacks and defenses"],
    intermediate: ["Hands-on labs/CTFs for {branch}", "Writing clear security reports", "Incident response lifecycle", "Threat modeling", "Hardening systems and apps"],
    advanced: ["Advanced {branch} practice", "Blue/red team concepts", "Cloud security monitoring", "Responsible disclosure", "Certification/role path planning"],
  },
  "Cloud / DevOps": {
    basics: ["Linux and command line", "Networking and HTTP basics", "Git/GitHub", "Cloud concepts (compute, storage, network)", "Scripting basics"],
    beginner: ["Deploy an app to the cloud", "Containers (Docker) basics", "CI/CD pipelines", "IAM and secrets basics", "Monitoring basics"],
    intermediate: ["Infrastructure as code basics", "Kubernetes basics", "Databases and scaling in cloud", "Logging/metrics/tracing", "Cost basics"],
    advanced: ["High availability design", "Automation at scale", "Incident response and postmortems", "Security in pipelines", "Production {branch} capstone"],
  },
  "Game Development": {
    basics: ["Game genres, mechanics and core loops", "Engine/editor basics for {branch}", "Basic programming (C#/C++/Blueprints)", "Assets, scenes and prefabs", "Version control for games"],
    beginner: ["Player movement and input", "Physics, collisions and camera", "UI, menus and HUD", "Audio and animation basics", "Build a small playable prototype"],
    intermediate: ["Game systems (AI, inventory, saving)", "Level design workflow", "Optimization basics", "Playtesting and iteration", "Polishing juice/feedback feel"],
    advanced: ["Advanced {branch} techniques", "Performance profiling", "Build and publish your game", "Multiplayer basics (optional)", "Portfolio demo/release"],
  },
  "Digital Marketing": {
    basics: ["How marketing funnels work", "Audience and niche basics", "Content formats per platform", "Brand voice and consistency", "Basic analytics"],
    beginner: ["{branch} core concepts and tools", "Content calendar and hooks", "Copywriting basics", "Tracking (pixels/tags/analytics)", "Posting/running consistently"],
    intermediate: ["Campaign planning", "A/B testing creatives", "Reading analytics and adjusting", "CRO and landing pages", "Audience segmentation"],
    advanced: ["Scaling what works", "Attribution and ROI reporting", "Automation/rules", "Cross-channel strategy for {branch}", "Client/portfolio case studies"],
  },
  "Content Creation": {
    basics: ["Pick a niche and audience", "Storytelling and hooks", "Basic tools setup", "Consistency and formats", "Studying creators in {branch}"],
    beginner: ["Create your first pieces regularly", "Basic editing workflow", "Titles/thumbnails/headlines", "Lighting/audio or writing clarity basics", "Posting schedule"],
    intermediate: ["Analytics: retention and clicks", "Content strategy and pillars", "Repurposing one idea everywhere", "Collaborations", "Building a recognizable style"],
    advanced: ["Monetization basics", "Production quality systems", "Team/workflow scaling", "Community building", "Long-term brand/portfolio"],
  },
};

function fill(topics: string[], branch: string) {
  return topics.map((t) => t.replaceAll("{branch}", branch));
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Stable, unique topic IDs derived from the stage + topic text (not array
// position), e.g. "foundations:networking-basics-tcp-ip-dns".
function toTopics(labels: string[], level: string): RoadmapTopic[] {
  return labels.map((label) => ({ id: `${slugify(level)}:${slugify(label)}`, label }));
}

// Saved progress may contain legacy positional keys ("<stage>:<topic>") from
// the first version; map those onto the topic IDs for the same roadmap and
// drop anything that no longer matches a real topic.
export function normalizeRoadmapProgress(
  raw: Record<string, string[]> | null | undefined,
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!raw) return out;
  for (const [roadmapKey, keys] of Object.entries(raw)) {
    const sep = roadmapKey.indexOf("|");
    if (sep < 0) continue;
    const roadmap = getRoadmap(roadmapKey.slice(0, sep), roadmapKey.slice(sep + 1));
    if (!roadmap) continue;
    const legacyToId = new Map<string, string>(
      roadmap.stages.flatMap((stage, s) => stage.topics.map((topic, t) => [`${s}:${t}`, topic.id] as const)),
    );
    const valid = new Set(roadmap.stages.flatMap((stage) => stage.topics.map((topic) => topic.id)));
    const normalized = (keys ?? []).map((key) => legacyToId.get(key) ?? key).filter((key) => valid.has(key));
    if (normalized.length > 0) out[roadmapKey] = [...new Set(normalized)];
  }
  return out;
}

// Pure toggle used by the page: returns a new progress map with exactly one
// topic added/removed under exactly one roadmap key.
export function applyTopicToggle(
  progress: Record<string, string[]>,
  roadmapKey: string,
  topicId: string,
): Record<string, string[]> {
  const current = progress[roadmapKey] ?? [];
  const nextList = current.includes(topicId) ? current.filter((key) => key !== topicId) : [...current, topicId];
  const next = { ...progress };
  if (nextList.length > 0) next[roadmapKey] = nextList;
  else delete next[roadmapKey];
  return next;
}

export function getBranchesForDomain(domain: string): string[] {
  return DOMAIN_BRANCHES[domain] || [];
}

export function getRoadmap(domain: string, branch: string): DomainRoadmap | null {
  const bank = BANKS[domain];
  if (!bank || !branch) return null;
  return {
    domain,
    branch,
    stages: [
      { level: "Foundations", title: `Getting Started with ${branch}`, topics: toTopics(fill(bank.basics, branch), "Foundations") },
      { level: "Core Concepts", title: `Core ${branch} Skills`, topics: toTopics(fill(bank.beginner, branch), "Core Concepts") },
      { level: "Advanced Concepts", title: `Building Real ${branch} Work`, topics: toTopics(fill(bank.intermediate, branch), "Advanced Concepts") },
      { level: "Practical Projects", title: `Real-World ${branch} Projects`, topics: toTopics(fill(bank.advanced, branch), "Practical Projects") },
    ],
  };
}
