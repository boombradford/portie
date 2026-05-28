import React from "react";
import ReactDOM from "react-dom/client";
import "./styles.css";

type RoleStatus = "Research" | "Packet Ready" | "Applied" | "Follow Up" | "Rejected";

type Role = {
  id: string;
  title: string;
  company: string;
  source: string;
  url: string;
  description: string;
  status: RoleStatus;
  fitLane: string;
  lastTouch: string;
  location?: string;
  department?: string;
  provider?: JobProvider | "manual";
  boardSlug?: string;
  rawId?: string;
  fetchedAt?: string;
  sourceUrl?: string;
  isReal?: boolean;
  sourceKey?: string;
  descriptionHash?: string;
  firstSeenAt?: string;
  lastSeenAt?: string;
  postingStatus?: string;
};

type JobProvider = "greenhouse" | "lever" | "ashby" | "smartrecruiters" | "workable" | "recruitee" | "workday";

type JobBoard = {
  provider: JobProvider;
  slug: string;
  company: string;
};

type ScoreResult = {
  total: number;
  strengths: string[];
  redFlags: string[];
  tags: string[];
  breakdown: {
    role: number;
    skills: number;
    proof: number;
    seniority: number;
    workflow: number;
  };
};

type IconName =
  | "arrow-up-right"
  | "bot"
  | "briefcase"
  | "check"
  | "clipboard"
  | "download"
  | "file"
  | "gauge"
  | "link"
  | "mail"
  | "plus"
  | "refresh"
  | "search"
  | "send"
  | "settings"
  | "sparkles"
  | "user"
  | "x";

const iconPaths: Record<IconName, string> = {
  "arrow-up-right": "M7 17 17 7M9 7h8v8",
  bot: "M12 8V4M8 4h8M6 12a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v5a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3v-5ZM9 13h.01M15 13h.01M10 17h4",
  briefcase: "M9 7V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1M4 8h16v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Zm0 5h16",
  check: "m5 12 4 4L19 6",
  clipboard: "M9 4h6l1 2h2v14H6V6h2l1-2Zm0 6h6M9 14h6",
  download: "M12 4v10m0 0 4-4m-4 4-4-4M5 18h14",
  file: "M7 3h7l4 4v14H7V3Zm7 0v5h5M9 13h6M9 17h6",
  gauge: "M4 14a8 8 0 0 1 16 0M12 14l4-4M6 18h12",
  link: "M10 13a5 5 0 0 0 7.5.5l1.5-1.5a5 5 0 0 0-7-7L11 6M14 11a5 5 0 0 0-7.5-.5L5 12a5 5 0 0 0 7 7l1-1",
  mail: "M4 6h16v12H4V6Zm0 1 8 6 8-6",
  plus: "M12 5v14M5 12h14",
  refresh: "M20 12a8 8 0 0 1-14 5M4 12a8 8 0 0 1 14-5M18 3v4h-4M6 21v-4h4",
  search: "m21 21-4.5-4.5M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z",
  send: "m4 12 16-8-5 16-3-7-8-1Zm8 1 8-9",
  settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm8 4h2M2 12h2M12 2v2M12 20v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4",
  sparkles: "M12 3 9.5 9.5 3 12l6.5 2.5L12 21l2.5-6.5L21 12l-6.5-2.5L12 3ZM5 4v4M3 6h4M19 16v4M17 18h4",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0",
  x: "M6 6l12 12M18 6 6 18",
};

const profile = {
  name: "Zach Grzeskowiak",
  target: "Applied AI systems builder",
  proof:
    "Director of AI at 1905 New Media, founder of Flux Nine Labs, builder of Scout, Kevin, Skovie.bio, WaveReact, Axiomera, and custom AI client tools.",
  strengths: [
    "AI implementation leadership",
    "React dashboards and internal tools",
    "OpenAI and Anthropic API integration",
    "Workflow automation",
    "Non-technical team adoption",
    "Reporting dashboards and data pipelines",
    "Agentic workflows and MCP tooling",
  ],
};

const storageKeys = {
  keywords: "rolescout.keywords.v2",
  minScore: "rolescout.minScore.v2",
  boards: "rolescout.boards.v2",
};

