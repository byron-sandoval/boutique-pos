package com.boutique.backend.cliente.repository;

import com.boutique.backend.cliente.entity.Cliente;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClienteRepository extends JpaRepository<Cliente, Long> {

    Page<Cliente> findByNombreContainingIgnoreCaseOrCedulaContainingIgnoreCaseOrTelefonoContainingIgnoreCase(
        String nombre, String cedula, String telefono, Pageable pageable);

    long countByActivoTrue();

    boolean existsByCedula(String cedula);

    boolean existsByCedulaAndIdNot(String cedula, Long id);

    boolean existsByPasaporte(String pasaporte);

    boolean existsByPasaporteAndIdNot(String pasaporte, Long id);
}
