package com.boutique.backend.inventario.repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Map;

import com.boutique.backend.inventario.dto.KardexResponse.Movimiento;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class KardexRepository {
    private final JdbcClient jdbc;

    private static final String ORIGEN = """
        from movimiento_inventario m join inventario i on i.id=m.inventario_id
        join variante_producto v on v.id=i.variante_id join producto p on p.id=v.producto_id
        left join usuario u on u.id=m.usuario_id
        where i.sucursal_id=:sucursal and m.fecha>=:desde and m.fecha<:hasta
          and (:tipo='' or m.tipo=:tipo)
          and lower(concat_ws(' ',p.nombre,v.sku,v.talla,v.color)) like :busqueda escape '!'
        """;

    public Map<String, Object> totales(Long sucursal, Instant desde, Instant hasta, String tipo, String busqueda) {
        return jdbc.sql("select count(*) as cantidad, coalesce(sum(m.entrada),0) as entradas, coalesce(sum(m.salida),0) as salidas " + ORIGEN)
            .param("sucursal",sucursal).param("desde",Timestamp.from(desde)).param("hasta",Timestamp.from(hasta))
            .param("tipo",tipo).param("busqueda",busqueda).query().singleRow();
    }

    public List<Movimiento> movimientos(Long sucursal, Instant desde, Instant hasta, String tipo, String busqueda, int pagina, int tamano) {
        return jdbc.sql("""
            select m.id,m.fecha,p.nombre as producto,v.sku,v.talla,v.color,m.tipo,m.entrada,m.salida,m.saldo,
              m.documento_id,m.documento_ref,coalesce(nullif(u.username,''),u.nombre) as personal
            """ + ORIGEN + " order by m.fecha desc,m.id desc limit :limite offset :desplazamiento")
            .param("sucursal",sucursal).param("desde",Timestamp.from(desde)).param("hasta",Timestamp.from(hasta))
            .param("tipo",tipo).param("busqueda",busqueda).param("limite",tamano).param("desplazamiento",(long)pagina*tamano)
            .query((rs, n) -> new Movimiento(rs.getLong("id"),rs.getTimestamp("fecha").toInstant(),
                rs.getString("producto"),rs.getString("sku"),rs.getString("talla"),rs.getString("color"),
                rs.getString("tipo"),rs.getLong("entrada"),rs.getLong("salida"),rs.getLong("saldo"),
                rs.getObject("documento_id",Long.class),rs.getString("documento_ref"),rs.getString("personal"))).list();
    }

    public Instant registradoDesde(Long sucursal) {
        return jdbc.sql("select min(m.fecha) from movimiento_inventario m join inventario i on i.id=m.inventario_id where i.sucursal_id=:sucursal")
            .param("sucursal",sucursal).query((rs,n)->rs.getTimestamp(1)==null?null:rs.getTimestamp(1).toInstant()).single();
    }
}
