package com.boutique.backend.venta.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import com.boutique.backend.cliente.repository.ClienteRepository;
import com.boutique.backend.security.NombreUsuario;
import com.boutique.backend.shared.exception.ConflictoException;
import com.boutique.backend.venta.dto.ResumenInicioResponse;
import com.boutique.backend.venta.entity.EstadoVenta;
import com.boutique.backend.venta.entity.Venta;
import com.boutique.backend.venta.repository.DetalleVentaRepository;
import com.boutique.backend.venta.repository.VentaRepository;
import org.springframework.data.domain.PageRequest;

final class ResumenInicio {
    private static final ZoneId ZONA = ZoneId.of("America/Managua");

    private ResumenInicio() {}

    static ResumenInicioResponse consultar(VentaRepository ventas, DetalleVentaRepository detalles,
        ClienteRepository clientes, Long sucursalId, Long usuarioId, LocalDate desde, LocalDate hasta, EstadoVenta estado) {
        if (desde.isAfter(hasta)) throw new ConflictoException("La fecha inicial debe ser anterior o igual a la final.");

        LocalDate hoy = LocalDate.now(ZONA);
        LocalDate inicioMes = hoy.withDayOfMonth(1);
        LocalDate inicioSemana = hoy.minusDays(6);
        LocalDate inicio = inicioMes.isBefore(inicioSemana) ? inicioMes : inicioSemana;
        Instant fin = instante(hoy.plusDays(1));
        var porHora = ceros(6);
        var porDia = ceros(7);
        var porSemana = ceros(5);
        long facturasDia = 0;

        for (Venta venta : ventas.completadasParaResumen(sucursalId, usuarioId, instante(inicio), fin)) {
            var momento = venta.getFecha().atZone(ZONA);
            LocalDate fecha = momento.toLocalDate();
            BigDecimal monto = totalNio(venta);
            if (fecha.equals(hoy)) {
                sumar(porHora, momento.getHour() / 4, monto);
                facturasDia++;
            }
            if (!fecha.isBefore(inicioSemana)) sumar(porDia, (int) ChronoUnit.DAYS.between(inicioSemana, fecha), monto);
            if (!fecha.isBefore(inicioMes)) sumar(porSemana, (fecha.getDayOfMonth() - 1) / 7, monto);
        }

        var recientes = ventas.recientesParaResumen(sucursalId, usuarioId, instante(desde), instante(hasta.plusDays(1)),
            estado, PageRequest.of(0, 8)).stream().map(venta -> new ResumenInicioResponse.Reciente(
                venta.getId(), venta.getNumeroFactura(), venta.getCliente() == null ? null : venta.getCliente().getNombre(),
                venta.getFecha(), venta.getMetodoPago(), venta.getEstado(), totalNio(venta),
                NombreUsuario.delAutor(venta.getUsuario()))).toList();
        var productos = detalles.productosParaResumen(sucursalId, usuarioId, instante(inicioMes), fin, PageRequest.of(0, 3))
            .stream().map(p -> new ResumenInicioResponse.Producto(p.getId(), p.getNombre(), p.getImagenUrl(), p.getUnidades(), p.getImporte())).toList();
        var categorias = detalles.categoriasParaResumen(sucursalId, usuarioId, instante(inicioMes), fin)
            .stream().map(c -> new ResumenInicioResponse.Categoria(c.getId(), c.getNombre(), c.getImporte())).toList();

        return new ResumenInicioResponse(hoy, total(porHora), total(porSemana), facturasDia, clientes.countByActivoTrue(),
            new ResumenInicioResponse.Series(porHora, porDia, porSemana), recientes, productos, categorias);
    }

    private static Instant instante(LocalDate fecha) {
        return fecha.atStartOfDay(ZONA).toInstant();
    }

    private static List<BigDecimal> ceros(int cantidad) {
        return new ArrayList<>(Collections.nCopies(cantidad, BigDecimal.ZERO));
    }

    private static void sumar(List<BigDecimal> valores, int indice, BigDecimal monto) {
        valores.set(indice, valores.get(indice).add(monto));
    }

    private static BigDecimal total(List<BigDecimal> valores) {
        return valores.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private static BigDecimal totalNio(Venta venta) {
        return venta.getTotal().multiply(venta.getTipoCambioAplicado()).setScale(2, RoundingMode.HALF_UP);
    }
}
