package com.clinware.stack;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.inject.Inject;
import jakarta.inject.Singleton;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

/**
 * REST API for the stack. Implements the full contract defined in the README.
 */
@Singleton
@Path("/api/stack")
@Produces(MediaType.APPLICATION_JSON)
public class StackResource {

    private final MinStack stack = new MinStack();

    @Inject
    ObjectMapper objectMapper;

    @GET
    public StackState state() {
        return StackState.of(stack);
    }

    @POST
    @Path("/push")
    public Response push(String rawBody) {
        if (rawBody == null || rawBody.isBlank()) {
            return invalidValue("Request body is required");
        }

        final JsonNode root;
        try {
            root = objectMapper.readTree(rawBody);
        } catch (JsonProcessingException e) {
            return invalidValue("Request body must be valid JSON");
        }

        if (root == null || !root.isObject()) {
            return invalidValue("Request body must be a JSON object");
        }

        JsonNode valueNode = root.get("value");
        if (valueNode == null || valueNode.isNull()) {
            return invalidValue("Field 'value' is required");
        }
        if (!valueNode.isTextual()) {
            return invalidValue("Field 'value' must be a JSON string");
        }

        final long parsed;
        try {
            parsed = parseCanonicalLong(valueNode.asText());
        } catch (IllegalArgumentException e) {
            return invalidValue(e.getMessage());
        }

        StackState snapshot;
        synchronized (stack) {
            stack.push(parsed);
            snapshot = StackState.of(stack);
        }
        return Response.ok(snapshot).build();
    }

    @POST
    @Path("/pop")
    public Response pop() {
        synchronized (stack) {
            if (stack.isEmpty()) {
                return stackEmpty("Cannot pop: the stack is empty");
            }
            long popped = stack.pop();
            StackState state = StackState.of(stack);
            return Response.ok(new PopResponse(Long.toString(popped), state)).build();
        }
    }

    @GET
    @Path("/peek")
    public Response peek() {
        synchronized (stack) {
            if (stack.isEmpty()) {
                return stackEmpty("Cannot peek: the stack is empty");
            }
            return Response.ok(new ValueResponse(Long.toString(stack.peek()))).build();
        }
    }

    @GET
    @Path("/min")
    public Response min() {
        synchronized (stack) {
            if (stack.isEmpty()) {
                return stackEmpty("Cannot get min: the stack is empty");
            }
            return Response.ok(new ValueResponse(Long.toString(stack.min()))).build();
        }
    }

    @DELETE
    public StackState clear() {
        synchronized (stack) {
            stack.clear();
            return StackState.of(stack);
        }
    }

    static long parseCanonicalLong(String s) {
        if (s == null || s.isEmpty()) {
            throw new IllegalArgumentException("Value must be a non-empty string");
        }
        if ("0".equals(s)) {
            return 0L;
        }
        int idx = 0;
        if (s.charAt(0) == '-') {
            idx = 1;
            if (s.length() == 1) {
                throw new IllegalArgumentException("Value '-' is not a valid integer");
            }
        }
        char firstDigit = s.charAt(idx);
        if (firstDigit < '1' || firstDigit > '9') {
            throw new IllegalArgumentException("Value must be a canonical integer without leading zeros or '+'");
        }
        for (int i = idx + 1; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c < '0' || c > '9') {
                throw new IllegalArgumentException("Value must contain only decimal digits");
            }
        }
        try {
            return Long.parseLong(s);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Value is outside the signed 64-bit integer range");
        }
    }

    private static Response invalidValue(String message) {
        return Response.status(Response.Status.BAD_REQUEST)
                .entity(new ErrorResponse("INVALID_VALUE", message))
                .build();
    }

    private static Response stackEmpty(String message) {
        return Response.status(Response.Status.CONFLICT)
                .entity(new ErrorResponse("STACK_EMPTY", message))
                .build();
    }

    public record ErrorResponse(String error, String message) {
    }

    public record ValueResponse(String value) {
    }

    public record PopResponse(String popped, StackState state) {
    }
}
