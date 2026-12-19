package com.clinware.stack;

import com.fasterxml.jackson.core.JsonProcessingException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;
import org.jboss.logging.Logger;

import java.util.Map;

/** Converts uncaught exceptions into the JSON error shape described in the README. */
@Provider
public class GlobalExceptionMapper implements ExceptionMapper<Exception> {

    private static final Logger LOG = Logger.getLogger(GlobalExceptionMapper.class);

    @Override
    public Response toResponse(Exception e) {
        if (e instanceof JsonProcessingException) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .type(MediaType.APPLICATION_JSON)
                    .entity(Map.of("error", "INVALID_VALUE", "message", "Request body must be valid JSON"))
                    .build();
        }
        if (e instanceof WebApplicationException wae) {
            Response original = wae.getResponse();
            int status = original.getStatus();
            if (status == Response.Status.BAD_REQUEST.getStatusCode()) {
                return Response.status(status)
                        .type(MediaType.APPLICATION_JSON)
                        .entity(Map.of("error", "INVALID_VALUE", "message", wae.getMessage() != null ? wae.getMessage() : "Invalid request"))
                        .build();
            }
            return Response.status(status)
                    .type(MediaType.APPLICATION_JSON)
                    .entity(Map.of("error", "HTTP_" + status, "message", wae.getMessage() != null ? wae.getMessage() : "Request failed"))
                    .build();
        }
        LOG.error("Request failed", e);
        return Response.serverError()
                .type(MediaType.APPLICATION_JSON)
                .entity(Map.of("error", "INTERNAL_ERROR", "message", "Something went wrong"))
                .build();
    }
}
