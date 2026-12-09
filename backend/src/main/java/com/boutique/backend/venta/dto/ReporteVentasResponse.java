package com.boutique.backend.venta.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record ReporteVentasResponse(String sucursal, LocalDate desde, LocalDate hasta,
    Resumen resumen, List<Periodo> periodos, List<Producto> productos, List<Fila> content, Pagina page) {
    public record Resumen(long completadas, BigDecimal totalVendido, BigDecimal promedioVenta,
        long anuladas, BigDecimal totalAnulado, BigDecimal efectivo, BigDecimal tarjeta, BigDecimal transferencia) {}
    public record Periodo(LocalDate fecha, long ventas, BigDecimal total) {}
    public record Producto(Long id, String nombre, long unidades) {}
    public record Fila(Long id, String numeroFactura, Instant fecha, String cliente, String personal,
        String metodoPago, String estado, BigDecimal total) {}
    public record Pagina(int number, int totalPages, long totalElements) {}
}
