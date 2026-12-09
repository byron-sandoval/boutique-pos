package com.boutique.backend.inventario.dto;

import java.time.Instant;
import java.util.List;

public record KardexResponse(List<Movimiento> content, Pagina page, Resumen resumen,
    String sucursal, Instant registradoDesde) {
    public record Pagina(int number, int totalPages, long totalElements) {}
    public record Resumen(long entradas, long salidas) {}
    public record Movimiento(long id, Instant fecha, String producto, String sku, String talla,
        String color, String tipo, long entrada, long salida, long saldo, Long documentoId,
        String documentoRef, String personal) {}
}
