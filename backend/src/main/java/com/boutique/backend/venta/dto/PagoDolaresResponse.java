package com.boutique.backend.venta.dto;

import java.math.BigDecimal;

public record PagoDolaresResponse(BigDecimal importeRecibido, BigDecimal tipoCambio, BigDecimal equivalenteCordobas) {
}
