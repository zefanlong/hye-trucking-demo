import { demoQuoteBatches } from './quote-flow.js?v=quote-progress-22';

const delay = (ms, signal) => new Promise((resolve, reject) => {
  if (signal.aborted) { reject(signal.reason); return; }
  const abort = () => { clearTimeout(timer); reject(signal.reason); };
  const timer = setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, ms);
  signal.addEventListener('abort', abort, { once: true });
});

// One job per quotation. Replacing a query cancels timers/HTTP; round tokens in
// the model also reject late batches, including after edits and booking.
export function createQuoteQueryRunner({ begin, append, finish, changed, getQuote, fetchProvider, mapProvider }) {
  const jobs = new Map();
  return {
    running: id => jobs.has(id),
    cancel(id) { jobs.get(id)?.abort(); jobs.delete(id); },
    start(quote, { source = 'demo', rates = [], scenario = 'normal', delayMs = 650 } = {}) {
      jobs.get(quote.id)?.abort();
      const controller = new AbortController(), signal = controller.signal;
      const started = begin(quote.id, source);
      if (!started) return null;
      jobs.set(quote.id, controller);
      changed(started);
      const round = started.query.id;
      (async () => {
        try {
          if (source === 'demo') {
            const chunks = demoQuoteBatches(rates, started.acceptedRate, scenario);
            await delay(delayMs, signal);
            if (scenario === 'error') throw new Error('演示：询价请求失败，请重试。');
            for (const batch of chunks) {
              if (signal.aborted) return;
              const next = append(quote.id, round, batch);
              if (!next) {
                const ended = finish(quote.id, round, '询价资料已变化，请重新获取报价。');
                if (ended) changed(ended);
                return;
              }
              changed(next);
              await delay(delayMs, signal);
            }
            if (scenario === 'partial') throw new Error('演示：部分承运商响应超时，已返回的有效报价仍可选用。');
          } else {
            // Current WARP endpoint returns one array. Future streaming/polling
            // adapters can feed append without changing the sidebar states.
            const response = await fetchProvider(started.shipment, { signal });
            if (signal.aborted) return;
            const next = append(quote.id, round, mapProvider(response));
            if (!next) {
              const ended = finish(quote.id, round, '询价资料已变化，请重新获取报价。');
              if (ended) changed(ended);
              return;
            }
            changed(next);
          }
          if (signal.aborted) return;
          const done = finish(quote.id, round);
          if (done) changed(done);
        } catch (error) {
          if (signal.aborted) return;
          const done = finish(quote.id, round, error.name === 'TimeoutError' ? '询价响应超时，请重试。' : error.message || '询价暂不可用，请重试。');
          if (done) changed(done);
        } finally {
          if (jobs.get(quote.id) === controller) jobs.delete(quote.id);
        }
      })();
      return getQuote(quote.id);
    }
  };
}
