"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { Client } from "@/lib/types";
import { saveProfile, type ProfileFormState } from "./actions";

type Field = {
  name: keyof Client;
  label: string;
  hint: string;
  placeholder: string;
  long?: boolean;
  optional?: boolean;
};

const FIELDS: Field[] = [
  { name: "business_name", label: "Business name", hint: "", placeholder: "Rosa's Taqueria" },
  { name: "industry", label: "Industry", hint: "What kind of business is it?", placeholder: "Mexican restaurant" },
  { name: "location", label: "Location", hint: "Helps with local posts.", placeholder: "Austin, TX (East 6th St)", optional: true },
  { name: "website", label: "Website", hint: "", placeholder: "https://rosastaqueria.com", optional: true },
  { name: "brand_voice", label: "Brand voice", hint: "How should you sound? A few adjectives or a short description.",
    placeholder: "Warm, playful, proud of our family recipes. Never corporate. Light on emojis.", long: true },
  { name: "target_audience", label: "Target audience", hint: "Who are your best customers?",
    placeholder: "Young professionals and families within 5 miles. Lunch crowd on weekdays, families on weekends.", long: true },
  { name: "products_services", label: "Products / services", hint: "What do you sell? Include favourites, prices or specials if useful.",
    placeholder: "Street tacos ($4), birria Tuesdays, catering for offices, margaritas, happy hour 3–6pm.", long: true },
  { name: "goals", label: "Marketing goals", hint: "What should your marketing achieve right now?",
    placeholder: "Fill weekday lunch seats, grow catering orders, get more Google reviews.", long: true },
  { name: "example_posts", label: "Example posts you like", hint: "Paste 1–3 posts (yours or others') whose style you like.",
    placeholder: "Paste captions here…", long: true, optional: true },
];

export function ProfileForm({ client }: { client: Client | null }) {
  const [state, formAction, pending] = useActionState<ProfileFormState, FormData>(saveProfile, {});

  return (
    <form action={formAction} className="space-y-5">
      {FIELDS.map((f) => {
        const err = state.errors?.[f.name];
        const common = {
          id: f.name,
          name: f.name,
          defaultValue: (client?.[f.name] as string | null) ?? "",
          placeholder: f.placeholder,
          required: !f.optional,
          "aria-invalid": !!err,
          className: `input ${err ? "border-low" : ""}`,
        };
        return (
          <div key={f.name}>
            <label htmlFor={f.name} className="label">
              {f.label} {f.optional && <span className="font-normal text-mute">(optional)</span>}
            </label>
            {f.hint && <p className="mb-1 text-xs text-mute">{f.hint}</p>}
            {f.long ? <textarea rows={f.name === "example_posts" ? 6 : 3} {...common} /> : <input {...common} />}
            {err && <p className="mt-1 text-sm text-low">{err}</p>}
          </div>
        );
      })}

      {state.message && <p className="text-sm text-low" role="alert">{state.message}</p>}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Saving…" : client ? "Save changes" : "Save and continue"}
        </button>
        {client && <Link href="/dashboard" className="btn-ghost">Cancel</Link>}
      </div>
    </form>
  );
}
