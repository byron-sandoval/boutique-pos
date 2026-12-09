package com.boutique.backend.caja.service;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.Map;
import java.util.stream.Collectors;
import com.boutique.backend.caja.entity.SesionCaja;
import com.boutique.backend.venta.repository.VentaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SaldosCajaService {
    private final VentaRepository ventas;

    public Map<Long, SaldosEfectivo> obtener(Collection<Long> cajaIds) {
        if (cajaIds.isEmpty()) return Map.of();
        return ventas.saldosDolares(cajaIds).stream().collect(Collectors.toMap(
            VentaRepository.SaldoDolares::getCajaId,
            saldo -> new SaldosEfectivo(saldo.getDolares(), saldo.getEquivalenteCordobas())));
    }

    public SaldosEfectivo obtener(Long cajaId) {
        return obtener(java.util.List.of(cajaId)).getOrDefault(cajaId, SaldosEfectivo.CERO);
    }

    public static BigDecimal cordobas(SesionCaja caja, SaldosEfectivo saldos) {
        return caja.getEfectivoInicial().add(caja.getTotalEfectivo()).subtract(saldos.equivalenteCordobas());
    }
}
