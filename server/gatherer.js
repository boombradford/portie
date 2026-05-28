import {
  DEFAULT_BOARDS,
  DEFAULT_KEYWORDS,
  dedupeRoles,
  fetchBoard,
  matchesKeywords,
  normalizeBoards,
  normalizeKeywords,
} from "./providers.js";
import {
  createGatherRun,
  finishGatherRun,
  listRoles,
  recordGatherFailures,
  upsertRolesForRun,
} from "./db.js";

export async function runGather(input = {}) {
  const boards = normalizeBoards(input.boards?.length ? input.boards : DEFAULT_BOARDS);
  const keywords = normalizeKeywords(input.keywords?.length ? input.keywords : DEFAULT_KEYWORDS);
  const limitPerBoard = clamp(Number(input.limitPerBoard || 70), 1, 150);
  const limit = clamp(Number(input.limit || 80), 1, 250);

  if (!boards.length) {
    const error = new Error("No valid job boards supplied.");
    error.statusCode = 400;
    throw error;
  }

  if (!keywords.length) {
    const error = new Error("No keywords supplied.");
    error.statusCode = 400;
    throw error;
  }

  const startedAt = new Date().toISOString();
  const runId = `run-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  createGatherRun({ id: runId, startedAt, keywords, boards });

  const startedMs = Date.now();
  const settled = await Promise.allSettled(boards.map((board) => fetchBoard(board, limitPerBoard, startedAt)));
  const failures = [];
  const roles = [];

  for (let index = 0; index < settled.length; index += 1) {
    const result = settled[index];
    const board = boards[index];
    if (result.status === "fulfilled") {
      roles.push(...result.value);
    } else {
      failures.push({
        board,
        message: result.reason instanceof Error ? result.reason.message : String(result.reason),
      });
    }
  }

  const deduped = dedupeRoles(roles)
    .filter((role) => matchesKeywords(role, keywords))
    .slice(0, limit);
  const stats = upsertRolesForRun(deduped, runId, startedAt);
  const finishedAt = new Date().toISOString();
  const elapsedMs = Date.now() - startedMs;

  recordGatherFailures(runId, failures, finishedAt);
  finishGatherRun({
    id: runId,
    finishedAt,
    scannedBoards: boards.length,
    importedBoards: settled.filter((item) => item.status === "fulfilled").length,
    totalMatches: deduped.length,
    added: stats.added,
    updated: stats.updated,
    unchanged: stats.unchanged,
    failed: failures.length,
    elapsedMs,
  });

  return {
    run: {
      id: runId,
      startedAt,
      finishedAt,
      scannedBoards: boards.length,
      importedBoards: settled.filter((item) => item.status === "fulfilled").length,
      totalMatches: deduped.length,
      added: stats.added,
      updated: stats.updated,
      unchanged: stats.unchanged,
      failed: failures.length,
      elapsedMs,
    },
    roles: listRoles(),
    matchedRoles: deduped,
    roleIds: stats.roleIds,
    failures,
    keywords,
    boards,
    fetchedAt: startedAt,
    elapsedMs,
  };
}

function clamp(value, min, max) {
  if (Number.isNaN(value)) return min;
  return Math.max(min, Math.min(max, value));
}
