package com.boutique.backend.venta.dto;

import java.math.BigDecimal;
import java.util.List;

import com.boutique.backend.venta.entity.MetodoPago;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record VentaRequest(
    @NotNull @Positive Long sesionCajaId,
    @Positive Long clienteId,
    @NotNull @Positive Long monedaId,
    @NotNull @Positive Long serieFacturaId,
    @NotNull MetodoPago metodoPago,
    @NotNull @DecimalMin("0.0001") @Digits(integer = 8, fraction = 4) BigDecimal tipoCambioAplicado,
    @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal importeRecibido,
    @NotEmpty @Size(max = 500) List<@NotNull @Valid DetalleVentaRequest> detalles,
    @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal totalEsperado,
    @Size(max = 80) String referenciaPago,
    @Valid PagoDolaresRequest pagoDolares
) {
    public VentaRequest(Long sesionCajaId, Long clienteId, Long monedaId, Long serieFacturaId,
        MetodoPago metodoPago, BigDecimal tipoCambioAplicado, BigDecimal importeRecibido,
        List<DetalleVentaRequest> detalles, BigDecimal totalEsperado, String referenciaPago) {
        this(sesionCajaId, clienteId, monedaId, serieFacturaId, metodoPago, tipoCambioAplicado, importeRecibido,
            detalles, totalEsperado, referenciaPago, null);
    }
    public VentaRequest(Long sesionCajaId, Long clienteId, Long monedaId, Long serieFacturaId,
        MetodoPago metodoPago, BigDecimal tipoCambioAplicado, BigDecimal importeRecibido,
        List<DetalleVentaRequest> detalles, BigDecimal totalEsperado) {
        this(sesionCajaId, clienteId, monedaId, serieFacturaId, metodoPago, tipoCambioAplicado, importeRecibido,
            detalles, totalEsperado, null);
    }
    public VentaRequest(Long sesionCajaId, Long clienteId, Long monedaId, Long serieFacturaId,
        MetodoPago metodoPago, BigDecimal tipoCambioAplicado, BigDecimal importeRecibido,
        List<DetalleVentaRequest> detalles) {
        this(sesionCajaId, clienteId, monedaId, serieFacturaId, metodoPago, tipoCambioAplicado, importeRecibido,
            detalles, null);
    }
}
