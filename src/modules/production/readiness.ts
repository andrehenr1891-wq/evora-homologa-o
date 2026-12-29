export interface ProductionSummary {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  pendingRequests: number;
  completionRatePercent: number;
}

export function computeProductionProjectSummary(
  projects: ReadonlyArray<{ status: string }>,
  requests: ReadonlyArray<{ status: string }>,
): ProductionSummary {
  const totalProjects = projects.length;
  const completedProjects = projects.filter((p) => p.status === "completed").length;
  const activeProjects = projects.filter(
    (p) => !["completed", "cancelled"].includes(p.status),
  ).length;
  const pendingRequests = requests.filter((r) =>
    ["new", "open", "pending", "in_review"].includes(r.status),
  ).length;

  const completionRatePercent =
    totalProjects > 0 ? Math.round((completedProjects / totalProjects) * 100) : 0;

  return {
    totalProjects,
    activeProjects,
    completedProjects,
    pendingRequests,
    completionRatePercent,
  };
}
