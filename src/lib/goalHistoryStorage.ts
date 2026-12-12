export interface DashboardWeeklyGoalSnapshot {
  weekStart: string; // YYYY-MM-DD (Monday)
  grossGoal: number;
  netGoal: number;
  updatedAt: string;
}

export interface ReserveWeeklyGoalSnapshot {
  weekStart: string; // YYYY-MM-DD (Monday)
  mode: 'dynamic' | 'rule_week' | 'fixed' | 'off';
  amount: number | null;
  resolvedTarget: number;
  includeManual: boolean;
  updatedAt: string;
}

const DASHBOARD_STORAGE_PREFIX = 'financas_pro_weekly_goal_history_v1';
const RESERVE_STORAGE_PREFIX = 'financas_pro_reserve_weekly_goal_history_v1';

function getDashboardKey(userId?: string | null): string {
  return `${DASHBOARD_STORAGE_PREFIX}_${userId || 'default'}`;
}

function getReserveKey(userId?: string | null): string {
  return `${RESERVE_STORAGE_PREFIX}_${userId || 'default'}`;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, data: T): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export function getDashboardWeeklyGoalHistoryMap(
  userId?: string | null
): Record<string, DashboardWeeklyGoalSnapshot> {
  return readJson<Record<string, DashboardWeeklyGoalSnapshot>>(getDashboardKey(userId), {});
}

export function recordDashboardWeeklyGoalSnapshot(
  userId: string | null | undefined,
  weekStart: string,
  grossGoal: number,
  netGoal: number,
  onlyIfMissing = false
): void {
  if (!weekStart) return;
  const key = getDashboardKey(userId);
  const map = readJson<Record<string, DashboardWeeklyGoalSnapshot>>(key, {});
  if (onlyIfMissing && map[weekStart]) return;

  map[weekStart] = {
    weekStart,
    grossGoal: Math.max(0, Math.round((Number(grossGoal) || 0) * 100) / 100),
    netGoal: Math.max(0, Math.round((Number(netGoal) || 0) * 100) / 100),
    updatedAt: new Date().toISOString(),
  };

  // Keep up to 52 most recent weeks
  const sortedKeys = Object.keys(map).sort().reverse().slice(0, 52);
  const trimmed: Record<string, DashboardWeeklyGoalSnapshot> = {};
  sortedKeys.forEach((k) => {
    trimmed[k] = map[k];
  });
  writeJson(key, trimmed);
}

export function resolveDashboardWeeklyGoalForWeek(
  userId: string | null | undefined,
  weekStart: string,
  fallbackGross: number,
  fallbackNet: number
): { grossGoal: number; netGoal: number; source: 'snapshot' | 'inherited' | 'current' } {
  const map = getDashboardWeeklyGoalHistoryMap(userId);
  if (map[weekStart]) {
    return {
      grossGoal: map[weekStart].grossGoal,
      netGoal: map[weekStart].netGoal,
      source: 'snapshot',
    };
  }

  // Find the most recent snapshot on or before weekStart
  const priorWeeks = Object.keys(map)
    .filter((k) => k <= weekStart)
    .sort()
    .reverse();

  if (priorWeeks.length > 0) {
    const snap = map[priorWeeks[0]];
    return {
      grossGoal: snap.grossGoal,
      netGoal: snap.netGoal,
      source: 'inherited',
    };
  }

  return {
    grossGoal: Math.max(0, Number(fallbackGross) || 0),
    netGoal: Math.max(0, Number(fallbackNet) || 0),
    source: 'current',
  };
}

export function getReserveWeeklyGoalHistoryMap(
  userId?: string | null
): Record<string, Record<string, ReserveWeeklyGoalSnapshot>> {
  return readJson<Record<string, Record<string, ReserveWeeklyGoalSnapshot>>>(
    getReserveKey(userId),
    {}
  );
}

export function recordReserveWeeklyGoalSnapshot(
  userId: string | null | undefined,
  reserveId: string,
  weekStart: string,
  snapshot: Omit<ReserveWeeklyGoalSnapshot, 'weekStart' | 'updatedAt'>,
  onlyIfMissing = false
): void {
  if (!reserveId || !weekStart) return;
  const key = getReserveKey(userId);
  const allMap = readJson<Record<string, Record<string, ReserveWeeklyGoalSnapshot>>>(key, {});
  const resMap = allMap[reserveId] || {};

  if (onlyIfMissing && resMap[weekStart]) return;

  resMap[weekStart] = {
    weekStart,
    mode: snapshot.mode,
    amount: snapshot.amount !== null && snapshot.amount !== undefined ? Number(snapshot.amount) : null,
    resolvedTarget: Math.max(0, Math.round((Number(snapshot.resolvedTarget) || 0) * 100) / 100),
    includeManual: snapshot.includeManual !== false,
    updatedAt: new Date().toISOString(),
  };

  const sortedWeeks = Object.keys(resMap).sort().reverse().slice(0, 52);
  const trimmedResMap: Record<string, ReserveWeeklyGoalSnapshot> = {};
  sortedWeeks.forEach((w) => {
    trimmedResMap[w] = resMap[w];
  });
  allMap[reserveId] = trimmedResMap;
  writeJson(key, allMap);
}

export function resolveReserveWeeklyGoalSnapshotForWeek(
  userId: string | null | undefined,
  reserveId: string,
  weekStart: string
): ReserveWeeklyGoalSnapshot | null {
  const allMap = getReserveWeeklyGoalHistoryMap(userId);
  const resMap = allMap[reserveId];
  if (!resMap) return null;
  if (resMap[weekStart]) return resMap[weekStart];

  const priorWeeks = Object.keys(resMap)
    .filter((k) => k <= weekStart)
    .sort()
    .reverse();

  if (priorWeeks.length > 0) {
    return resMap[priorWeeks[0]];
  }
  return null;
}