const defaultBoardsText = [
  "greenhouse:anthropic:Anthropic",
  "greenhouse:vercel:Vercel",
  "greenhouse:figma:Figma",
  "greenhouse:scaleai:Scale AI",
  "greenhouse:descript:Descript",
  "greenhouse:airtable:Airtable",
  "greenhouse:gusto:Gusto",
  "greenhouse:intercom:Intercom",
  "lever:mistral:Mistral AI",
  "ashby:cursor:Cursor",
  "ashby:perplexity:Perplexity",
  "ashby:linear:Linear",
  "ashby:langchain:LangChain",
].join("\n");

const defaultKeywords =
  "AI, agent, automation, solutions engineer, applied AI, forward deployed, workflow, dashboard, API";

const roleKeywords = [
  "ai solutions",
  "applied ai",
  "implementation",
  "automation",
  "internal tools",
  "dashboard",
  "dashboards",
  "workflow",
  "agent",
  "agents",
  "customer-facing",
  "prototype",
  "prototyping",
  "solutions engineer",
  "forward deployed",
  "technical consultant",
  "api",
  "apis",
  "openai",
  "anthropic",
  "react",
  "python",
  "supabase",
  "zapier",
  "n8n",
  "training",
  "adoption",
];

const redFlagKeywords = [
  "phd",
  "research",
  "cuda",
  "distributed training",
  "pretraining",
  "pytorch internals",
  "kubernetes",
  "publish papers",
  "computer vision phd",
  "reinforcement learning research",
];

const targetTitleKeywords = [
  "applied ai",
  "ai engineer",
  "ai solutions",
  "solutions engineer",
  "solutions architect",
  "forward deployed",
  "automation",
  "agent",
  "product engineer",
  "gtm engineer",
  "developer success",
  "developer advocate",
  "customer engineer",
  "technical engagement",
  "implementation",
];

const softTitleKeywords = ["engineer", "architect", "product", "technical", "customer success", "solutions", "developer"];

const badTitleKeywords = [
  "account executive",
  "sales development",
  "sales manager",
  "accounting",
  "legal",
  "counsel",
  "finance",
  "benefits",
  "recruiting",
  "recruiter",
  "electrical",
  "data center",
  "facilities",
  "events",
  "hrbp",
  "portfolio planning",
  "communications manager",
];

const maxLiveImports = 30;

function scoreRole(role: Role): ScoreResult {
  const title = role.title.toLowerCase();
  const text = `${role.title} ${role.company} ${role.description}`.toLowerCase();
  const matches = roleKeywords.filter((keyword) => text.includes(keyword));
  const flags = redFlagKeywords.filter((keyword) => text.includes(keyword));
  const hasStrongTitle = includesAny(title, targetTitleKeywords);
  const hasSoftTitle = includesAny(title, softTitleKeywords);
  const titlePenalty = badTitleKeywords.filter((keyword) => title.includes(keyword)).length * 18;

  let roleFit =
    hasStrongTitle
      ? 22
      : hasSoftTitle
        ? 15
        : includesAny(text, ["ai", "llm", "agent"])
          ? 8
          : 5;

  const skills = Math.min(24, matches.length * 2.1);
  const proof = includesAny(text, ["dashboard", "workflow", "customer", "client", "internal tools", "reporting"])
    ? 20
    : 12;
  const seniority = includesAny(text, ["lead", "ambiguous", "stakeholder", "train", "adoption", "customer"])
    ? 16
    : 10;
  const workflow = includesAny(text, ["workflow", "sop", "operator", "process", "automation", "crm"])
    ? 18
    : 9;
  const penalty = flags.length * 10 + titlePenalty;
  let total = Math.max(12, Math.min(98, Math.round(roleFit + skills + proof + seniority + workflow - penalty)));

  if (!hasStrongTitle && !hasSoftTitle) total = Math.min(total, 62);
  if (titlePenalty > 0) total = Math.min(total, 69);

  const strengths = [
    hasStrongTitle && "Role title directly matches your applied AI / solutions lane.",
    includesAny(text, ["dashboard", "reporting"]) && "Dashboard/reporting proof maps to 1905 and Flux Nine work.",
    includesAny(text, ["workflow", "automation", "sop"]) && "Workflow automation language matches your strongest lane.",
    includesAny(text, ["customer", "client", "stakeholder"]) && "Customer-facing implementation fits your adoption/training background.",
    includesAny(text, ["openai", "anthropic", "llm", "agent"]) && "LLM/API implementation is directly relevant.",
    includesAny(text, ["react", "typescript", "python", "api"]) && "Technical stack overlaps with your shipped project portfolio.",
  ].filter(Boolean) as string[];

  return {
    total,
    strengths: strengths.length ? strengths : ["General AI/product fit, but needs more evidence before applying."],
    redFlags: flags.length
      ? flags.map((flag) => `Role asks for ${flag}; verify this is not central before applying.`)
      : titlePenalty > 0
        ? ["Title appears outside the target lane; review only if the company/team is unusually relevant."]
      : ["No major red flags detected."],
    tags: Array.from(
      new Set(
        matches
          .map((match) => tagFor(match))
          .filter(Boolean)
          .slice(0, 5),
      ),
    ),
    breakdown: {
      role: roleFit,
      skills: Math.round(skills),
      proof,
      seniority,
      workflow,
    },
  };
}

