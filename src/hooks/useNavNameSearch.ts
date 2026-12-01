import { useEffect, useState } from "react";
import type { MuslimName } from "@/data/names";
import { loadNameCatalogue } from "@/lib/loadNameCatalogue";

type Result = { query: string; names: MuslimName[]; unavailable: boolean };

export function useNavNameSearch(query: string) {
  const trimmed = query.trim();
  const eligible = trimmed.length >= 2;
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (trimmed.length < 2) return;
    let cancelled = false;
    void (async () => {
      try {
        const { searchNames } = await loadNameCatalogue();
        if (!cancelled) {
          setResult({ query: trimmed, names: searchNames(trimmed).slice(0, 8), unavailable: false });
        }
      } catch {
        if (!cancelled) setResult({ query: trimmed, names: [], unavailable: true });
      }
    })();
    return () => { cancelled = true; };
  }, [trimmed]);

  const current = eligible && result?.query === trimmed ? result : null;
  return {
    names: current?.names ?? [],
    loading: eligible && current === null,
    unavailable: current?.unavailable ?? false,
  };
}
