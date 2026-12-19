package com.clinware.stack;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MinStackTest {

    @Test
    void pushPopIsLastInFirstOut() {
        MinStack s = new MinStack();
        s.push(1);
        s.push(2);
        s.push(3);
        assertEquals(3, s.pop());
        assertEquals(2, s.pop());
        assertEquals(1, s.pop());
        assertTrue(s.isEmpty());
        assertEquals(0, s.size());
    }

    @Test
    void peekDoesNotRemove() {
        MinStack s = new MinStack();
        s.push(10);
        assertEquals(10, s.peek());
        assertEquals(1, s.size());
        assertFalse(s.isEmpty());
    }

    @Test
    void minTracksSmallestValueWithDuplicates() {
        MinStack s = new MinStack();
        s.push(5);
        s.push(2);
        s.push(2);
        s.push(8);
        assertEquals(2, s.min());
        assertEquals(8, s.pop());
        assertEquals(2, s.min());
        assertEquals(2, s.pop());
        assertEquals(2, s.min());
        assertEquals(2, s.pop());
        assertEquals(5, s.min());
    }

    @Test
    void handlesSigned64BitExtremesWithoutOverflow() {
        MinStack s = new MinStack();
        s.push(Long.MAX_VALUE);
        assertEquals(Long.MAX_VALUE, s.min());
        assertEquals(Long.MAX_VALUE, s.peek());

        s.push(0L);
        assertEquals(0L, s.min());

        s.push(Long.MIN_VALUE);
        assertEquals(Long.MIN_VALUE, s.min());
        assertEquals(Long.MIN_VALUE, s.peek());

        assertEquals(Long.MIN_VALUE, s.pop());
        assertEquals(0L, s.min());
        assertEquals(0L, s.pop());
        assertEquals(Long.MAX_VALUE, s.min());
        assertEquals(Long.MAX_VALUE, s.pop());
        assertTrue(s.isEmpty());
    }

    @Test
    void growsAndShrinksDynamically() {
        MinStack s = new MinStack();
        int count = 1000;
        long[] expected = new long[count];
        for (int i = 0; i < count; i++) {
            long v = count - i;
            s.push(v);
            expected[i] = v;
        }
        assertEquals(count, s.size());
        assertEquals(1L, s.min());
        assertEquals(1L, s.peek());
        assertArrayEquals(expected, s.toArray());

        for (int i = count - 1; i >= 10; i--) {
            assertEquals(expected[i], s.pop());
        }
        assertEquals(10, s.size());
        assertEquals(991L, s.peek());
        assertEquals(991L, s.min());

        s.clear();
        assertTrue(s.isEmpty());
        assertEquals(0, s.size());
        assertArrayEquals(new long[0], s.toArray());
    }

    @Test
    void throwsOnEmptyOperations() {
        MinStack s = new MinStack();
        assertThrows(IllegalStateException.class, s::pop);
        assertThrows(IllegalStateException.class, s::peek);
        assertThrows(IllegalStateException.class, s::min);
    }
}
