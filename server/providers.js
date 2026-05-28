import crypto from "node:crypto";

export const SUPPORTED_PROVIDERS = [
  "greenhouse",
  "lever",
  "ashby",
  "smartrecruiters",
  "workable",
  "recruitee",
  "workday",
];

export const DEFAULT_BOARDS = [
  { provider: "greenhouse", slug: "anthropic", company: "Anthropic" },
  { provider: "greenhouse", slug: "vercel", company: "Vercel" },
  { provider: "greenhouse", slug: "figma", company: "Figma" },
  { provider: "greenhouse", slug: "scaleai", company: "Scale AI" },
  { provider: "greenhouse", slug: "descript", company: "Descript" },
  { provider: "greenhouse", slug: "airtable", company: "Airtable" },
  { provider: "greenhouse", slug: "gusto", company: "Gusto" },
  { provider: "greenhouse", slug: "intercom", company: "Intercom" },
  { provider: "lever", slug: "mistral", company: "Mistral AI" },
  { provider: "ashby", slug: "cursor", company: "Cursor" },
  { provider: "ashby", slug: "perplexity", company: "Perplexity" },
  { provider: "ashby", slug: "linear", company: "Linear" },
  { provider: "ashby", slug: "langchain", company: "LangChain" },
];

export const DEFAULT_KEYWORDS = [
  "ai",
  "agent",
  "automation",
  "solutions",
  "implementation",
  "product engineer",
  "forward deployed",
  "customer engineer",
  "solutions engineer",
  "technical consultant",
  "developer advocate",
  "gtm engineer",
  "growth engineer",
  "internal tools",
  "workflow",
  "dashboard",
];

export async function fetchBoard(board, limitPerBoard, fetchedAt) {
  if (board.provider === "greenhouse") return fetchGreenhouse(board, limitPerBoard, fetchedAt);
  if (board.provider === "lever") return fetchLever(board, limitPerBoard, fetchedAt);
  if (board.provider === "ashby") return fetchAshby(board, limitPerBoard, fetchedAt);
  if (board.provider === "smartrecruiters") return fetchSmartRecruiters(board, limitPerBoard, fetchedAt);
  if (board.provider === "workable") return fetchWorkable(board, limitPerBoard, fetchedAt);
  if (board.provider === "recruitee") return fetchRecruitee(board, limitPerBoard, fetchedAt);
  if (board.provider === "workday") return fetchWorkday(board, limitPerBoard, fetchedAt);
  throw new Error(`Unsupported provider: ${board.provider}`);
}

export function normalizeBoards(rawBoards) {
  return rawBoards
    .map((board) => {
      if (typeof board === "string") {
        const [provider, slug, ...companyParts] = board.split(":").map((part) => part.trim());
        return { provider, slug, company: companyParts.join(":") || titleCase(slug || "") };
      }
      return {
        provider: String(board.provider || "").toLowerCase().trim(),
        slug: String(board.slug || "").trim(),
        company: text(board.company || titleCase(board.slug || "")),
      };
    })
    .filter((board) => SUPPORTED_PROVIDERS.includes(board.provider) && board.slug);
}

export function normalizeKeywords(rawKeywords) {
  return rawKeywords
    .flatMap((item) => String(item).split(","))
    .map((item) => item.toLowerCase().trim())
    .filter(Boolean);
}

export function matchesKeywords(role, keywords) {
  const haystack = `${role.title} ${role.company} ${role.description} ${role.department}`.toLowerCase();
  return keywords.some((keyword) => haystack.includes(keyword));
}

