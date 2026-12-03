import { useEffect, useReducer, useState } from "react";

type Result<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "error"; message: string };

export function useResource<K extends string | number, T>(
  key: K | undefined,
  load: (key: K, signal: AbortSignal) => Promise<T>,
) {
  const [attempt, reload] = useReducer((n: number) => n + 1, 0);
  const [last, setLast] = useState<{
    key: K;
    attempt: number;
    result: Result<T>;
  }>();

  useEffect(() => {
    if (key === undefined) return;
    const requestKey = key;
    const controller = new AbortController();

    function finish(result: Result<T>) {
      if (!controller.signal.aborted) {
        setLast({ key: requestKey, attempt, result });
      }
    }

    load(key, controller.signal).then(
      (data) => finish({ status: "ready", data }),
      (error: unknown) =>
        finish({
          status: "error",
          message:
            error instanceof TypeError
              ? "Проверь соединение с интернетом."
              : error instanceof Error
                ? error.message
                : "Не удалось загрузить данные.",
        }),
    );
    return () => controller.abort();
  }, [key, attempt, load]);

  useEffect(() => {
    if (key === undefined) return;
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [key]);

  const current = last?.key === key ? last : undefined;
  const result: Result<T> =
    current?.attempt === attempt ? current.result : { status: "loading" };
  const data =
    current?.result.status === "ready" ? current.result.data : undefined;
  return { result, data, reload };
}