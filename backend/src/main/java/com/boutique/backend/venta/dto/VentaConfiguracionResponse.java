package com.boutique.backend.venta.dto;

import java.math.BigDecimal;

public record VentaConfiguracionResponse(Long sucursalId, Long monedaId, BigDecimal porcentajeIva, Emisor emisor) {
    public record Emisor(String nombre, String ruc, String logoUrl, String direccion, String telefono, String eslogan) {
    }
}