export function dedupeRoles(roles) {
  const seen = new Set();
  const deduped = [];

  for (const role of roles) {
    const key = role.sourceKey || `${role.company.toLowerCase()}|${role.title.toLowerCase()}|${role.url}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(role);
  }

  return deduped;
}

export function contentHash(value) {
  return crypto.createHash("sha256").update(String(value || "")).digest("hex");
}

async function fetchGreenhouse(board, limitPerBoard, fetchedAt) {
  const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board.slug)}/jobs?content=true`;
  const json = await fetchJson(url);
  const jobs = Array.isArray(json.jobs) ? json.jobs.slice(0, limitPerBoard) : [];

  return jobs.map((job) => makeRole({
    id: `gh-${board.slug}-${job.id}`,
    title: job.title,
    company: board.company || titleCase(board.slug),
    provider: "greenhouse",
    boardSlug: board.slug,
    rawId: String(job.id || ""),
    source: `Greenhouse:${board.slug}`,
    url: job.absolute_url || url,
    description: stripHtml(job.content || ""),
    location: job.location?.name || "",
    department: Array.isArray(job.departments) ? job.departments.map((item) => item.name).filter(Boolean).join(", ") : "",
    sourceUrl: url,
    fetchedAt,
    raw: job,
  }));
}

async function fetchLever(board, limitPerBoard, fetchedAt) {
  const url = `https://api.lever.co/v0/postings/${encodeURIComponent(board.slug)}?mode=json`;
  const jobs = await fetchJson(url);
  const postings = Array.isArray(jobs) ? jobs.slice(0, limitPerBoard) : [];

  return postings.map((job) => makeRole({
    id: `lever-${board.slug}-${job.id}`,
    title: job.text,
    company: board.company || titleCase(board.slug),
    provider: "lever",
    boardSlug: board.slug,
    rawId: String(job.id || ""),
    source: `Lever:${board.slug}`,
    url: job.hostedUrl || job.applyUrl || url,
    description: stripHtml(job.descriptionPlain || job.description || renderLeverLists(job.lists)),
    location: job.categories?.location || "",
    department: job.categories?.team || "",
    sourceUrl: url,
    fetchedAt,
    raw: job,
  }));
}

async function fetchAshby(board, limitPerBoard, fetchedAt) {
  const url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(board.slug)}?includeCompensation=true`;
  const json = await fetchJson(url);
  const jobs = Array.isArray(json.jobs) ? json.jobs.slice(0, limitPerBoard) : [];

  return jobs.map((job) => makeRole({
    id: `ashby-${board.slug}-${job.id}`,
    title: job.title,
    company: board.company || titleCase(board.slug),
    provider: "ashby",
    boardSlug: board.slug,
    rawId: String(job.id || ""),
    source: `Ashby:${board.slug}`,
    url: job.jobUrl || job.applyUrl || url,
    description: stripHtml(job.descriptionPlain || job.descriptionHtml || ""),
    location: normalizeAshbyLocation(job),
    department: text(job.department || job.team || ""),
    sourceUrl: url,
    fetchedAt,
    raw: job,
  }));
}

async function fetchSmartRecruiters(board, limitPerBoard, fetchedAt) {
  const listUrl = `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(board.slug)}/postings?limit=${limitPerBoard}`;
  const json = await fetchJson(listUrl);
  const postings = Array.isArray(json.content) ? json.content.slice(0, limitPerBoard) : [];
  const details = await mapWithConcurrency(postings, 6, async (posting) => {
    const detailUrl = `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(board.slug)}/postings/${encodeURIComponent(posting.id)}`;
    try {
      return await fetchJson(detailUrl);
    } catch {
      return posting;
    }
  });

  return details.map((job) => makeRole({
    id: `smartrecruiters-${board.slug}-${job.id}`,
    title: job.name,
    company: board.company || titleCase(board.slug),
    provider: "smartrecruiters",
    boardSlug: board.slug,
    rawId: String(job.id || ""),
    source: `SmartRecruiters:${board.slug}`,
    url: job.applyUrl || job.ref || listUrl,
    description: stripHtml(renderSmartRecruitersDescription(job)),
    location: job.location?.city || job.location?.fullLocation || "",
    department: job.department?.label || job.department || "",
    sourceUrl: listUrl,
    fetchedAt,
    raw: job,
  }));
}

async function fetchWorkable(board, limitPerBoard, fetchedAt) {
  const url = `https://www.workable.com/api/accounts/${encodeURIComponent(board.slug)}?details=true`;
  const json = await fetchJson(url);
  const jobs = Array.isArray(json.jobs) ? json.jobs.slice(0, limitPerBoard) : [];

  return jobs.map((job) => makeRole({
    id: `workable-${board.slug}-${job.id || job.shortcode}`,
    title: job.title,
    company: board.company || json.name || titleCase(board.slug),
    provider: "workable",
    boardSlug: board.slug,
    rawId: String(job.id || job.shortcode || ""),
    source: `Workable:${board.slug}`,
    url: job.application_url || job.url || job.shortlink || url,
    description: stripHtml(job.description || job.full_description || ""),
    location: renderWorkableLocation(job.location),
    department: job.department || "",
    sourceUrl: url,
    fetchedAt,
    raw: job,
  }));
}

