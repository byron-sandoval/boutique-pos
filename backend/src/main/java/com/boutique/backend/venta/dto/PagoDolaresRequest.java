package com.boutique.backend.venta.dto;

import java.math.BigDecimal;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;

public record PagoDolaresRequest(
    @NotNull @DecimalMin("0.01") @Digits(integer = 10, fraction = 2) BigDecimal importeRecibido,
    @NotNull @DecimalMin("0.0001") @Digits(integer = 8, fraction = 4) BigDecimal tipoCambioEsperado) {
}
