// The three plans. Safe to show in the browser: no secrets here.
// To change a price: edit `monthly` here. The payment code creates a matching
// price in Stripe automatically (see src/lib/billing/stripe.ts).
export const PLAN_IDS = ["basic", "receptionist", "pro"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export const FIRST_MONTH_DISCOUNT_PERCENT = 50;

export type Plan = {
  id: PlanId;
  name: string;
  monthly: number; // US dollars, before the first-month discount
  tagline: string;
  includes?: string;
  features: string[];
  highlight?: boolean;
};

export const PLANS: Plan[] = [
  {
    id: "basic",
    name: "Basic",
    monthly: 100,
    tagline: "Your marketing, written and posted for you.",
    features: [
      "Up to 20 social posts a month (Instagram, Facebook)",
      "Weekly email newsletter",
      "Google Business Profile posts",
      "Review requests and review replies",
      "Your brand voice, learned from your profile",
      "Approve everything in one click",
      "Monthly results report",
    ],
  },
  {
    id: "receptionist",
    name: "AI Receptionist",
    monthly: 250,
    tagline: "Everything in Basic, plus a receptionist that never misses a call.",
    includes: "Everything in Basic",
    highlight: true,
    features: [
      "AI receptionist answers calls 24/7",
      "Books appointments and takes orders and messages",
      "Answers common questions (hours, menu, prices)",
      "Text summary of every call",
      "Urgent calls passed straight to you",
      "500 call minutes a month",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    monthly: 450,
    tagline: "The full team: ads, unlimited content and growth reporting.",
    includes: "Everything in AI Receptionist",
    features: [
      "Google and Meta ads set up and managed by our team",
      "Unlimited social posts and channels",
      "Seasonal promotions and event campaigns planned for you",
      "Local SEO and listings kept up to date",
      "Monthly strategy call",
      "1,500 call minutes a month, up to 3 locations",
      "Priority support",
    ],
  },
];

export const getPlan = (id: string | null | undefined) => PLANS.find((p) => p.id === id) ?? null;
export const firstMonthPrice = (p: Plan) => (p.monthly * (100 - FIRST_MONTH_DISCOUNT_PERCENT)) / 100;

/** Stripe statuses that count as "paid up". */
export const ACTIVE_STATUSES = ["active", "trialing", "past_due"];
