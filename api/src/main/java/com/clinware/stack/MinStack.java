package com.clinware.stack;

/**
 * A stack of signed 64-bit integers that can also report its minimum.
 *
 * RULES (see README):
 *  - Write this from scratch. Do NOT use any java.util collection
 *    (ArrayList, LinkedList, Stack, Deque, ArrayDeque, PriorityQueue, ...)
 *    or any third-party data-structure library. Plain Java arrays are allowed.
 *  - push, pop, peek, min and size must be O(1). push may be amortised O(1).
 *  - The stack has no fixed capacity.
 *
 * You may add fields, private helpers and extra classes, but keep the
 * public method signatures below.
 */
public class MinStack {

    private static final int DEFAULT_CAPACITY = 16;
    private static final int MAX_ARRAY_SIZE = Integer.MAX_VALUE - 8;

    private long[] values;
    private long[] mins;
    private int size;

    public MinStack() {
        this.values = new long[DEFAULT_CAPACITY];
        this.mins = new long[DEFAULT_CAPACITY];
        this.size = 0;
    }

    /** Pushes a value onto the top of the stack. */
    public synchronized void push(long value) {
        ensureCapacity(size + 1);
        values[size] = value;
        mins[size] = (size == 0 || value < mins[size - 1]) ? value : mins[size - 1];
        size++;
    }

    /** Removes and returns the top value. */
    public synchronized long pop() {
        if (size == 0) {
            throw new IllegalStateException("Cannot pop: the stack is empty");
        }
        size--;
        long popped = values[size];
        shrinkIfNeeded();
        return popped;
    }

    /** Returns the top value without removing it. */
    public synchronized long peek() {
        if (size == 0) {
            throw new IllegalStateException("Cannot peek: the stack is empty");
        }
        return values[size - 1];
    }

    /** Returns the smallest value currently in the stack. Must be O(1). */
    public synchronized long min() {
        if (size == 0) {
            throw new IllegalStateException("Cannot get min: the stack is empty");
        }
        return mins[size - 1];
    }

    /** Number of values in the stack. */
    public synchronized int size() {
        return size;
    }

    /** True when the stack holds no values. */
    public synchronized boolean isEmpty() {
        return size == 0;
    }

    /** Removes all values from the stack. */
    public synchronized void clear() {
        size = 0;
        if (values.length > DEFAULT_CAPACITY) {
            values = new long[DEFAULT_CAPACITY];
            mins = new long[DEFAULT_CAPACITY];
        }
    }

    /** Copy of the values, index 0 = bottom, last index = top. O(n) is fine here. */
    public synchronized long[] toArray() {
        long[] copy = new long[size];
        System.arraycopy(values, 0, copy, 0, size);
        return copy;
    }

    private void ensureCapacity(int minCapacity) {
        if (minCapacity <= values.length) {
            return;
        }
        if (minCapacity < 0 || minCapacity > MAX_ARRAY_SIZE) {
            throw new OutOfMemoryError("Required stack capacity exceeds maximum array size");
        }
        int doubled = values.length > MAX_ARRAY_SIZE / 2 ? MAX_ARRAY_SIZE : values.length * 2;
        int newCapacity = Math.max(minCapacity, doubled);
        resize(newCapacity);
    }

    private void shrinkIfNeeded() {
        if (values.length > DEFAULT_CAPACITY && size <= values.length / 4) {
            int newCapacity = Math.max(DEFAULT_CAPACITY, values.length / 2);
            resize(newCapacity);
        }
    }

    private void resize(int newCapacity) {
        long[] newValues = new long[newCapacity];
        long[] newMins = new long[newCapacity];
        System.arraycopy(values, 0, newValues, 0, size);
        System.arraycopy(mins, 0, newMins, 0, size);
        this.values = newValues;
        this.mins = newMins;
    }
}
