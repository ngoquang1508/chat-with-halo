// Serializes conversation operations in this Node process only.
const queues = new Map();
export async function withConversationLock(id, fn) {
  const key = String(id).toLowerCase();
  const previous = queues.get(key) || Promise.resolve();
  let release;
  const current = new Promise(resolve => { release = resolve; });
  queues.set(key, current);
  await previous;
  try { return await fn(); }
  finally { release(); if (queues.get(key) === current) queues.delete(key); }
}
export function lockRoute(resolveId, ...handlers) {
  return async (req, res, next) => {
    const run = async index => {
      if (index === handlers.length) return;
      let continuation;
      await handlers[index](req, res, error => {
        continuation = error ? Promise.reject(error) : run(index + 1);
        return continuation;
      });
      if (continuation) await continuation;
    };
    try {
      const id = await resolveId(req);
      if (id) await withConversationLock(id, () => run(0));
      else await run(0);
    } catch (error) { next(error); }
  };
}
