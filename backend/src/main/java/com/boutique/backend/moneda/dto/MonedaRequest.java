package com.boutique.backend.moneda.dto;

import java.math.BigDecimal;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record MonedaRequest(
    @NotBlank @Pattern(regexp = "[A-Za-z]{3}", message = "debe tener exactamente tres letras") String codigo,
    @NotBlank @Size(max = 50) String nombre,
    @NotBlank @Size(max = 5) String simbolo,
    @NotNull Boolean activo,
    @NotNull @DecimalMin("0.0001") @Digits(integer = 8, fraction = 4) BigDecimal tipoCambio
) {
}
