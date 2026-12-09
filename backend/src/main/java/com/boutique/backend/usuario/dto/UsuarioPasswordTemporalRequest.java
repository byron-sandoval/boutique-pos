package com.boutique.backend.usuario.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UsuarioPasswordTemporalRequest(
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @NotBlank @Size(min = 8, max = 128) String password
) {
    @Override
    public String toString() {
        return "UsuarioPasswordTemporalRequest[datos reservados]";
    }
}
