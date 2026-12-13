export interface AssistantSource {
  name: string;
  date: string;
  detail: string;
}

export interface AssistantFinding {
  label: string;
  value: string;
}

export interface AssistantContext {
  commoditySlug?: string;
  marketId?: string;
  regionId?: string;
  periodDays?: number;
}

export interface AssistantAnswer {
  question: string;
  intent: string;
  answerable: boolean;
  summary: string;
  analysis: string[];
  findings: AssistantFinding[];
  limitations: string[];
  sources: AssistantSource[];
  commodity?: { name: string; slug: string };
  context?: AssistantContext;
  periodDays: number;
  generatedAt: string;
}

export interface AssistantActionResult {
  answer?: AssistantAnswer;
  conversationId?: string;
  saved?: boolean;
  error?: string;
}
