import { AsyncLocalStorage } from 'async_hooks';

export const asyncLocalStorage = new AsyncLocalStorage();

export const getRequestId = () => asyncLocalStorage?.getStore?.()?.get?.('requestId');