async function fetchRecruitee(board, limitPerBoard, fetchedAt) {
  const url = `https://${board.slug}.recruitee.com/api/offers/`;
  const json = await fetchJson(url);
  const jobs = Array.isArray(json.offers) ? json.offers.slice(0, limitPerBoard) : [];

  return jobs.map((job) => makeRole({
    id: `recruitee-${board.slug}-${job.id || job.slug}`,
    title: job.title,
    company: board.company || titleCase(board.slug),
    provider: "recruitee",
    boardSlug: board.slug,
    rawId: String(job.id || job.slug || ""),
    source: `Recruitee:${board.slug}`,
    url: job.careers_url || job.url || url,
    description: stripHtml(job.description || job.requirements || ""),
    location: job.location || job.city || "",
    department: Array.isArray(job.department) ? job.department.join(", ") : job.department || "",
    sourceUrl: url,
    fetchedAt,
    raw: job,
  }));
}

async function fetchWorkday(board, limitPerBoard, fetchedAt) {
  const config = parseWorkdaySlug(board.slug);
  const listUrl = `https://${config.host}/wday/cxs/${encodeURIComponent(config.tenant)}/${encodeURIComponent(config.site)}/jobs`;
  const json = await fetchJsonPost(listUrl, { appliedFacets: {}, limit: limitPerBoard, offset: 0, searchText: "" });
  const jobs = Array.isArray(json.jobPostings) ? json.jobPostings.slice(0, limitPerBoard) : [];

  return mapWithConcurrency(jobs, 4, async (posting) => {
    const externalPath = String(posting.externalPath || "").replace(/^\//, "");
    let detail = {};
    if (externalPath) {
      const detailUrl = `https://${config.host}/wday/cxs/${encodeURIComponent(config.tenant)}/${encodeURIComponent(config.site)}/job/${externalPath}`;
      try {
        detail = await fetchJson(detailUrl);
      } catch {
        detail = {};
      }
    }
    const info = detail.jobPostingInfo || {};
    return makeRole({
      id: `workday-${config.tenant}-${info.id || info.jobReqId || posting.externalPath}`,
      title: info.title || posting.title,
      company: board.company || titleCase(config.tenant),
      provider: "workday",
      boardSlug: board.slug,
      rawId: String(info.id || info.jobReqId || posting.externalPath || ""),
      source: `Workday:${config.tenant}`,
      url: info.externalUrl || `https://${config.host}/${config.site}${posting.externalPath || ""}`,
      description: stripHtml(info.jobDescription || renderWorkdayBullets(posting.bulletFields)),
      location: info.location || posting.locationsText || "",
      department: info.jobFamily || "",
      sourceUrl: listUrl,
      fetchedAt,
      raw: { posting, detail },
    });
  });
}

async function fetchJson(url) {
  const res = await request(url, { method: "GET" });
  return res.json();
}

async function fetchJsonPost(url, body) {
  const res = await request(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

async function request(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "accept": "application/json",
        "user-agent": "RoleScout/0.2 local job discovery",
        ...(options.headers || {}),
      },
    });

    if (!res.ok) {
      throw new Error(`${res.status} from ${url}`);
    }

    return res;
  } catch (error) {
    if (error?.name === "AbortError") throw new Error(`Timed out fetching ${url}`);
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function makeRole(input) {
  const description = text(input.description);
  const sourceKey = makeSourceKey(input.provider, input.boardSlug, input.rawId, input.url);

  return {
    id: input.id || sourceKey,
    title: text(input.title) || "Untitled role",
    company: text(input.company) || "Unknown company",
    source: input.source,
    url: input.url || input.sourceUrl,
    description,
    status: "Research",
    fitLane: classifyLane(`${input.title || ""} ${description}`),
    lastTouch: "Live scan",
    location: text(input.location),
    department: text(input.department),
    provider: input.provider,
    boardSlug: input.boardSlug,
    rawId: input.rawId,
    fetchedAt: input.fetchedAt,
    sourceUrl: input.sourceUrl,
    isReal: true,
    sourceKey,
    descriptionHash: contentHash(description),
    rawJson: JSON.stringify(input.raw || {}),
  };
}

function makeSourceKey(provider, boardSlug, rawId, url) {
  const stableId = rawId || contentHash(url);
  return `${provider}:${boardSlug}:${stableId}`.toLowerCase();
}

function classifyLane(textValue) {
  const value = textValue.toLowerCase();
  if (value.includes("solutions") || value.includes("customer") || value.includes("forward deployed")) return "Solutions / customer AI";
  if (value.includes("automation") || value.includes("workflow")) return "AI automation";
  if (value.includes("product")) return "AI product";
  if (value.includes("marketing") || value.includes("growth")) return "Growth / GTM AI";
  if (value.includes("research") || value.includes("machine learning")) return "ML research";
  return "Live discovery";
}

function renderLeverLists(lists = []) {
  if (!Array.isArray(lists)) return "";
  return lists.map((list) => `${list.text || ""}\n${list.content || ""}`).join("\n\n");
}

function renderSmartRecruitersDescription(job) {
  if (job.jobAd?.sections) {
    return Object.values(job.jobAd.sections)
      .filter(Boolean)
      .join("\n\n");
  }
  return job.jobAd?.text || job.description || "";
}

function renderWorkableLocation(location) {
  if (!location) return "";
  if (typeof location === "string") return location;
  return [location.city, location.region, location.country].filter(Boolean).join(", ");
}

function renderWorkdayBullets(bullets = []) {
  if (!Array.isArray(bullets)) return "";
  return bullets.map((item) => `${item.title || ""} ${item.items?.join(" ") || ""}`).join("\n");
}

function normalizeAshbyLocation(job) {
  if (typeof job.location === "string") return job.location;
  if (job.location?.name) return job.location.name;
  if (job.isRemote) return "Remote";
  return job.workplaceType || "";
}

function parseWorkdaySlug(slug) {
  const parts = String(slug).split("/");
  if (parts.length < 3) {
    throw new Error("Workday board slug must be host/tenant/site, for example openai.wd5.myworkdayjobs.com/openai/External");
  }
  return { host: parts[0], tenant: parts[1], site: parts.slice(2).join("/") };
}

async function mapWithConcurrency(items, limit, mapper) {
  const output = [];
  let index = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = index;
      index += 1;
      output[current] = await mapper(items[current], current);
    }
  });
  await Promise.all(workers);
  return output.filter(Boolean);
}

function stripHtml(value) {
  return decodeHtmlEntities(text(value))
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function decodeHtmlEntities(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&#x2F;/g, "/");
}

function text(value) {
  return String(value || "").trim();
}

function titleCase(value) {
  return text(value)
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
