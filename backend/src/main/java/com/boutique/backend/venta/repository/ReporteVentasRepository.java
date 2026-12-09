package com.boutique.backend.venta.repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;

import com.boutique.backend.venta.dto.ReporteVentasResponse.*;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class ReporteVentasRepository {
    private final JdbcClient jdbc;

    public record Filtro(Long sucursal, Instant desde, Instant hasta, String metodo, String estado, String personal) {}

    // Una fila por factura: los detalles nunca multiplican los totales del reporte.
    private static final String BASE = """
        with ventas_filtradas as (
          select v.*, round(v.total * v.tipo_cambio_aplicado, 2) as total_nio,
            coalesce(nullif(u.username,''),u.nombre) as personal
          from venta v join usuario u on u.id=v.usuario_id
          where v.sucursal_id=:sucursal and v.fecha>=:desde and v.fecha<:hasta
            and (:metodo='' or v.metodo_pago=:metodo)
            and (:estado='' or v.estado=:estado)
            and lower(concat_ws(' ',u.username,u.nombre)) like :personal escape '!'
        )
        """;

    private JdbcClient.StatementSpec consulta(String sql, Filtro f) {
        return jdbc.sql(BASE + sql).param("sucursal",f.sucursal())
            .param("desde",Timestamp.from(f.desde())).param("hasta",Timestamp.from(f.hasta()))
            .param("metodo",f.metodo()).param("estado",f.estado()).param("personal",f.personal());
    }

    public Resumen resumen(Filtro f) {
        return consulta("""
            select count(*) filter (where estado='COMPLETADA') as completadas,
              coalesce(sum(total_nio) filter (where estado='COMPLETADA'),0) as vendido,
              coalesce(round(avg(total_nio) filter (where estado='COMPLETADA'),2),0) as promedio,
              count(*) filter (where estado='ANULADA') as anuladas,
              coalesce(sum(total_nio) filter (where estado='ANULADA'),0) as anulado,
              coalesce(sum(total_nio) filter (where estado='COMPLETADA' and metodo_pago='EFECTIVO'),0) as efectivo,
              coalesce(sum(total_nio) filter (where estado='COMPLETADA' and metodo_pago='TARJETA'),0) as tarjeta,
              coalesce(sum(total_nio) filter (where estado='COMPLETADA' and metodo_pago='TRANSFERENCIA'),0) as transferencia
            from ventas_filtradas
            """, f).query((rs,n)->new Resumen(rs.getLong("completadas"),rs.getBigDecimal("vendido"),
                rs.getBigDecimal("promedio"),rs.getLong("anuladas"),rs.getBigDecimal("anulado"),
                rs.getBigDecimal("efectivo"),rs.getBigDecimal("tarjeta"),rs.getBigDecimal("transferencia"))).single();
    }

    public List<Periodo> periodos(Filtro f, boolean mensual) {
        String unidad = mensual ? "month" : "day";
        return consulta("select date_trunc('"+unidad+"',fecha at time zone 'America/Managua')::date as periodo, "
            + "count(*) as ventas, sum(total_nio) as total from ventas_filtradas where estado='COMPLETADA' "
            + "group by periodo order by periodo", f)
            .query((rs,n)->new Periodo(rs.getDate("periodo").toLocalDate(),rs.getLong("ventas"),rs.getBigDecimal("total"))).list();
    }

    public List<Producto> productos(Filtro f) {
        return consulta("""
            select p.id,p.nombre,sum(d.cantidad) as unidades
            from ventas_filtradas v join detalle_venta d on d.venta_id=v.id
              join variante_producto vp on vp.id=d.variante_id join producto p on p.id=vp.producto_id
            where v.estado='COMPLETADA'
            group by p.id,p.nombre order by unidades desc,p.id asc limit 5
            """, f).query((rs,n)->new Producto(rs.getLong("id"),rs.getString("nombre"),rs.getLong("unidades"))).list();
    }

    public List<Fila> filas(Filtro f, int pagina, int tamano) {
        return consulta("""
            select v.id,v.numero_factura,v.fecha,c.nombre as cliente,v.personal,v.metodo_pago,v.estado,v.total_nio
            from ventas_filtradas v left join cliente c on c.id=v.cliente_id
            order by v.fecha desc,v.id desc limit :limite offset :desplazamiento
            """, f).param("limite",tamano).param("desplazamiento",(long)pagina*tamano)
            .query((rs,n)->new Fila(rs.getLong("id"),rs.getString("numero_factura"),rs.getTimestamp("fecha").toInstant(),
                rs.getString("cliente"),rs.getString("personal"),rs.getString("metodo_pago"),rs.getString("estado"),rs.getBigDecimal("total_nio"))).list();
    }
}
