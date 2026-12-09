package com.boutique.backend.venta.repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import com.boutique.backend.venta.dto.ReporteGananciasResponse.*;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class ReporteGananciasRepository {
    private final JdbcClient jdbc;
    public record Filtro(Long sucursal, Instant desde, Instant hasta) {}

    private static final String BASE = """
        with base as (
          select v.id,v.numero_factura,v.fecha,coalesce(nullif(u.username,''),u.nombre) as personal,
            round((v.subtotal-v.descuento)*v.tipo_cambio_aplicado,2) as neto,v.tipo_cambio_aplicado as tasa,
            c.lineas=0 or c.lineas<>c.con_costo as pendiente,c.costo
          from venta v join usuario u on u.id=v.usuario_id
          left join lateral (
            select count(*) as lineas,count(d.costo_unitario_nio) as con_costo,
              sum(d.costo_unitario_nio*d.cantidad) as costo
            from detalle_venta d where d.venta_id=v.id
          ) c on true
          where v.sucursal_id=:sucursal and v.fecha>=:desde and v.fecha<:hasta and v.estado='COMPLETADA'
        ), calculadas as (
          select *,case when not pendiente then neto-costo end as ganancia from base
        )
        """;
    private JdbcClient.StatementSpec consulta(String sql,Filtro f) {
        return jdbc.sql(BASE+sql).param("sucursal",f.sucursal())
            .param("desde",Timestamp.from(f.desde())).param("hasta",Timestamp.from(f.hasta()));
    }
    public Resumen resumen(Filtro f) {
        return consulta("""
            select count(*) as ventas,count(*) filter(where pendiente) as pendientes,
              coalesce(sum(neto),0) as neto,coalesce(sum(neto) filter(where not pendiente),0) as neto_con_costo,
              case when count(*)>0 and count(*) filter(where not pendiente)=0 then null
                else coalesce(sum(costo) filter(where not pendiente),0) end as costo,
              case when count(*)>0 and count(*) filter(where not pendiente)=0 then null
                else coalesce(sum(ganancia),0) end as ganancia,
              case when sum(neto) filter(where not pendiente)>0
                then round(100*sum(ganancia)/sum(neto) filter(where not pendiente),2) end as margen
            from calculadas
            """,f).query((rs,n)->new Resumen(rs.getLong("ventas"),rs.getLong("pendientes"),rs.getBigDecimal("neto"),
                rs.getBigDecimal("neto_con_costo"),rs.getBigDecimal("costo"),rs.getBigDecimal("ganancia"),rs.getBigDecimal("margen"))).single();
    }
    public List<Periodo> periodos(Filtro f,boolean mensual) {
        String unidad=mensual?"month":"day";
        return consulta("select date_trunc('"+unidad+"',fecha at time zone 'America/Managua')::date as periodo, "
            +"count(*) as ventas,count(*) filter(where pendiente) as pendientes,sum(ganancia) as ganancia "
            +"from calculadas group by periodo order by periodo",f)
            .query((rs,n)->new Periodo(rs.getDate("periodo").toLocalDate(),rs.getLong("ventas"),rs.getLong("pendientes"),rs.getBigDecimal("ganancia"))).list();
    }
    public List<Fila> filas(Filtro f,int pagina,int tamano) {
        return consulta("""
            select id,numero_factura,fecha,personal,neto,case when not pendiente then costo end as costo,
              ganancia,case when not pendiente and neto>0 then round(100*ganancia/neto,2) end as margen,pendiente
            from calculadas order by fecha desc,id desc limit :limite offset :desplazamiento
            """,f).param("limite",tamano).param("desplazamiento",(long)pagina*tamano)
            .query((rs,n)->new Fila(rs.getLong("id"),rs.getString("numero_factura"),rs.getTimestamp("fecha").toInstant(),
                rs.getString("personal"),rs.getBigDecimal("neto"),rs.getBigDecimal("costo"),rs.getBigDecimal("ganancia"),
                rs.getBigDecimal("margen"),rs.getBoolean("pendiente"))).list();
    }

    public List<Producto> productos(Filtro f) {
        return consulta("""
            , lineas_producto as (
              select vp.producto_id,d.id,v.id as venta_id,v.neto,
                round(d.monto*v.tasa,2) as neto_linea,d.cantidad*d.costo_unitario_nio as costo_linea,
                row_number() over(partition by v.id order by d.id) as posicion,
                sum(round(d.monto*v.tasa,2)) over(partition by v.id) as neto_lineas
              from calculadas v join detalle_venta d on d.venta_id=v.id
                join variante_producto vp on vp.id=d.variante_id
              where not v.pendiente
            ), por_producto as (
              select producto_id,sum(neto_linea-costo_linea+
                case when posicion=1 then neto-neto_lineas else 0 end) as ganancia
              from lineas_producto group by producto_id
            )
            select p.id,p.nombre,r.ganancia from por_producto r join producto p on p.id=r.producto_id
            where r.ganancia>0 order by r.ganancia desc,p.id asc limit 10
            """,f).query((rs,n)->new Producto(rs.getLong("id"),rs.getString("nombre"),rs.getBigDecimal("ganancia"))).list();
    }
}
