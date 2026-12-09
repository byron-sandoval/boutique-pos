package com.boutique.backend.venta.mapper;

import com.boutique.backend.venta.dto.DetalleVentaResponse;
import com.boutique.backend.venta.entity.DetalleVenta;
import org.springframework.stereotype.Component;

@Component
public class DetalleVentaMapper {
    public DetalleVentaResponse toResponse(DetalleVenta detalle) {
        var variante = detalle.getVariante();
        return new DetalleVentaResponse(detalle.getId(), variante.getId(), detalle.getCantidad(),
            detalle.getPrecioUnitario(), detalle.getDescuento(), detalle.getMonto(),
            variante.getProducto() == null ? null : variante.getProducto().getNombre(), variante.getSku(),
            variante.getTalla(), variante.getColor());
    }
}
