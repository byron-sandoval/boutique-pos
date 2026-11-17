package com.boutique.backend.venta.repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import com.boutique.backend.venta.entity.DetalleVenta;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface DetalleVentaRepository extends JpaRepository<DetalleVenta, Long> {
    @EntityGraph(attributePaths = {"variante.producto"})
    List<DetalleVenta> findByVentaIdOrderByIdAsc(Long ventaId);

    interface ProductoResumen {
        Long getId();
        String getNombre();
        String getImagenUrl();
        Long getUnidades();
        BigDecimal getImporte();
    }

    interface CategoriaResumen {
        Long getId();
        String getNombre();
        BigDecimal getImporte();
    }

    String VENTAS_DEL_PERIODO = """
        where v.sucursal.id = :sucursalId
          and (:usuarioId is null or v.usuario.id = :usuarioId)
          and v.estado = com.boutique.backend.venta.entity.EstadoVenta.COMPLETADA
          and v.fecha >= :desde and v.fecha < :hasta
        """;

    @Query("""
        select p.id as id, p.nombre as nombre, p.imagenUrl as imagenUrl, sum(d.cantidad) as unidades,
          sum(d.monto * v.tipoCambioAplicado) as importe
        from DetalleVenta d join d.venta v join d.variante.producto p
        """ + VENTAS_DEL_PERIODO + """
        group by p.id, p.nombre, p.imagenUrl
        order by sum(d.cantidad) desc, sum(d.monto * v.tipoCambioAplicado) desc, p.id asc
        """)
    List<ProductoResumen> productosParaResumen(Long sucursalId, Long usuarioId, Instant desde, Instant hasta, Pageable pageable);

    @Query("""
        select c.id as id, c.nombre as nombre, sum(d.monto * v.tipoCambioAplicado) as importe
        from DetalleVenta d join d.venta v join d.variante.producto.categoria c
        """ + VENTAS_DEL_PERIODO + """
        group by c.id, c.nombre
        order by sum(d.monto * v.tipoCambioAplicado) desc, c.id asc
        """)
    List<CategoriaResumen> categoriasParaResumen(Long sucursalId, Long usuarioId, Instant desde, Instant hasta);
}
