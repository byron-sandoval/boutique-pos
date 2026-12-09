package com.boutique.backend.venta.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import com.boutique.backend.venta.entity.EstadoVenta;
import com.boutique.backend.venta.entity.MetodoPago;

public record VentaResponse(Long id, Long sucursalId, Long usuarioId, Long clienteId, Long monedaId,
    Long serieFacturaId, Long sesionCajaId, Long noFactura, String numeroFactura, Instant fecha,
    BigDecimal subtotal, BigDecimal descuento, BigDecimal iva, BigDecimal total, MetodoPago metodoPago,
    BigDecimal tipoCambioAplicado, BigDecimal importeRecibido, BigDecimal cambio, EstadoVenta estado,
    String motivoAnulacion, Instant anuladaEn, Long anuladaPorId, List<DetalleVentaResponse> detalles,
    String clienteNombre, String codigoMoneda, String registradoPor, String referenciaPago, PagoDolaresResponse pagoDolares
) {
    public VentaResponse(Long id, Long sucursalId, Long usuarioId, Long clienteId, Long monedaId,
    Long serieFacturaId, Long sesionCajaId, Long noFactura, String numeroFactura, Instant fecha,
    BigDecimal subtotal, BigDecimal descuento, BigDecimal iva, BigDecimal total, MetodoPago metodoPago,
    BigDecimal tipoCambioAplicado, BigDecimal importeRecibido, BigDecimal cambio, EstadoVenta estado,
    String motivoAnulacion, Instant anuladaEn, Long anuladaPorId, List<DetalleVentaResponse> detalles,
    String clienteNombre, String codigoMoneda, String registradoPor) {
        this(id, sucursalId, usuarioId, clienteId, monedaId, serieFacturaId, sesionCajaId, noFactura, numeroFactura, fecha, subtotal, descuento, iva, total, metodoPago, tipoCambioAplicado, importeRecibido, cambio, estado, motivoAnulacion, anuladaEn, anuladaPorId, detalles, clienteNombre, codigoMoneda, registradoPor, null);
    }
    public VentaResponse(Long id, Long sucursalId, Long usuarioId, Long clienteId, Long monedaId,
    Long serieFacturaId, Long sesionCajaId, Long noFactura, String numeroFactura, Instant fecha,
    BigDecimal subtotal, BigDecimal descuento, BigDecimal iva, BigDecimal total, MetodoPago metodoPago,
    BigDecimal tipoCambioAplicado, BigDecimal importeRecibido, BigDecimal cambio, EstadoVenta estado,
    String motivoAnulacion, Instant anuladaEn, Long anuladaPorId, List<DetalleVentaResponse> detalles,
    String clienteNombre, String codigoMoneda, String registradoPor, String referenciaPago) {
        this(id, sucursalId, usuarioId, clienteId, monedaId, serieFacturaId, sesionCajaId, noFactura, numeroFactura, fecha, subtotal, descuento, iva, total, metodoPago, tipoCambioAplicado, importeRecibido, cambio, estado, motivoAnulacion, anuladaEn, anuladaPorId, detalles, clienteNombre, codigoMoneda, registradoPor, referenciaPago, null);
    }
}
