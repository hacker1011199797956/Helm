export const PLATFORMS = ["instagram", "facebook", "email", "google_business"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const PLATFORM_LABELS: Record<Platform, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  email: "Email newsletter",
  google_business: "Google Business Profile",
};

export const STATUSES = ["draft", "approved", "published"] as const;
export type PostStatus = (typeof STATUSES)[number];

export type Client = {
  id: string;
  email: string | null;
  business_name: string;
  industry: string;
  location: string | null;
  website: string | null;
  brand_voice: string;
  target_audience: string;
  products_services: string;
  goals: string;
  example_posts: string | null;
  plan: string | null;
  subscription_status: string | null;
  stripe_customer_id: string | null;
  created_at: string;
  updated_at: string;
};

export type Post = {
  id: string;
  client_id: string;
  platform: Platform;
  status: PostStatus;
  title: string | null;
  content: string;
  hashtags: string[];
  image_idea: string | null;
  created_at: string;
  updated_at: string;
};
