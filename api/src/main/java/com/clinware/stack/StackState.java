package com.clinware.stack;

/** Snapshot of the stack returned by most endpoints. See README for the JSON contract. */
public class StackState {
    public String[] items;
    public int size;
    public String top;
    public String min;

    public static StackState of(MinStack stack) {
        synchronized (stack) {
            StackState s = new StackState();
            long[] raw = stack.toArray();
            s.items = new String[raw.length];
            for (int i = 0; i < raw.length; i++) {
                s.items[i] = Long.toString(raw[i]);
            }
            s.size = stack.size();
            s.top = stack.isEmpty() ? null : Long.toString(stack.peek());
            s.min = stack.isEmpty() ? null : Long.toString(stack.min());
            return s;
        }
    }
}
