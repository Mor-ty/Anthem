"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, MapPin } from "lucide-react";

import { Input } from "@/components/ui/input";

/**
 * Google Places Autocomplete for the artist's base location.
 *
 * Requires NEXT_PUBLIC_GOOGLE_MAPS_API_KEY (browser key, restricted to the
 * Maps JavaScript API + Places API, HTTP-referrer limited to your domains).
 * When the key is absent the component degrades to a plain text input so
 * onboarding still works — coordinates simply stay null.
 */

interface PlaceResult {
  location: string;
  latitude: number;
  longitude: number;
}

// Minimal ambient types — avoids a hard dependency on @types/google.maps.
interface GoogleLatLng {
  lat(): number;
  lng(): number;
}
interface GooglePlace {
  name?: string;
  formatted_address?: string;
  geometry?: { location?: GoogleLatLng };
}
interface GoogleAutocomplete {
  addListener(event: "place_changed", cb: () => void): void;
  getPlace(): GooglePlace;
}
interface GoogleMapsNamespace {
  maps: {
    places: {
      Autocomplete: new (
        input: HTMLInputElement,
        opts: Record<string, unknown>
      ) => GoogleAutocomplete;
    };
  };
}
declare global {
  interface Window {
    google?: GoogleMapsNamespace;
    __puneMapsLoading?: Promise<void>;
  }
}

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

let scriptPromise: Promise<void> | null = null;

function loadMapsScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.google?.maps?.places) return Promise.resolve();
  if (window.__puneMapsLoading) return window.__puneMapsLoading;
  if (!API_KEY) return Promise.reject(new Error("missing key"));

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${API_KEY}&libraries=places&loading=async`;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Maps"));
    document.head.appendChild(script);
  });
  window.__puneMapsLoading = scriptPromise;
  return scriptPromise;
}

export function LocationPicker({
  value,
  onTextChange,
  onPlaceSelect,
  placeholder,
  id,
  error,
}: {
  value: string;
  onTextChange: (text: string) => void;
  onPlaceSelect: (place: PlaceResult | null) => void;
  placeholder?: string;
  id?: string;
  error?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<GoogleAutocomplete | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">(
    "idle"
  );

  useEffect(() => {
    if (!API_KEY || !inputRef.current) {
      setStatus(API_KEY ? "loading" : "idle");
      return;
    }
    let cancelled = false;
    setStatus("loading");

    loadMapsScript()
      .then(() => {
        if (cancelled || !inputRef.current || !window.google) return;
        autocompleteRef.current = new window.google.maps.places.Autocomplete(
          inputRef.current,
          {
            componentRestrictions: { country: "in" },
            fields: ["formatted_address", "geometry", "name"],
            types: ["(cities)", "(regions)", "geocode"],
          }
        );
        autocompleteRef.current.addListener("place_changed", () => {
          const place = autocompleteRef.current?.getPlace();
          const loc = place?.geometry?.location;
          if (!place || !loc) {
            onPlaceSelect(null);
            return;
          }
          const label =
            place.name && place.formatted_address
              ? `${place.name}, ${place.formatted_address}`
              : place.formatted_address ?? place.name ?? "";
          onTextChange(label);
          onPlaceSelect({
            location: label,
            latitude: loc.lat(),
            longitude: loc.lng(),
          });
        });
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative">
      <MapPin className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
      <Input
        ref={inputRef}
        id={id}
        value={value}
        onChange={(e) => {
          onTextChange(e.target.value);
          onPlaceSelect(null);
        }}
        placeholder={placeholder ?? "e.g. Baner, Pune"}
        className="pl-9"
        autoComplete="off"
        role="combobox"
        aria-expanded={status === "ready"}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {status === "loading" && (
        <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-ink-400" />
      )}
      {status === "error" && (
        <p className="mt-1 text-xs text-amber-600">
          Map search unavailable — you can still type your area manually.
        </p>
      )}
    </div>
  );
}
