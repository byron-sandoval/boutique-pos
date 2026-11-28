package com.boutique.backend.caja.service;

import java.math.BigDecimal;

public record SaldosEfectivo(BigDecimal dolares, BigDecimal equivalenteCordobas) {
    public static final SaldosEfectivo CERO = new SaldosEfectivo(new BigDecimal("0.00"), new BigDecimal("0.00"));
}
