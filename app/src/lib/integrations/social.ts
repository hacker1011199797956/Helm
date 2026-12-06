// PLACEHOLDER for future auto-posting. See README.md in this folder.
import type { Post } from "@/lib/types";

export interface SocialPublisher {
  /** e.g. "meta" or "google_business" */
  provider: string;
  /** Sends one approved post and returns the network's id for it. */
  publish(post: Post, clientId: string): Promise<{ externalPostId: string }>;
}

export const publishers: SocialPublisher[] = [];
