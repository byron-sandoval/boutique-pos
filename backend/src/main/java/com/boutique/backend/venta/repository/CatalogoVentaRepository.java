package com.boutique.backend.venta.repository;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import com.boutique.backend.venta.dto.ArticuloCatalogoResponse;
import com.boutique.backend.venta.dto.ArticuloCatalogoResponse.Variante;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class CatalogoVentaRepository {
    private final JdbcClient jdbc;
    private static final String BASE = """
        from producto p
        where p.activo = true and (:categoria = 0 or p.categoria_id = :categoria)
          and (:seleccion = false or p.id in (:ids))
          and exists (select 1 from variante_producto v join inventario i on i.variante_id = v.id
            where v.producto_id = p.id and v.activo = true and i.stock > 0 and i.sucursal_id = :sucursal)
          and (:texto = ''
            or position(:texto in translate(lower(p.nombre), 'áéíóúüñ', 'aeiouun')) > 0
            or position(:texto in translate(lower(p.codigo), 'áéíóúüñ', 'aeiouun')) > 0
            or exists (select 1 from variante_producto v join inventario i on i.variante_id = v.id
              where v.producto_id = p.id and v.activo = true and i.stock > 0 and i.sucursal_id = :sucursal
                and (position(:texto in translate(lower(v.sku), 'áéíóúüñ', 'aeiouun')) > 0
                  or position(:texto in translate(lower(coalesce(v.codigo_barras,'')), 'áéíóúüñ', 'aeiouun')) > 0)))
        """;

    private JdbcClient.StatementSpec consulta(String sql, Long sucursal, Long categoria, String texto, List<Long> ids) {
        return jdbc.sql(sql).param("sucursal", sucursal).param("categoria", categoria == null ? 0 : categoria)
            .param("texto", texto).param("seleccion", !ids.isEmpty()).param("ids", ids.isEmpty() ? List.of(0L) : ids);
    }

    public Page<ArticuloCatalogoResponse> listar(Long sucursal, Long categoria, String texto, List<Long> ids, int pagina) {
        var pageable = PageRequest.of(pagina, 8);
        long total = consulta("select count(*) " + BASE, sucursal, categoria, texto, ids).query(Long.class).single();
        var productos = consulta("select p.id,p.categoria_id,p.codigo,p.nombre,p.marca,p.precio,p.imagen_url " + BASE
            + " order by p.id desc limit 8 offset :offset", sucursal, categoria, texto, ids)
            .param("offset", pageable.getOffset()).query((rs, n) -> new ArticuloCatalogoResponse(rs.getLong("id"),
                rs.getLong("categoria_id"), rs.getString("codigo"), rs.getString("nombre"), rs.getString("marca"),
                rs.getBigDecimal("precio"), rs.getString("imagen_url"), true, List.of())).list();
        if (productos.isEmpty()) return new PageImpl<>(productos, pageable, total);
        Map<Long, List<Variante>> variantes = jdbc.sql("""
            select v.id,v.producto_id,v.sku,v.talla,v.color,v.codigo_barras,i.stock
            from variante_producto v join inventario i on i.variante_id = v.id
            where i.sucursal_id = :sucursal and i.stock > 0 and v.activo = true and v.producto_id in (:productos)
            order by v.id desc
            """).param("sucursal", sucursal).param("productos", productos.stream().map(ArticuloCatalogoResponse::id).toList())
            .query((rs,n) -> new Variante(rs.getLong("id"), rs.getLong("producto_id"), rs.getString("sku"),
                rs.getString("talla"), rs.getString("color"), rs.getString("codigo_barras"), true, rs.getInt("stock")))
            .list().stream().collect(Collectors.groupingBy(Variante::productoId));
        return new PageImpl<>(productos.stream().map(p -> new ArticuloCatalogoResponse(p.id(), p.categoriaId(), p.codigo(),
            p.nombre(), p.marca(), p.precio(), p.imagenUrl(), p.activo(), variantes.getOrDefault(p.id(), List.of()))).toList(), pageable, total);
    }
}
