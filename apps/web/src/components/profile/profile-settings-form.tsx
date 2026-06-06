"use client";

import type { Profile, User } from "@prisma/client";
import { useState } from "react";
import { toast } from "sonner";

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@job-outbound/ui";
import { cn } from "@/lib/utils";

import { IndustryField } from "./industry-field";
import { TagListField } from "./tag-list-field";

type ProfileUser = Pick<User, "id" | "email" | "name" | "role">;

type RemotePref = "REMOTE" | "HYBRID" | "ONSITE";

const REMOTE_ORDER: RemotePref[] = ["REMOTE", "HYBRID", "ONSITE"];

const REMOTE_LABELS: Record<RemotePref, string> = {
  REMOTE: "Remote",
  HYBRID: "Hybrid",
  ONSITE: "On-site",
};

function normalizeRemotePrefs(prefs: RemotePref[]): RemotePref[] {
  return REMOTE_ORDER.filter((k) => prefs.includes(k));
}

function toggleRemotePref(prefs: RemotePref[], pref: RemotePref): RemotePref[] {
  const set = new Set(prefs);
  if (set.has(pref)) set.delete(pref);
  else set.add(pref);
  return normalizeRemotePrefs([...set] as RemotePref[]);
}

const inputClass =
  "flex min-h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm ring-offset-background transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

type FormState = {
  headline: string;
  targetRoles: string[];
  targetLocations: string[];
  yearsExperience: string;
  skills: string[];
  industries: string[];
  remotePreferences: RemotePref[];
  workAuthorization: string;
  visaStatus: string;
  salaryMin: string;
  salaryMax: string;
  linkedinUrl: string;
  portfolioUrl: string;
  outreachTonePreference: string;
};

