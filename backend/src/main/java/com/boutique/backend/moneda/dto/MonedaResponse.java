package com.boutique.backend.moneda.dto;

import java.math.BigDecimal;

public record MonedaResponse(Long id, String codigo, String nombre, String simbolo, Boolean activo, BigDecimal tipoCambio) {
}
