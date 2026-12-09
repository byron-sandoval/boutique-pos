package com.boutique.backend.venta.dto;

import java.math.BigDecimal;
import java.util.List;

public record ArticuloCatalogoResponse(Long id, Long categoriaId, String codigo, String nombre,
    String marca, BigDecimal precio, String imagenUrl, boolean activo, List<Variante> variantes) {
    public record Variante(Long id, Long productoId, String sku, String talla, String color,
        String codigoBarras, boolean activo, int stock) {}
}