function skillsTextToTags(s: string | null | undefined): string[] {
  if (!s?.trim()) return [];
  return s
    .split(/[,\n]+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

function profileToForm(profile: Profile | null): FormState {
  if (!profile) {
    return {
      headline: "",
      targetRoles: [],
      targetLocations: [],
      yearsExperience: "",
      skills: [],
      industries: [],
      remotePreferences: [],
      workAuthorization: "",
      visaStatus: "",
      salaryMin: "",
      salaryMax: "",
      linkedinUrl: "",
      portfolioUrl: "",
      outreachTonePreference: "",
    };
  }
  return {
    headline: profile.headline ?? "",
    targetRoles: [...profile.targetRoles],
    targetLocations: [...profile.targetLocations],
    yearsExperience:
      profile.yearsExperience != null ? String(profile.yearsExperience) : "",
    skills: skillsTextToTags(profile.skillsText),
    industries: [...profile.industries],
    remotePreferences: normalizeRemotePrefs([
      ...(profile.remotePreferences ?? []),
    ]),
    workAuthorization: profile.workAuthorization ?? "",
    visaStatus: profile.visaStatus ?? "",
    salaryMin: profile.salaryMin != null ? String(profile.salaryMin) : "",
    salaryMax: profile.salaryMax != null ? String(profile.salaryMax) : "",
    linkedinUrl: profile.linkedinUrl ?? "",
    portfolioUrl: profile.portfolioUrl ?? "",
    outreachTonePreference: profile.outreachTonePreference ?? "",
  };
}

function parseOptionalInt(raw: string): number | null | undefined {
  const t = raw.trim();
  if (t === "") return null;
  const n = Number.parseInt(t, 10);
  if (Number.isNaN(n)) return undefined;
  return n;
}

function formToPatch(values: FormState): Record<string, unknown> {
  const patch: Record<string, unknown> = {};

  patch.headline = values.headline.trim() || null;

  patch.targetRoles = values.targetRoles;
  patch.targetLocations = values.targetLocations;
  patch.industries = values.industries;

  const yoe = parseOptionalInt(values.yearsExperience);
  if (yoe === undefined) {
    throw new Error("Years of experience must be a number");
  }
  patch.yearsExperience = yoe;

  patch.skillsText =
    values.skills.length > 0 ? values.skills.join(", ") : null;

  patch.remotePreferences = values.remotePreferences;

  patch.workAuthorization = values.workAuthorization.trim() || null;
  patch.visaStatus = values.visaStatus.trim() || null;

  const smin = parseOptionalInt(values.salaryMin);
  const smax = parseOptionalInt(values.salaryMax);
  if (smin === undefined || smax === undefined) {
    throw new Error("Salary must be whole numbers");
  }
  patch.salaryMin = smin;
  patch.salaryMax = smax;

  patch.linkedinUrl = values.linkedinUrl.trim() || null;
  patch.portfolioUrl = values.portfolioUrl.trim() || null;
  patch.outreachTonePreference =
    values.outreachTonePreference.trim() || null;

  return patch;
}

function userInitials(user: ProfileUser): string {
  const n = user.name?.trim();
  if (n) {
    const parts = n.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (
        parts[0]!.slice(0, 1) + parts[parts.length - 1]!.slice(0, 1)
      ).toUpperCase();
    }
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  return user.email.slice(0, 2).toUpperCase();
}

type ProfileSettingsFormProps = {
  user: ProfileUser;
  profile: Profile | null;
};

export function ProfileSettingsForm({
  user,
  profile,
}: ProfileSettingsFormProps) {
  const [values, setValues] = useState<FormState>(() =>
    profileToForm(profile),
  );
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    setMessage(null);
    try {
      let patch: Record<string, unknown>;
      try {
        patch = formToPatch(values);
      } catch (err) {
        setStatus("error");
        const msg =
          err instanceof Error ? err.message : "Invalid input";
        setMessage(msg);
        toast.error(msg);
        return;
      }
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = (await res.json()) as { error?: string; profile?: Profile };
      if (!res.ok) {
        setStatus("error");
        const msg = json.error ?? "Save failed";
        setMessage(msg);
        toast.error(msg);
        return;
      }
      if (json.profile) {
        setValues(profileToForm(json.profile));
      }
      setStatus("idle");
      setMessage(null);
      toast.success("Profile saved successfully", {
        description: "Your settings are up to date.",
      });
    } catch {
      setStatus("error");
      setMessage("Something went wrong");
      toast.error("Something went wrong. Try again.");
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-3xl space-y-8 pb-24">
      <Card className="overflow-hidden border-border/80 shadow-sm">
        <CardContent className="p-0">
          <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-base font-semibold text-primary"
                aria-hidden
              >
                {userInitials(user)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {user.name?.trim() || "Your account"}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {user.email}
                </p>
                <p className="mt-1">
                  <span className="inline-flex rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs font-medium capitalize text-foreground">
                    {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                  </span>
                </p>
              </div>
            </div>
            <details className="text-xs sm:text-right">
              <summary className="cursor-pointer list-none text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
                Technical details
              </summary>
              <p className="mt-2 break-all font-mono text-[11px] text-muted-foreground">
                User ID: {user.id}
              </p>
            </details>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/80 shadow-sm">
        <CardHeader className="space-y-1 pb-4">
          <CardTitle className="text-base">How you show up</CardTitle>
          <CardDescription>
            A short line recruiters and our tools use to describe you.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="block space-y-2">
            <span className="text-sm font-medium">Professional headline</span>
            <input
              className={cn(inputClass)}
              value={values.headline}
              onChange={(e) =>
                setValues((v) => ({ ...v, headline: e.target.value }))
              }
              placeholder="e.g. Senior backend engineer · distributed systems"
              autoComplete="off"
            />
          </label>
        </CardContent>
      </Card>

      <Card className="border-border/80 shadow-sm">
        <CardHeader className="space-y-1 pb-4">
          <CardTitle className="text-base">What you&apos;re looking for</CardTitle>
          <CardDescription>
            Roles, places, and work style—used to match opportunities and tailor outreach.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <TagListField
            id="target-roles"
            label="Target roles"
            description="Add each title or seniority you want; remove with ×."
            placeholder="e.g. Staff Engineer — press Enter"
            value={values.targetRoles}
            onChange={(targetRoles) =>
              setValues((s) => ({ ...s, targetRoles }))
            }
          />
          <TagListField
            id="target-locations"
            label="Locations"
            description="Cities, regions, or countries you’d consider."
            placeholder="e.g. San Francisco Bay Area"
            value={values.targetLocations}
            onChange={(targetLocations) =>
              setValues((s) => ({ ...s, targetLocations }))
            }
          />

          <div className="grid gap-6 lg:grid-cols-2">
            <label className="block space-y-2">
              <span className="text-sm font-medium">Years of experience</span>
              <input
                type="text"
                inputMode="numeric"
                className={cn(inputClass)}
                value={values.yearsExperience}
                onChange={(e) =>
                  setValues((v) => ({
                    ...v,
                    yearsExperience: e.target.value,
                  }))
                }
                placeholder="e.g. 6"
                autoComplete="off"
              />
            </label>
            <div className="space-y-2">
              <span className="text-sm font-medium">
                Work location preference
              </span>
              <p className="text-xs text-muted-foreground">
                Select all that you&apos;re open to—you can choose more than one.
              </p>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="Work location preference"
              >
                {REMOTE_ORDER.map((pref) => {
                  const selected = values.remotePreferences.includes(pref);
                  return (
                    <button
                      key={pref}
                      type="button"
                      onClick={() =>
                        setValues((v) => ({
                          ...v,
                          remotePreferences: toggleRemotePref(
                            v.remotePreferences,
                            pref,
                          ),
                        }))
                      }
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                        selected
                          ? "border-primary bg-primary text-primary-foreground shadow-sm"
                          : "border-border bg-background text-muted-foreground hover:border-muted-foreground/30 hover:text-foreground",
                      )}
                      aria-pressed={selected}
                    >
                      {REMOTE_LABELS[pref]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/80 shadow-sm">
        <CardHeader className="space-y-1 pb-4">
          <CardTitle className="text-base">Skills & industries</CardTitle>
          <CardDescription>
            Stack and sectors help us rank roles and draft stronger messages.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <TagListField
            id="skills"
            label="Skills"
            description="Languages, frameworks, and tools—add as many as you like."
            placeholder="e.g. TypeScript"
            value={values.skills}
            onChange={(skills) => setValues((s) => ({ ...s, skills }))}
          />
          <IndustryField
            value={values.industries}
            onChange={(industries) =>
              setValues((s) => ({ ...s, industries }))
            }
            disabled={status === "saving"}
          />
        </CardContent>
      </Card>

      <Card className="border-border/80 shadow-sm">
        <CardHeader className="space-y-1 pb-4">
          <CardTitle className="text-base">Compensation & work eligibility</CardTitle>
          <CardDescription>
            Used to filter roles and keep outreach realistic. Stored as whole numbers (USD per year).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <label className="block space-y-2">
              <span className="text-sm font-medium">Work authorization</span>
              <input
                className={cn(inputClass)}
                value={values.workAuthorization}
                onChange={(e) =>
                  setValues((v) => ({
                    ...v,
                    workAuthorization: e.target.value,
                  }))
                }
                placeholder="e.g. US citizen, Green card"
                autoComplete="off"
              />
            </label>
            <label className="block space-y-2">
              <span className="text-sm font-medium">Visa status</span>
              <input
                className={cn(inputClass)}
                value={values.visaStatus}
                onChange={(e) =>
                  setValues((v) => ({ ...v, visaStatus: e.target.value }))
                }
                placeholder="If applicable"
                autoComplete="off"
              />
            </label>
          </div>

          <div>
            <span className="text-sm font-medium">Expected salary (USD / year)</span>
            <p className="mt-1 text-xs text-muted-foreground">
              Whole numbers. Leave both empty if you prefer not to set a range yet.
            </p>
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <label className="min-w-[140px] flex-1 space-y-2">
                <span className="text-xs text-muted-foreground">Minimum</span>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                    $
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    className={cn(inputClass, "pl-7")}
                    value={values.salaryMin}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, salaryMin: e.target.value }))
                    }
                    placeholder="120000"
                    autoComplete="off"
                  />
                </div>
              </label>
              <span className="hidden pb-2 text-muted-foreground sm:inline" aria-hidden>
                —
              </span>
              <label className="min-w-[140px] flex-1 space-y-2">
                <span className="text-xs text-muted-foreground">Maximum</span>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                    $
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    className={cn(inputClass, "pl-7")}
                    value={values.salaryMax}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, salaryMax: e.target.value }))
                    }
                    placeholder="180000"
                    autoComplete="off"
                  />
                </div>
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/80 shadow-sm">
        <CardHeader className="space-y-1 pb-4">
          <CardTitle className="text-base">Links & outreach style</CardTitle>
          <CardDescription>
            Public profiles and how you want outbound messages to sound.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <label className="block space-y-2">
              <span className="text-sm font-medium">LinkedIn</span>
              <input
                type="url"
                className={cn(inputClass)}
                value={values.linkedinUrl}
                onChange={(e) =>
                  setValues((v) => ({ ...v, linkedinUrl: e.target.value }))
                }
                placeholder="https://linkedin.com/in/…"
                autoComplete="url"
              />
            </label>
            <label className="block space-y-2">
              <span className="text-sm font-medium">Portfolio or website</span>
              <input
                type="url"
                className={cn(inputClass)}
                value={values.portfolioUrl}
                onChange={(e) =>
                  setValues((v) => ({ ...v, portfolioUrl: e.target.value }))
                }
                placeholder="https://"
                autoComplete="url"
              />
            </label>
          </div>
          <label className="block space-y-2">
            <span className="text-sm font-medium">Outreach tone</span>
            <p className="text-xs text-muted-foreground">
              How formal or casual you want AI-drafted outreach to feel.
            </p>
            <input
              className={cn(inputClass)}
              value={values.outreachTonePreference}
              onChange={(e) =>
                setValues((v) => ({
                  ...v,
                  outreachTonePreference: e.target.value,
                }))
              }
              placeholder="e.g. Warm and concise"
              autoComplete="off"
            />
          </label>
        </CardContent>
      </Card>

      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-10 border-t border-border bg-background/95 py-4 shadow-[0_-4px_24px_rgba(0,0,0,0.06)] backdrop-blur supports-[backdrop-filter]:bg-background/80",
        )}
      >
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <p className="text-xs text-muted-foreground">
            Changes apply to matching and messaging in later phases.
          </p>
          <div className="flex items-center gap-3">
            {message ? (
              <span
                className={cn(
                  "max-w-[min(100%,14rem)] text-sm text-destructive sm:max-w-xs",
                )}
              >
                {message}
              </span>
            ) : null}
            <Button type="submit" disabled={status === "saving"}>
              {status === "saving" ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
