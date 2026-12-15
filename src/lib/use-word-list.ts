"use client";

import { useEffect, useState } from "react";

interface WordListState {
  key: string;
  version: number;
  words: string[];
  error: string | null;
}

const cache = new Map<number, string[]>();
const inFlight = new Map<number, Promise<string[]>>();

async function loadLength(length: number): Promise<string[]> {
  const cached = cache.get(length);
  if (cached) return cached;

  const pending = inFlight.get(length);
  if (pending) return pending;

  const promise = fetch(`/data/words-${length}.json`)
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data: unknown = await response.json();
      if (
        !Array.isArray(data) ||
        !data.every((item) => typeof item === "string")
      ) {
        throw new Error("Invalid word data");
      }
      cache.set(length, data as string[]);
      return data as string[];
    })
    .finally(() => {
      inFlight.delete(length);
    });

  inFlight.set(length, promise);
  return promise;
}

export function useWordList(lengths: number[]) {
  const lengthsKey = lengths.join(",");
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<WordListState>({
    key: "",
    version: -1,
    words: [],
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    const requested = lengthsKey
      ? lengthsKey.split(",").map((value) => Number(value))
      : [];

    if (requested.length === 0) return;

    Promise.all(requested.map(loadLength))
      .then((groups) => {
        if (cancelled) return;
        setState({
          key: lengthsKey,
          version: reloadToken,
          words: groups.flat(),
          error: null,
        });
      })
      .catch(() => {
        if (cancelled) return;
        setState({
          key: lengthsKey,
          version: reloadToken,
          words: [],
          error: "بارگیری فایل واژه‌ها ناموفق بود.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [lengthsKey, reloadToken]);

  const loading =
    lengthsKey !== "" &&
    (state.key !== lengthsKey || state.version !== reloadToken);
  const error = loading ? null : state.error;
  const words = loading || lengthsKey === "" ? [] : state.words;

  return {
    words,
    loading,
    error,
    retry: () => setReloadToken((value) => value + 1),
  };
}
