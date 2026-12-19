import { useCallback, useEffect, useRef, useState } from 'react';
import { clear, getState, peek, pop, push } from './api.js';

const INT64_MIN = -9223372036854775808n;
const INT64_MAX = 9223372036854775807n;

const EMPTY_STATE = {
  items: [],
  size: 0,
  top: null,
  min: null,
};

function validateInt64Input(raw) {
  if (typeof raw !== 'string' || raw.length === 0) {
    return 'Enter a signed 64-bit integer to push.';
  }
  if (raw !== raw.trim()) {
    return 'Value must not contain spaces.';
  }
  if (raw === '-0') {
    return '"-0" is not allowed; enter "0".';
  }
  if (raw.startsWith('+')) {
    return 'Leading "+" is not allowed.';
  }
  if (/^-?0[0-9]+$/.test(raw)) {
    return 'Leading zeros are not allowed.';
  }
  if (!/^(0|-?[1-9][0-9]*)$/.test(raw)) {
    return 'Value must be a canonical integer (digits only, optional leading "-").';
  }
  const parsed = BigInt(raw);
  if (parsed < INT64_MIN || parsed > INT64_MAX) {
    return 'Value must be between -9223372036854775808 and 9223372036854775807.';
  }
  return null;
}

export default function App() {
  const [stackState, setStackState] = useState(EMPTY_STATE);
  const [input, setInput] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const [pendingAction, setPendingAction] = useState(null);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error' | 'info', text: string }
  const [lastPopped, setLastPopped] = useState(null);

  // Serialize mutations so rapid clicks never interleave out of order.
  const queueRef = useRef(Promise.resolve());
  const inputRef = useRef(null);

  const enqueue = useCallback((actionName, task, { syncOnError = true } = {}) => {
    const run = queueRef.current.then(async () => {
      setPendingAction(actionName);
      try {
        await task();
      } catch (err) {
        setFeedback({ type: 'error', text: err.message || 'Operation failed.' });
        if (syncOnError) {
          try {
            const latest = await getState();
            setStackState(latest);
          } catch {
            // Keep existing error message if server is unreachable.
          }
        }
      } finally {
        setPendingAction(null);
      }
    });
    queueRef.current = run.catch(() => {});
    return run;
  }, []);

  useEffect(() => {
    let cancelled = false;
    getState()
      .then((s) => {
        if (!cancelled) {
          setStackState(s);
          setFeedback(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFeedback({ type: 'error', text: err.message || 'Failed to load stack state.' });
        }
      })
      .finally(() => {
        if (!cancelled) {
          setInitialLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const isBusy = initialLoading || pendingAction !== null;
  const isEmpty = stackState.size === 0;

  function handlePush(e) {
    if (e) e.preventDefault();
    if (isBusy) return;

    const validationError = validateInt64Input(input);
    if (validationError) {
      setFeedback({ type: 'error', text: validationError });
      inputRef.current?.focus();
      return;
    }

    const valueToPush = input;
    enqueue('push', async () => {
      const next = await push(valueToPush);
      setStackState(next);
      setInput('');
      setFeedback({ type: 'success', text: `Pushed ${valueToPush} onto the stack.` });
      inputRef.current?.focus();
    });
  }

  function handlePop() {
    if (isBusy) return;
    enqueue('pop', async () => {
      const res = await pop();
      setStackState(res.state);
      setLastPopped(res.popped);
      setFeedback({ type: 'success', text: `Popped ${res.popped} from the stack.` });
    });
  }

  function handlePeek() {
    if (isBusy) return;
    enqueue('peek', async () => {
      const res = await peek();
      setFeedback({ type: 'info', text: `Top element is ${res.value}.` });
    });
  }

  function handleClear() {
    if (isBusy) return;
    enqueue('clear', async () => {
      const next = await clear();
      setStackState(next);
      setLastPopped(null);
      setFeedback({ type: 'info', text: 'Cleared the stack.' });
    });
  }

  function handleRefresh() {
    if (isBusy) return;
    enqueue(
      'refresh',
      async () => {
        const next = await getState();
        setStackState(next);
        setFeedback({ type: 'info', text: 'Synced with server.' });
      },
      { syncOnError: false }
    );
  }

  // API returns bottom-first, top-last; render top-at-top for visual stack.
  const displayItems = stackState.items
    .map((value, originalIndex) => ({
      value,
      originalIndex,
      isTop: originalIndex === stackState.items.length - 1,
      isMin: stackState.min !== null && value === stackState.min,
    }))
    .reverse();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <main className="mx-auto max-w-5xl px-6 py-10 sm:px-8">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Stack Inspector
            </h1>
            <p className="mt-1 text-base text-slate-400">
              Signed 64-bit LIFO stack with O(1) minimum tracking
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isBusy}
            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pendingAction === 'refresh' ? 'Syncing...' : 'Refresh'}
          </button>
        </header>

        {/* Stats row */}
        <section aria-label="Stack summary" className="mb-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Size
            </div>
            <div
              className="mt-2 font-mono text-2xl font-bold text-white"
              data-testid="stat-size"
            >
              {stackState.size}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Top
            </div>
            <div
              className="mt-2 truncate font-mono text-xl font-semibold text-indigo-300"
              title={stackState.top ?? 'Empty'}
              data-testid="stat-top"
            >
              {stackState.top ?? '—'}
            </div>
          </div>

          <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-300/80">
              Minimum
            </div>
            <div
              className="mt-2 truncate font-mono text-xl font-semibold text-amber-300"
              title={stackState.min ?? 'Empty'}
              data-testid="stat-min"
            >
              {stackState.min ?? '—'}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Last Popped
            </div>
            <div
              className="mt-2 truncate font-mono text-xl font-semibold text-emerald-300"
              title={lastPopped ?? 'None yet'}
              data-testid="stat-popped"
            >
              {lastPopped ?? '—'}
            </div>
          </div>
        </section>

        {/* Controls */}
        <section className="mb-7 rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <form onSubmit={handlePush} className="flex flex-col gap-3.5 lg:flex-row lg:items-center">
            <label htmlFor="stack-value-input" className="sr-only">
              64-bit integer value
            </label>
            <input
              id="stack-value-input"
              ref={inputRef}
              type="text"
              inputMode="numeric"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (feedback?.type === 'error') setFeedback(null);
              }}
              placeholder="Enter 64-bit integer (e.g. 42, -7, 9223372036854775807)"
              disabled={isBusy}
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 font-mono text-base text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-50"
            />
            <div className="flex flex-wrap gap-2.5">
              <button
                type="submit"
                disabled={isBusy}
                className="rounded-xl bg-indigo-600 px-5 py-3 text-base font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pendingAction === 'push' ? 'Pushing...' : 'Push'}
              </button>
              <button
                type="button"
                onClick={handlePop}
                disabled={isBusy || isEmpty}
                className="rounded-xl bg-slate-800 px-5 py-3 text-base font-semibold text-slate-100 ring-1 ring-slate-700 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {pendingAction === 'pop' ? 'Popping...' : 'Pop'}
              </button>
              <button
                type="button"
                onClick={handlePeek}
                disabled={isBusy || isEmpty}
                className="rounded-xl bg-slate-800 px-4 py-3 text-base font-medium text-slate-200 ring-1 ring-slate-700 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {pendingAction === 'peek' ? 'Peeking...' : 'Peek'}
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={isBusy || isEmpty}
                className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-base font-medium text-rose-200 transition hover:bg-rose-900/50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {pendingAction === 'clear' ? 'Clearing...' : 'Clear'}
              </button>
            </div>
          </form>

          {feedback && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`mt-4 rounded-xl border px-4 py-3 text-base ${
                feedback.type === 'error'
                  ? 'border-rose-500/40 bg-rose-950/50 text-rose-200'
                  : feedback.type === 'success'
                  ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                  : 'border-sky-500/40 bg-sky-950/40 text-sky-200'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </section>

        {/* Vertical Stack Visualization */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
          <div className="mb-4 flex items-center justify-between text-sm font-semibold uppercase tracking-wider text-slate-400">
            <span>Stack Container (Top → Bottom)</span>
            <span>{isEmpty ? 'Empty' : `${stackState.size} item${stackState.size === 1 ? '' : 's'}`}</span>
          </div>

          {initialLoading ? (
            <div className="flex min-h-[280px] items-center justify-center text-base text-slate-400">
              Loading stack from server...
            </div>
          ) : isEmpty ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-800 text-center">
              <p className="text-lg font-medium text-slate-300">The stack is empty</p>
              <p className="mt-2 text-sm text-slate-500">
                Enter an integer above and press Enter or click Push.
              </p>
            </div>
          ) : (
            <div className="rounded-b-2xl border-x-2 border-b-2 border-slate-700 bg-slate-950/60 p-4">
              <ul className="flex flex-col gap-2.5" aria-label="Stack elements">
                {displayItems.map((item) => (
                  <li
                    key={item.originalIndex}
                    className={`flex items-center justify-between gap-4 rounded-xl border px-5 py-3.5 transition ${
                      item.isMin
                        ? 'border-amber-400/60 bg-amber-950/30 shadow-sm shadow-amber-950/40'
                        : item.isTop
                        ? 'border-indigo-400/60 bg-indigo-950/40'
                        : 'border-slate-800 bg-slate-900'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <span className="w-10 shrink-0 font-mono text-sm text-slate-500">
                        #{item.originalIndex}
                      </span>
                      <span className="truncate font-mono text-lg font-semibold text-white">
                        {item.value}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {item.isTop && (
                        <span className="rounded-md bg-indigo-500/20 px-2.5 py-1 text-xs font-bold tracking-wide text-indigo-300 ring-1 ring-indigo-400/40">
                          TOP
                        </span>
                      )}
                      {item.isMin && (
                        <span className="rounded-md bg-amber-500/20 px-2.5 py-1 text-xs font-bold tracking-wide text-amber-300 ring-1 ring-amber-400/40">
                          MIN
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-3 border-t border-slate-800/80 pt-2 text-center text-xs font-medium uppercase tracking-widest text-slate-500">
                Stack Base
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
