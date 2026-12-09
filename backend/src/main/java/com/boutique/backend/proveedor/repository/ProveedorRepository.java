package com.boutique.backend.proveedor.repository;

import com.boutique.backend.proveedor.entity.Proveedor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface ProveedorRepository extends JpaRepository<Proveedor, Long> {
    Page<Proveedor> findByNombreContainingIgnoreCaseOrNombreContactoContainingIgnoreCaseOrTelefonoContainingIgnoreCaseOrEmailContainingIgnoreCase(
        String nombre, String nombreContacto, String telefono, String email, Pageable pageable);

}
