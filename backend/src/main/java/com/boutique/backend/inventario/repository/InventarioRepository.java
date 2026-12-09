package com.boutique.backend.inventario.repository;

import java.util.Optional;

import com.boutique.backend.inventario.entity.Inventario;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface InventarioRepository extends JpaRepository<Inventario, Long> {

    @Query(value = "select set_config('boutique.kardex_tipo', :tipo, true) || set_config('boutique.kardex_usuario', cast(:usuarioId as text), true)", nativeQuery = true)
    String contextoKardex(@Param("tipo") String tipo, @Param("usuarioId") Long usuarioId);

    @Modifying(flushAutomatically = true)
    @Query(value = """
        update movimiento_inventario set documento_id = :documentoId, documento_ref = :referencia
        where transaccion_id = txid_current() and documento_id is null
          and tipo = current_setting('boutique.kardex_tipo', true)
        """, nativeQuery = true)
    int documentarKardex(@Param("documentoId") Long documentoId, @Param("referencia") String referencia);

    @Override
    @EntityGraph(attributePaths = {"variante.producto", "sucursal"})
    Page<Inventario> findAll(Pageable pageable);

    boolean existsByVarianteIdAndSucursalId(Long varianteId, Long sucursalId);

    @EntityGraph(attributePaths = {"variante.producto", "sucursal"})
    Page<Inventario> findBySucursalId(Long sucursalId, Pageable pageable);

    @EntityGraph(attributePaths = {"variante.producto", "sucursal"})
    Page<Inventario> findByVarianteId(Long varianteId, Pageable pageable);

    @EntityGraph(attributePaths = {"variante.producto", "sucursal"})
    Page<Inventario> findBySucursalIdAndVarianteId(Long sucursalId, Long varianteId, Pageable pageable);

    @EntityGraph(attributePaths = {"variante.producto", "sucursal"})
    @Query("""
        select i from Inventario i
        where i.stock <= i.stockMinimo
          and i.variante.activo = true
          and i.variante.producto.activo = true
          and i.sucursal.activa = true
        """)
    Page<Inventario> listarAlertas(Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from Inventario i where i.id = :id")
    Optional<Inventario> findByIdForUpdate(@Param("id") Long id);

    @Modifying(flushAutomatically = true)
    @Query(value = """
        INSERT INTO inventario (variante_id, sucursal_id, stock, stock_minimo)
        VALUES (:varianteId, :sucursalId, :cantidad, 0)
        ON CONFLICT ON CONSTRAINT uq_inventario_variante_sucursal
        DO UPDATE SET stock = inventario.stock + EXCLUDED.stock
        WHERE inventario.stock <= 2147483647 - EXCLUDED.stock
        """, nativeQuery = true)
    int sumarStock(@Param("varianteId") Long varianteId, @Param("sucursalId") Long sucursalId,
        @Param("cantidad") int cantidad);

    @Modifying(flushAutomatically = true)
    @Query(value = """
        UPDATE inventario SET stock = stock - :cantidad
        WHERE variante_id = :varianteId AND sucursal_id = :sucursalId AND stock >= :cantidad
        """, nativeQuery = true)
    int restarStock(@Param("varianteId") Long varianteId, @Param("sucursalId") Long sucursalId,
        @Param("cantidad") int cantidad);
}
