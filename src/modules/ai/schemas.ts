import { z } from "zod";

export const AI_PROVIDERS = ["lovable_gateway", "gemini", "openai"] as const;

export const AUTOMATION_TRIGGERS = [
  "task_overdue",
  "budget_threshold",
  "ticket_milestone",
  "sponsor_deliverable_due",
] as const;

export const AUTOMATION_TRIGGER_LABELS: Record<(typeof AUTOMATION_TRIGGERS)[number], string> = {
  task_overdue: "Tarefas operacionais atrasadas",
  budget_threshold: "Limite de orçamento atingido (%)",
  ticket_milestone: "Meta de vendas de ingressos (%)",
  sponsor_deliverable_due: "Contrapartidas de patrocínio pendentes",
};

export function analyzeEventReadinessLocally(input: {
  eventTitle: string;
  openTasks: number;
  overdueTasks: number;
  plannedBudgetCents: number;
  actualBudgetCents: number;
  pendingDeliverables: number;
}) {
  const recommendations: string[] = [];
  if (input.overdueTasks > 0) {
    recommendations.push(
      `Existem ${input.overdueTasks} tarefa(s) atrasada(s) em "${input.eventTitle}". Priorize o fechamento antes da publicação.`,
    );
  }
  if (input.plannedBudgetCents > 0 && input.actualBudgetCents > input.plannedBudgetCents) {
    recommendations.push(
      `Orçamento realizado ultrapassou o previsto. Revise itens de maior desvio no módulo Financeiro.`,
    );
  }
  if (input.pendingDeliverables > 0) {
    recommendations.push(
      `Há ${input.pendingDeliverables} entrega(s) de patrocínio pendente(s). Confirme prazos com a equipe.`,
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      `Operação de "${input.eventTitle}" sem alertas críticos identificados nos dados atuais.`,
    );
  }

  return {
    eventTitle: input.eventTitle,
    recommendations,
    requiresHumanApproval: true,
  };
}

export const runAiAssistantSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid("Selecione um evento."),
  actionType: z.enum(["planning_review", "budget_analysis", "executive_summary"]),
  consentConfirmed: z.literal(true, {
    error: "Confirme o consentimento antes de executar a análise assistida.",
  }),
});

export const createAutomationRuleSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(160),
  triggerType: z.enum(AUTOMATION_TRIGGERS),
  thresholdValue: z.number().int().min(0).max(10000).default(80),
});
