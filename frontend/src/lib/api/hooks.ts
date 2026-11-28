"use client";

import * as React from "react";
import { api } from "@/lib/api/client";

export type AsyncState<T> = {
  status: "loading" | "success" | "error";
  data?: T;
  error?: Error;
};

export function useApiData<T>(key: string, load: (adapter: typeof api) => Promise<T>) {
  const loadRef = React.useRef(load);
  React.useEffect(() => {
    loadRef.current = load;
  }, [load]);
  const [nonce, setNonce] = React.useState(0);
  const [state, setState] = React.useState<AsyncState<T>>({ status: "loading" });

  React.useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(() => {
        setState({ status: "loading" });
        return loadRef.current(api);
      })
      .then((data) => {
        if (active) setState({ status: "success", data });
      })
      .catch((error: unknown) => {
        if (active) setState({ status: "error", error: error instanceof Error ? error : new Error(String(error)) });
      });
    return () => {
      active = false;
    };
  }, [key, nonce]);

  const refetch = React.useCallback(() => setNonce((value) => value + 1), []);
  return { ...state, refetch };
}
