package com.boutique.backend.venta.dto;

import java.math.BigDecimal;

public record VentaConfiguracionResponse(Long sucursalId, Long monedaId, BigDecimal porcentajeIva, Emisor emisor, BigDecimal tipoCambioDolar
) {
    public record Emisor(String nombre, String ruc, String logoUrl, String direccion, String telefono, String eslogan) {
    }
    public VentaConfiguracionResponse(Long sucursalId, Long monedaId, BigDecimal porcentajeIva, Emisor emisor) {
        this(sucursalId, monedaId, porcentajeIva, emisor, null);
    }
}
