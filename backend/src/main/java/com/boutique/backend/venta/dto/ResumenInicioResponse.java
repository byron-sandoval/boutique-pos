package com.boutique.backend.venta.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import com.boutique.backend.venta.entity.EstadoVenta;
import com.boutique.backend.venta.entity.MetodoPago;

public record ResumenInicioResponse(LocalDate hoy, BigDecimal ventasDia, BigDecimal ventasMes, long facturasDia,
    long clientesActivos, Series series, List<Reciente> recientes, List<Producto> productos, List<Categoria> categorias) {

    public record Series(List<BigDecimal> dia, List<BigDecimal> semana, List<BigDecimal> mes) {}

    public record Reciente(Long id, String numeroFactura, String cliente, Instant fecha,
        MetodoPago metodoPago, EstadoVenta estado, BigDecimal total, String registradoPor) {}

    public record Producto(Long id, String nombre, String imagenUrl, Long unidades, BigDecimal importe) {}

    public record Categoria(Long id, String nombre, BigDecimal importe) {}
}