function includesAny(text: string, terms: string[]) {
  return terms.some((term) => text.includes(term));
}

function tagFor(keyword: string) {
  if (["dashboard", "dashboards", "reporting"].includes(keyword)) return "Dashboards";
  if (["workflow", "automation", "implementation", "adoption", "training"].includes(keyword)) return "Workflows";
  if (["api", "apis", "openai", "anthropic", "supabase"].includes(keyword)) return "APIs";
  if (["agent", "agents", "ai solutions", "applied ai"].includes(keyword)) return "Applied AI";
  if (["react", "python", "prototype", "prototyping"].includes(keyword)) return "Build";
  return keyword.length > 2 ? keyword.replace(/\b\w/g, (letter) => letter.toUpperCase()) : "";
}

function generateBullets(role: Role, score: ScoreResult) {
  const roleName = role.title.toLowerCase();
  const bullets = [
    "Built and shipped applied AI systems connecting LLM APIs, business data, dashboards, and workflow automations for real client use cases.",
    "Led AI adoption across a 20+ person agency, translating scattered experimentation into documented daily workflows for non-technical teams.",
    "Created API-fed reporting and AI content workflows that reduced recurring manual work and improved production turnaround.",
  ];

  if (roleName.includes("solutions") || role.description.toLowerCase().includes("customer")) {
    bullets.unshift(
      "Scoped ambiguous customer workflows and converted them into usable AI tools, prototypes, dashboards, and adoption plans.",
    );
  }

  if (score.tags.includes("Dashboards")) {
    bullets.push(
      "Built dashboard-oriented systems including SendGrid-to-Looker Studio reporting and React/Tailwind intelligence tools like Scout.",
    );
  }

  return bullets.slice(0, 4);
}

function generateOutreach(role: Role) {
  return `Hi [Name],

I found the ${role.title} role at ${role.company} and it looks closely aligned with the work I have been doing.

I build applied AI systems: internal tools, dashboards, agent workflows, API integrations, and automations that fit real business processes. I previously led AI adoption across a 20+ person agency and now build client AI tools through Flux Nine Labs.

The part of this role that stood out is the need to turn AI capability into usable workflows. That is where I am strongest: scoping the messy process, building the prototype, connecting the APIs, shaping the interface, and helping the team adopt it.

Happy to send a short demo or walk through Scout, Kevin, or relevant client-tool work.

Zach`;
}

function Icon({ name, size = 16, className = "" }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      className={className}
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}

