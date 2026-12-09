package com.boutique.backend.venta.mapper;

import java.util.List;

import com.boutique.backend.security.NombreUsuario;
import com.boutique.backend.venta.dto.DetalleVentaResponse;
import com.boutique.backend.venta.dto.VentaResponse;
import com.boutique.backend.venta.dto.PagoDolaresResponse;
import com.boutique.backend.venta.dto.VentaResumenResponse;
import com.boutique.backend.venta.entity.Venta;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

@Component
public class VentaMapper {

    public VentaResumenResponse toResumen(Venta venta) {
        var autor = venta.getUsuario();
        String nombre = NombreUsuario.delAutor(autor);
        return new VentaResumenResponse(venta.getId(), venta.getSucursal().getId(), venta.getUsuario().getId(),
            venta.getCliente() == null ? null : venta.getCliente().getId(), venta.getMoneda().getId(),
            venta.getSerieFactura().getId(), venta.getSesionCaja().getId(), venta.getNoFactura(), venta.getNumeroFactura(),
            venta.getFecha(), venta.getSubtotal(), venta.getDescuento(), venta.getIva(), venta.getTotal(),
            venta.getMetodoPago(), venta.getTipoCambioAplicado(), venta.getImporteRecibido(), venta.getCambio(),
            venta.getEstado(), venta.getMotivoAnulacion(), venta.getAnuladaEn(),
            venta.getAnuladaPor() == null ? null : venta.getAnuladaPor().getId(),
            venta.getCliente() == null ? null : venta.getCliente().getNombre(), venta.getMoneda().getCodigo(),
            StringUtils.hasText(nombre) ? nombre : autor.getNombre(), venta.getReferenciaPago(),
            venta.getEfectivoUsdRecibido() == null ? null : new PagoDolaresResponse(
                venta.getEfectivoUsdRecibido(), venta.getTipoCambioEfectivoUsd(), venta.getImporteRecibido()));
    }

    public VentaResponse toResponse(Venta venta, List<DetalleVentaResponse> detalles) {
        VentaResumenResponse r = toResumen(venta);
        return new VentaResponse(r.id(), r.sucursalId(), r.usuarioId(), r.clienteId(), r.monedaId(), r.serieFacturaId(),
            r.sesionCajaId(), r.noFactura(), r.numeroFactura(), r.fecha(), r.subtotal(), r.descuento(), r.iva(), r.total(),
            r.metodoPago(), r.tipoCambioAplicado(), r.importeRecibido(), r.cambio(), r.estado(), r.motivoAnulacion(),
            r.anuladaEn(), r.anuladaPorId(), detalles, r.clienteNombre(), r.codigoMoneda(), r.registradoPor(), r.referenciaPago(), r.pagoDolares());
    }
}
