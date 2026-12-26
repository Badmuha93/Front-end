import { useEffect, useMemo, useReducer, useState } from "react";

const TIMEOUT_SECONDS = 12;

type Result =
  | { status: "loading" }
  | { status: "ready" }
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
    result: Result;
    data: T | undefined;
  }>();

  useEffect(() => {
    if (resource.key === undefined) return;
    const controller = new AbortController();

    function fail(message: string) {
      if (controller.signal.aborted) return;
      setLast((previous) => ({
        resource,
        attempt,
        result: { status: "error", message },
        data: previous?.resource === resource ? previous.data : undefined,
      }));
    }

    const timer = window.setTimeout(() => {
      fail(`Сервис не ответил за ${TIMEOUT_SECONDS} секунд.`);
      controller.abort();
    }, TIMEOUT_SECONDS * 1000);

    async function request(key: K) {
      try {
        const data = await resource.load(key, controller.signal);
        if (!controller.signal.aborted) {
          setLast({ resource, attempt, result: { status: "ready" }, data });
        }
      } catch (error) {
        fail(
          error instanceof TypeError
            ? "Проверьте соединение с интернетом."
            : error instanceof Error
              ? error.message
              : "Не удалось загрузить данные.",
        );
      } finally {
        window.clearTimeout(timer);
      }
    }

    void request(resource.key);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [resource, attempt]);

  useEffect(() => {
    if (key === undefined) return;
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [key]);

  const current = last?.resource === resource ? last : undefined;
  const result: Result =
    current?.attempt === attempt ? current.result : { status: "loading" };
  return { result, data: current?.data, reload };
}