function App() {
  const [roles, setRoles] = React.useState<Role[]>([]);
  const [selectedId, setSelectedId] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [liveKeywords, setLiveKeywords] = React.useState(() => localStorage.getItem(storageKeys.keywords) || defaultKeywords);
  const [minLiveScore, setMinLiveScore] = React.useState(() => Number(localStorage.getItem(storageKeys.minScore) || 78));
  const [sourceBoards, setSourceBoards] = React.useState(loadStoredBoards);
  const [scanStatus, setScanStatus] = React.useState("Ready to scan live ATS boards into SQLite.");
  const [isScanning, setIsScanning] = React.useState(false);
  const [isLoadingRoles, setIsLoadingRoles] = React.useState(true);
  const [form, setForm] = React.useState({
    title: "",
    company: "",
    source: "Manual",
    url: "",
    description: "",
  });

  React.useEffect(() => {
    refreshRoles();
  }, []);

  React.useEffect(() => {
    localStorage.setItem(storageKeys.keywords, liveKeywords);
  }, [liveKeywords]);

  React.useEffect(() => {
    localStorage.setItem(storageKeys.minScore, String(minLiveScore));
  }, [minLiveScore]);

  React.useEffect(() => {
    localStorage.setItem(storageKeys.boards, sourceBoards);
  }, [sourceBoards]);

  const scoredRoles = React.useMemo(
    () =>
      roles
        .map((role) => ({ role, score: scoreRole(role) }))
        .sort((a, b) => b.score.total - a.score.total),
    [roles],
  );

  const filteredRoles = scoredRoles.filter(({ role }) => {
    const target = `${role.title} ${role.company} ${role.description} ${role.status}`.toLowerCase();
    return target.includes(query.toLowerCase());
  });

  const selected = scoredRoles.find(({ role }) => role.id === selectedId) ?? scoredRoles[0] ?? null;

  async function refreshRoles() {
    try {
      const response = await fetch("/api/roles");
      if (!response.ok) throw new Error(`Roles API returned ${response.status}`);
      const payload = (await response.json()) as { roles: Role[] };
      const normalized = payload.roles.map((role) => normalizeLiveRole(role));
      setRoles(normalized);
      setSelectedId((current) => current || normalized[0]?.id || "");
    } catch (error) {
      setScanStatus(error instanceof Error ? error.message : "Could not load stored roles.");
    } finally {
      setIsLoadingRoles(false);
    }
  }

  async function addRole() {
    if (!form.title.trim() || !form.company.trim() || !form.description.trim()) return;
    try {
      const response = await fetch("/api/roles/manual", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(),
          company: form.company.trim(),
          source: form.source.trim() || "Manual",
          url: form.url.trim() || "#",
          description: form.description.trim(),
        }),
      });
      if (!response.ok) throw new Error(`Manual role API returned ${response.status}`);
      const payload = (await response.json()) as { role: Role; roles: Role[] };
      setRoles(payload.roles.map((role) => normalizeLiveRole(role)));
      setSelectedId(payload.role.id);
      setForm({ title: "", company: "", source: "Manual", url: "", description: "" });
      setScanStatus("Manual posting stored in SQLite.");
    } catch (error) {
      setScanStatus(error instanceof Error ? error.message : "Could not store manual posting.");
    }
  }

  async function scanLiveBoards() {
    const boards = parseBoardLines(sourceBoards);
    const keywords = liveKeywords
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (!boards.length) {
      setScanStatus("Add at least one supported ATS board before scanning.");
      return;
    }

    if (!keywords.length) {
      setScanStatus("Add at least one keyword before scanning.");
      return;
    }

    setIsScanning(true);
    setScanStatus("Scanning live boards...");

    try {
      const response = await fetch("/api/gather/run", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          keywords,
          boards,
          limitPerBoard: 90,
          limit: 160,
        }),
      });

      if (!response.ok) {
        throw new Error(`Discovery API returned ${response.status}`);
      }

      const payload = (await response.json()) as {
        roles: Role[];
        run: {
          scannedBoards: number;
          importedBoards: number;
          totalMatches: number;
          added: number;
          updated: number;
          unchanged: number;
          failed: number;
          elapsedMs: number;
        };
        failures: { board: { provider: string; slug: string }; message: string }[];
      };

      const normalized = payload.roles
        .map((role) => normalizeLiveRole(role))
        .sort((a, b) => scoreRole(b).total - scoreRole(a).total);

      const firstNewId = normalized.find((role) => scoreRole(role).total >= minLiveScore)?.id || normalized[0]?.id || "";

      setRoles(normalized);

      if (firstNewId) setSelectedId(firstNewId);

      const failureText = payload.failures.length ? ` ${payload.failures.length} board(s) failed.` : "";
      setScanStatus(
        `Run stored ${payload.run.totalMatches} matches from ${payload.run.importedBoards}/${payload.run.scannedBoards} boards: ${payload.run.added} new, ${payload.run.updated} updated, ${payload.run.unchanged} unchanged in ${payload.run.elapsedMs}ms.${failureText}`,
      );
    } catch (error) {
      setScanStatus(error instanceof Error ? error.message : "Live scan failed.");
    } finally {
      setIsScanning(false);
    }
  }

  async function updateStatus(id: string, status: RoleStatus) {
    const previous = roles;
    setRoles((current) =>
      current.map((role) =>
        role.id === id ? { ...role, status, lastTouch: status === "Applied" ? "Today" : role.lastTouch } : role,
      ),
    );
    try {
      const response = await fetch(`/api/roles/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status, reason: "Updated from RoleScout UI" }),
      });
      if (!response.ok) throw new Error(`Status API returned ${response.status}`);
      const payload = (await response.json()) as { roles: Role[] };
      setRoles(payload.roles.map((role) => normalizeLiveRole(role)));
    } catch (error) {
      setRoles(previous);
      setScanStatus(error instanceof Error ? error.message : "Could not update role status.");
    }
  }

  async function clearGatheredData() {
    try {
      const response = await fetch("/api/roles", { method: "DELETE" });
      if (!response.ok) throw new Error(`Clear API returned ${response.status}`);
      setRoles([]);
      setSelectedId("");
      setScanStatus("SQLite pipeline cleared. Run a live scan to gather real postings.");
    } catch (error) {
      setScanStatus(error instanceof Error ? error.message : "Could not clear stored roles.");
    }
  }

  function exportCsv() {
    const header = [
      "Company",
      "Role",
      "Fit Score",
      "Fit Lane",
      "Source",
      "Provider",
      "Board",
      "Location",
      "Department",
      "Fetched At",
      "URL",
      "Status",
      "Next Action",
      "Notes",
    ];
    const rows = scoredRoles.map(({ role, score }) => [
      role.company,
      role.title,
      String(score.total),
      role.fitLane,
      role.source,
      role.provider || "",
      role.boardSlug || "",
      role.location || "",
      role.department || "",
      role.fetchedAt || "",
      role.url,
      role.status,
      nextAction(role.status, score.total),
      score.strengths.join(" "),
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "rolescout-pipeline.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">RS</div>
          <div>
            <strong>ROLE<span>SCOUT</span></strong>
            <span>Applied AI search system</span>
          </div>
        </div>
        <nav className="nav-list">
          <button className="nav-item active" title="Pipeline">
            <Icon name="briefcase" size={17} /> Command Center
          </button>
          <button className="nav-item" title="Discover">
            <Icon name="search" size={17} /> Discover
          </button>
          <button className="nav-item" title="Materials">
            <Icon name="file" size={17} /> Applications
          </button>
          <button className="nav-item" title="Contacts">
            <Icon name="user" size={17} /> Outreach
          </button>
        </nav>
        <div className="profile-card">
          <Icon name="bot" size={18} />
          <div>
            <span className="mini-label">Profile Proof</span>
            <strong>{profile.target}</strong>
            <p>{profile.proof}</p>
          </div>
        </div>
        <button className="settings-button" title="Settings">
          <Icon name="settings" size={17} /> Settings
        </button>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div>
            <span className="eyebrow">Command Center</span>
            <h1>Find roles. Prove fit. <span>Win opportunities.</span></h1>
          <p>Persistent discovery, intelligent scoring, tailored applications.</p>
          </div>
          <div className="topbar-actions">
            <div className="system-status">
              <span />
              System active
            </div>
            <label className="search-box">
              <Icon name="search" size={16} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search roles" />
            </label>
            <button className="icon-button" onClick={exportCsv} title="Export CSV">
              <Icon name="download" size={18} />
            </button>
          </div>
        </header>

        <section className="dashboard-grid">
          <RoleIntake
            form={form}
            setForm={setForm}
            addRole={addRole}
            liveKeywords={liveKeywords}
            setLiveKeywords={setLiveKeywords}
            minLiveScore={minLiveScore}
            setMinLiveScore={setMinLiveScore}
            scanLiveBoards={scanLiveBoards}
            isScanning={isScanning}
            scanStatus={scanStatus}
            sourceBoards={sourceBoards}
            setSourceBoards={setSourceBoards}
            clearGatheredData={clearGatheredData}
          />
          <RolePipeline
            roles={filteredRoles}
            selectedId={selected?.role.id || ""}
            setSelectedId={setSelectedId}
            isLoading={isLoadingRoles}
          />
          {selected ? <RoleInspector selected={selected} updateStatus={updateStatus} /> : <EmptyInspector isLoading={isLoadingRoles} />}
        </section>
      </main>
    </div>
  );
}

function RoleIntake({
  form,
  setForm,
  addRole,
  liveKeywords,
  setLiveKeywords,
  minLiveScore,
  setMinLiveScore,
  scanLiveBoards,
  isScanning,
  scanStatus,
  sourceBoards,
  setSourceBoards,
  clearGatheredData,
}: {
  form: { title: string; company: string; source: string; url: string; description: string };
  setForm: React.Dispatch<
    React.SetStateAction<{ title: string; company: string; source: string; url: string; description: string }>
  >;
  addRole: () => void;
  liveKeywords: string;
  setLiveKeywords: (value: string) => void;
  minLiveScore: number;
  setMinLiveScore: (value: number) => void;
  scanLiveBoards: () => void;
  isScanning: boolean;
  scanStatus: string;
  sourceBoards: string;
  setSourceBoards: (value: string) => void;
  clearGatheredData: () => void;
}) {
  const boardPreview = parseBoardLines(sourceBoards).slice(0, 6);

  return (
    <section className="panel intake-panel">
      <PanelTitle icon={<Icon name="plus" size={17} />} title="Role intake" action="Manual or pasted job posts" />
      <label>
        Job title
        <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
      </label>
      <label>
        Company
        <input value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} />
      </label>
      <label>
        Job URL
        <input value={form.url} onChange={(event) => setForm({ ...form, url: event.target.value })} />
      </label>
      <label>
        Source
        <input value={form.source} onChange={(event) => setForm({ ...form, source: event.target.value })} />
      </label>
      <label className="description-label">
        Job description
        <textarea
          value={form.description}
          onChange={(event) => setForm({ ...form, description: event.target.value })}
          placeholder="Paste the job description here. RoleScout will score it against Zach's AI systems profile."
        />
      </label>
      <button className="primary-button" onClick={addRole}>
        <Icon name="sparkles" size={16} /> Analyze Role
      </button>
      <div className="source-strip">
        <span>Live discovery</span>
        <p>Imports postings from real public ATS feeds, stores run history, and preserves source metadata.</p>
        <div className="board-grid" aria-label="Target boards">
          {boardPreview.map((board) => (
            <div key={`${board.provider}:${board.slug}`}>{board.company}</div>
          ))}
        </div>
        <label>
          Source boards
          <textarea
            className="compact-textarea boards-textarea"
            value={sourceBoards}
            onChange={(event) => setSourceBoards(event.target.value)}
            spellCheck={false}
          />
        </label>
        <label>
          Keywords
          <textarea
            className="compact-textarea"
            value={liveKeywords}
            onChange={(event) => setLiveKeywords(event.target.value)}
          />
        </label>
        <label>
          Minimum fit score
          <input
            type="number"
            min="0"
            max="98"
            value={minLiveScore}
            onChange={(event) => setMinLiveScore(Number(event.target.value))}
          />
        </label>
        <button className="secondary-button" onClick={scanLiveBoards} disabled={isScanning}>
          <Icon name="refresh" size={15} className={isScanning ? "spin" : ""} /> {isScanning ? "Scanning" : "Scan live boards"}
        </button>
        <button className="ghost-button" onClick={clearGatheredData}>
          Clear stored data
        </button>
        <p className="scan-status">{scanStatus}</p>
      </div>
    </section>
  );
}

function RolePipeline({
  roles,
  selectedId,
  setSelectedId,
  isLoading,
}: {
  roles: { role: Role; score: ScoreResult }[];
  selectedId: string;
  setSelectedId: (id: string) => void;
  isLoading: boolean;
}) {
  return (
    <section className="panel pipeline-panel">
      <PanelTitle
        icon={<Icon name="gauge" size={17} />}
        title="Ranked opportunities"
        action={isLoading ? "Loading stored roles" : `${roles.length} roles scored`}
      />
      <div className="table-header">
        <span>Fit</span>
        <span>Role</span>
        <span>Tags</span>
        <span>Status</span>
      </div>
      <div className="role-list">
        {roles.length === 0 ? (
          <div className="empty-state">
            <span>{isLoading ? "Loading pipeline" : "No roles gathered yet"}</span>
            <p>
              {isLoading
                ? "Reading the SQLite role store and replaying the latest gathered opportunities."
                : "Run a live scan or paste a real posting. Demo rows have been removed from this pipeline."}
            </p>
          </div>
        ) : null}
        {roles.map(({ role, score }) => (
          <button
            className={`role-row ${role.id === selectedId ? "selected" : ""}`}
            key={role.id}
            onClick={() => setSelectedId(role.id)}
          >
            <ScoreRing score={score.total} />
            <div className="role-main">
              <strong>{role.title}</strong>
              <span>
                {role.company} · {role.source}
              </span>
            </div>
            <div className="tag-list">
              {score.tags.slice(0, 3).map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
            <StatusPill status={role.status} />
          </button>
        ))}
      </div>
    </section>
  );
}

function RoleInspector({
  selected,
  updateStatus,
}: {
  selected: { role: Role; score: ScoreResult };
  updateStatus: (id: string, status: RoleStatus) => void | Promise<void>;
}) {
  const { role, score } = selected;
  const bullets = generateBullets(role, score);
  const outreach = generateOutreach(role);

  return (
    <section className="panel inspector-panel">
      <PanelTitle icon={<Icon name="clipboard" size={17} />} title="Application packet" action={nextAction(role.status, score.total)} />
      <div className="selected-role">
        <div>
          <h2>{role.title}</h2>
          <p>{role.company}</p>
        </div>
        <ScoreRing score={score.total} large />
      </div>
      <a className="role-link" href={role.url} target="_blank" rel="noreferrer">
        <Icon name="link" size={15} /> Open posting <Icon name="arrow-up-right" size={14} />
      </a>

      <div className="source-ledger">
        <div>
          <span>Source</span>
          <strong>{role.source}</strong>
        </div>
        <div>
          <span>Board</span>
          <strong>{role.boardSlug || role.provider || "Manual"}</strong>
        </div>
        <div>
          <span>Location</span>
          <strong>{role.location || "Not listed"}</strong>
        </div>
        <div>
          <span>Fetched</span>
          <strong>{formatDate(role.fetchedAt)}</strong>
        </div>
        <div>
          <span>Feed</span>
          {role.sourceUrl ? (
            <a href={role.sourceUrl} target="_blank" rel="noreferrer">
              Source API
            </a>
          ) : (
            <strong>Manual</strong>
          )}
        </div>
      </div>

      <div className="automation-policy">
        <span>Application mode</span>
        <strong>{automationMode(role).label}</strong>
        <p>{automationMode(role).description}</p>
      </div>

      <div className="score-grid">
        {Object.entries(score.breakdown).map(([key, value]) => (
          <div key={key}>
            <span>{key}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      <div className="inspector-section">
        <h3>Evidence match</h3>
        {score.strengths.map((item) => (
          <p className="evidence" key={item}>
            <Icon name="check" size={14} /> {item}
          </p>
        ))}
      </div>

      <div className="inspector-section">
        <h3>Red flags</h3>
        {score.redFlags.map((item) => (
          <p className="flag" key={item}>
            {item.startsWith("No ") ? <Icon name="check" size={14} /> : <Icon name="x" size={14} />} {item}
          </p>
        ))}
      </div>

      <div className="inspector-section">
        <h3>Tailored resume bullets</h3>
        <ul className="bullet-output">
          {bullets.map((bullet) => (
            <li key={bullet}>{bullet}</li>
          ))}
        </ul>
      </div>

      <div className="inspector-section">
        <h3>Hiring manager note</h3>
        <pre>{outreach}</pre>
      </div>

      <div className="approval-bar">
        <button onClick={() => updateStatus(role.id, "Packet Ready")}>
          <Icon name="check" size={15} /> Approve Packet
        </button>
        <button onClick={() => updateStatus(role.id, "Applied")}>
          <Icon name="send" size={15} /> Mark Applied
        </button>
        <button onClick={() => updateStatus(role.id, "Follow Up")}>
          <Icon name="mail" size={15} /> Follow Up
        </button>
      </div>
    </section>
  );
}

function automationMode(role: Role) {
  if (role.provider === "manual") {
    return {
      label: "Human-approved",
      description: "RoleScout can prepare materials from user-provided text. Final claims and submission stay under your review.",
    };
  }

  return {
    label: "ATS assist only",
    description: "This posting came from a public ATS feed. RoleScout can gather, score, and prepare the packet; you submit on the official page.",
  };
}

function EmptyInspector({ isLoading }: { isLoading: boolean }) {
  return (
    <section className="panel inspector-panel">
      <PanelTitle
        icon={<Icon name="clipboard" size={17} />}
        title="Application packet"
        action={isLoading ? "Loading" : "Awaiting real data"}
      />
      <div className="empty-inspector">
        <span>{isLoading ? "Opening database" : "Real pipeline armed"}</span>
        <h2>{isLoading ? "Loading stored roles" : "No selected posting"}</h2>
        <p>
          {isLoading
            ? "RoleScout is loading persisted postings, run history, and source provenance."
            : "Scan live boards or paste a real job description. RoleScout will preserve the source URL, board, location, department, fetch timestamp, and database observation trail for every gathered role."}
        </p>
      </div>
    </section>
  );
}

function PanelTitle({ icon, title, action }: { icon: React.ReactNode; title: string; action: string }) {
  return (
    <div className="panel-title">
      <div>
        {icon}
        <strong>{title}</strong>
      </div>
      <span>{action}</span>
    </div>
  );
}

function ScoreRing({ score, large = false }: { score: number; large?: boolean }) {
  return (
    <div className={`score-ring ${large ? "large" : ""}`} style={{ "--score": `${score * 3.6}deg` } as React.CSSProperties}>
      <span>{score}</span>
    </div>
  );
}

function StatusPill({ status }: { status: RoleStatus }) {
  return <span className={`status-pill status-${status.toLowerCase().replaceAll(" ", "-")}`}>{status}</span>;
}

function nextAction(status: RoleStatus, score: number) {
  if (status === "Applied") return "Follow up in 3 days";
  if (status === "Follow Up") return "Find second contact";
  if (status === "Rejected") return "Archive";
  if (score >= 80) return "Approve packet";
  if (score >= 65) return "Research hiring manager";
  return "Deprioritize";
}

function normalizeLiveRole(role: Role): Role {
  return {
    id: role.id || `live-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    title: role.title || "Untitled role",
    company: role.company || "Unknown company",
    source: role.source || "Live discovery",
    url: role.url || "#",
    description: role.description || "",
    status: isRoleStatus(role.status) ? role.status : "Research",
    fitLane: role.fitLane || "Live discovery",
    lastTouch: role.lastTouch || "Live scan",
    location: role.location,
    department: role.department,
    provider: role.provider,
    boardSlug: role.boardSlug,
    rawId: role.rawId,
    fetchedAt: role.fetchedAt || new Date().toISOString(),
    sourceUrl: role.sourceUrl,
    isReal: true,
  };
}

function isRoleStatus(value: unknown): value is RoleStatus {
  return ["Research", "Packet Ready", "Applied", "Follow Up", "Rejected"].includes(String(value));
}

function parseBoardLines(value: string): JobBoard[] {
  return value
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [providerRaw, slugRaw, ...companyParts] = line.split(":");
      const provider = providerRaw?.trim().toLowerCase();
      const slug = slugRaw?.trim();
      const company = companyParts.join(":").trim() || titleCase(slug || "");
      if (!isJobProvider(provider)) return null;
      if (!slug) return null;
      return { provider, slug, company };
    })
    .filter((board): board is JobBoard => Boolean(board));
}

function isJobProvider(value: unknown): value is JobProvider {
  return ["greenhouse", "lever", "ashby", "smartrecruiters", "workable", "recruitee", "workday"].includes(
    String(value),
  );
}

function titleCase(value: string) {
  return value
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function loadStoredBoards() {
  const stored = localStorage.getItem(storageKeys.boards);
  if (!stored) return defaultBoardsText;
  return stored.includes("ashby:") ? stored : defaultBoardsText;
}

function formatDate(value?: string) {
  if (!value) return "Not gathered";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not gathered";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
