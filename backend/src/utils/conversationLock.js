// Serializes conversation operations in this Node process only.
const conversationQueues = new Map();

export async function withConversationLock(conversationId, operation) {
  const lockKey = String(conversationId).toLowerCase();
  const previousOperation = conversationQueues.get(lockKey) || Promise.resolve();
  let releaseLock;
  const currentOperation = new Promise(resolve => {
    releaseLock = resolve;
  });

  conversationQueues.set(lockKey, currentOperation);
  await previousOperation;

  try {
    return await operation();
  } finally {
    releaseLock();
    if (conversationQueues.get(lockKey) === currentOperation) {
      conversationQueues.delete(lockKey);
    }
  }
}

export function lockRoute(resolveConversationId, ...handlers) {
  return async (req, res, next) => {
    const runHandler = async index => {
      if (index === handlers.length) return;

      let nextHandler;
      await handlers[index](req, res, error => {
        nextHandler = error ? Promise.reject(error) : runHandler(index + 1);
        return nextHandler;
      });
      if (nextHandler) await nextHandler;
    };

    try {
      const conversationId = await resolveConversationId(req);
      if (conversationId) {
        await withConversationLock(conversationId, () => runHandler(0));
      } else {
        await runHandler(0);
      }
    } catch (error) {
      next(error);
    }
  };
}
