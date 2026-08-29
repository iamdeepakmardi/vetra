import "server-only";

export type BillingPlan = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  monthlyCents: number;
  annualMonthlyCents: number;
  currencySymbol: string;
  features: { slug: string; name: string }[];
};

export const AGENCY_PLANS: BillingPlan[] = [
  {
    id: "plan_starter",
    slug: "starter",
    name: "Starter Desk",
    description: "For boutique recruiters starting out.",
    monthlyCents: 0,
    annualMonthlyCents: 0,
    currencySymbol: "₹",
    features: [
      { slug: "jobs", name: "1 open job" },
      { slug: "candidates", name: "Up to 25 candidates" },
      { slug: "pipeline", name: "Pipeline Kanban board" },
    ],
  },
  {
    id: "plan_pro",
    slug: "pro",
    name: "Pro Desk (Full CRM + AI)",
    description: "The complete recruitment desk powered by AI Talent Agent.",
    monthlyCents: 499900,
    annualMonthlyCents: 399900,
    currencySymbol: "₹",
    features: [
      { slug: "unlimited_jobs", name: "Unlimited open jobs" },
      { slug: "unlimited_candidates", name: "Unlimited talent candidates" },
      { slug: "ai_agent", name: "AI Talent Agent (Vetra MCP)" },
      { slug: "sourcing", name: "Semantic CV search & sourcing" },
      { slug: "seats", name: "5 recruiter seats" },
    ],
  },
  {
    id: "plan_scale",
    slug: "scale",
    name: "Scale Agency",
    description: "For high-volume recruitment agencies with bigger teams.",
    monthlyCents: 999900,
    annualMonthlyCents: 799900,
    currencySymbol: "₹",
    features: [
      { slug: "everything_pro", name: "Everything in Pro Desk" },
      { slug: "unlimited_seats", name: "20 recruiter seats" },
      { slug: "priority_storage", name: "5 GB dedicated storage" },
      { slug: "priority_support", name: "Priority agency support" },
    ],
  },
];

export async function fetchOrgPlans(): Promise<BillingPlan[]> {
  return AGENCY_PLANS;
}
