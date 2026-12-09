package com.boutique.backend.venta.controller;

import java.util.List;
import com.boutique.backend.venta.dto.ArticuloCatalogoResponse;
import com.boutique.backend.venta.service.CatalogoVentaService;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.web.PagedModel;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_CAJERO')")
public class CatalogoVentaController {
    private final CatalogoVentaService catalogo;

    @GetMapping("/api/ventas/catalogo")
    public PagedModel<ArticuloCatalogoResponse> listar(
        @RequestParam(defaultValue = "") @Size(max = 100) String busqueda,
        @RequestParam(required = false) @Positive Long categoriaId,
        @RequestParam(required = false) @Size(max = 500) List<@Positive Long> productoIds,
        @RequestParam(defaultValue = "0") @Min(0) int page) {
        return new PagedModel<>(catalogo.listar(busqueda, categoriaId, productoIds == null ? List.of() : productoIds, page));
    }
}
