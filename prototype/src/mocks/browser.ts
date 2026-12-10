import { setupWorker } from 'msw/browser';
import { dealHandlers } from './handlers/deals';

export const worker = setupWorker(...dealHandlers);
