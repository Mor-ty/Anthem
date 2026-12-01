"use client";

import { useRef, useState } from "react";
import { ImagePlus, Link2, Loader2, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel } from "@/components/ui/field";
import { portfolioSchema } from "@/features/onboarding/schemas";
import type {
  OnboardingFormData,
  PortfolioDraft,
} from "@/features/onboarding/types";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB

export function PortfolioStep({
  data,
  artistId,
  onNext,
  onBack,
}: {
  data: OnboardingFormData;
  artistId: string;
  onNext: (patch: Partial<OnboardingFormData>) => void;
  onBack: () => void;
}) {
  const [items, setItems] = useState<PortfolioDraft[]>(data.portfolio);
  const [linkType, setLinkType] = useState<"audio" | "video">("video");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkTitle, setLinkTitle] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleImageUpload(file: File) {
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Only image files are supported for uploads.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Image must be 8 MB or smaller.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError("Storage is not configured. Add Supabase env vars to upload images.");
      return;
    }

    setUploading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setUploading(false);
      setError("Your session expired. Please sign in again.");
      return;
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const path = `${user.id}/${artistId}/${crypto.randomUUID()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from("artist-portfolio")
      .upload(path, file, { contentType: file.type, upsert: false });

    setUploading(false);

    if (uploadError) {
      setError(uploadError.message);
      return;
    }

    setItems((prev) => [
      ...prev,
      {
        media_type: "image",
        storage_path: path,
        external_url: null,
        title: file.name.replace(/\.[^.]+$/, ""),
        sort_order: prev.length,
      },
    ]);
  }

  function addLink() {
    setError(null);
    try {
      const url = new URL(linkUrl);
      if (!/^https?:$/.test(url.protocol)) throw new Error("bad protocol");
    } catch {
      setError("Enter a valid http(s) URL.");
      return;
    }
    setItems((prev) => [
      ...prev,
      {
        media_type: linkType,
        storage_path: null,
        external_url: linkUrl,
        title: linkTitle.trim() || null,
        sort_order: prev.length,
      },
    ]);
    setLinkUrl("");
    setLinkTitle("");
  }

  function removeItem(index: number) {
    setItems((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((item, i) => ({ ...item, sort_order: i }))
    );
  }

  function handleContinue() {
    const result = portfolioSchema.safeParse({ portfolio: items });
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Invalid portfolio");
      return;
    }
    onNext({ portfolio: items });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Image upload */}
      <Field>
        <FieldLabel>Portfolio images</FieldLabel>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed",
            "border-ink-200 bg-white px-6 py-8 text-center transition-colors",
            "hover:border-violet-400 hover:bg-violet-50/40 disabled:opacity-60"
          )}
        >
          {uploading ? (
            <Loader2 className="size-6 animate-spin text-violet-600" />
          ) : (
            <ImagePlus className="size-6 text-violet-600" />
          )}
          <span className="text-sm font-medium text-ink-700">
            {uploading ? "Uploading…" : "Tap to upload a photo"}
          </span>
          <span className="text-xs text-ink-400">JPG/PNG/WebP, up to 8 MB</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleImageUpload(file);
            e.target.value = "";
          }}
        />
      </Field>

      {/* External links */}
      <Field>
        <FieldLabel>Add a video or audio link</FieldLabel>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex gap-1 rounded-xl border border-ink-200 bg-white p-1">
            {(["video", "audio"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setLinkType(t)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wide transition-colors",
                  linkType === t
                    ? "bg-violet-600 text-cream-50"
                    : "text-ink-500 hover:text-ink-800"
                )}
              >
                {t}
              </button>
            ))}
          </div>
          <Input
            placeholder="https://youtube.com/watch?v=…"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            aria-label="Media URL"
          />
          <Input
            placeholder="Title (optional)"
            value={linkTitle}
            onChange={(e) => setLinkTitle(e.target.value)}
            aria-label="Media title"
            className="sm:max-w-40"
          />
          <Button type="button" variant="outline" onClick={addLink}>
            <Link2 className="size-4" /> Add
          </Button>
        </div>
      </Field>

      {/* Item list */}
      {items.length > 0 && (
        <ul className="flex flex-col gap-2">
          {items.map((item, index) => (
            <li
              key={`${item.storage_path ?? item.external_url}-${index}`}
              className="flex items-center gap-3 rounded-xl border border-ink-100 bg-white px-3.5 py-2.5"
            >
              <span className="rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-violet-700">
                {item.media_type}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm text-ink-700">
                {item.title ?? item.storage_path ?? item.external_url}
              </span>
              <button
                type="button"
                aria-label="Remove item"
                onClick={() => removeItem(index)}
                className="rounded-lg p-1.5 text-ink-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex justify-between pt-1">
        <Button type="button" variant="ghost" onClick={onBack}>
          Back
        </Button>
        <Button type="button" size="lg" onClick={handleContinue} disabled={uploading}>
          Continue
        </Button>
      </div>
    </div>
  );
}
