// The UI owns this broker; agent-supplied strings are displayed only as text.
export function createConsentBroker(onChange) {
  let pending = null;
  let disposed = false;

  function settle(approved) {
    if (!pending) return;
    const { resolve, signal, onAbort } = pending;
    pending = null;
    signal?.removeEventListener('abort', onAbort);
    onChange(null);
    resolve(approved === true);
  }

  return {
    request({ reason }, signal) {
      if (disposed || pending || signal?.aborted || typeof reason !== 'string') return Promise.resolve(false);
      return new Promise(resolve => {
        const onAbort = () => settle(false);
        pending = { resolve, signal, onAbort };
        signal?.addEventListener('abort', onAbort, { once: true });
        onChange({ reason });
      });
    },
    resolve(approved) { settle(approved); },
    dispose() { disposed = true; settle(false); },
  };
}
