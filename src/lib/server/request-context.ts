import { AsyncLocalStorage } from "node:async_hooks";

const requestHeadersStorage = new AsyncLocalStorage<Headers>();

export const runWithRequestHeaders = <T>(
  headers: Headers,
  fn: () => T,
): T => requestHeadersStorage.run(headers, fn);

export const getRequestHeaders = (): Headers =>
  requestHeadersStorage.getStore() ?? new Headers();
