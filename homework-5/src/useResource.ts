import { useEffect, useMemo, useReducer, useState } from "react";

type Result<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "error"; message: string };

export function useResource<K extends string | number, T>(
  key: K | undefined,
  load: (key: K, signal: AbortSignal) => Promise<T>,
) {
  const [attempt, reload] = useReducer((n: number) => n + 1, 0);
  const resource = useMemo(() => ({ key, load }), [key, load]);
  const [last, setLast] = useState<{
    resource: typeof resource;
    attempt: number;
    result: Result<T>;
  }>();

  useEffect(() => {
    if (resource.key === undefined) return;
    const controller = new AbortController();

    function finish(result: Result<T>) {
      if (!controller.signal.aborted) {
        setLast({ resource, attempt, result });
      }
    }

    resource.load(resource.key, controller.signal).then(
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
  }, [resource, attempt]);

  useEffect(() => {
    if (key === undefined) return;
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [key]);

  const current = last?.resource === resource ? last : undefined;
  const result: Result<T> =
    current?.attempt === attempt ? current.result : { status: "loading" };
  const data =
    current?.result.status === "ready" ? current.result.data : undefined;
  return { result, data, reload };
}
