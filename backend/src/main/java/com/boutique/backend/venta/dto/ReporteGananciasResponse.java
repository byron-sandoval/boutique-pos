package com.boutique.backend.venta.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record ReporteGananciasResponse(String sucursal, LocalDate desde, LocalDate hasta,
    Resumen resumen, List<Periodo> periodos, List<Producto> productos, List<Fila> content, Pagina page) {
    public record Resumen(long ventas, long pendientes, BigDecimal ventasNetas, BigDecimal ventasNetasConCosto,
        BigDecimal costoVentas, BigDecimal gananciaBruta, BigDecimal margen) {}
    public record Periodo(LocalDate fecha, long ventas, long pendientes, BigDecimal gananciaBruta) {}
    public record Producto(Long id, String producto, BigDecimal gananciaBruta) {}
    public record Fila(Long id, String numeroFactura, Instant fecha, String personal, BigDecimal ventasNetas,
        BigDecimal costoVentas, BigDecimal gananciaBruta, BigDecimal margen, boolean pendiente) {}
    public record Pagina(int number, int totalPages, long totalElements) {}
}
