package com.boutique.backend.inventario.controller;

import java.time.LocalDate;
import com.boutique.backend.inventario.dto.KardexResponse;
import com.boutique.backend.inventario.service.KardexService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/inventarios/kardex")
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
@RequiredArgsConstructor
public class KardexController {
    private final KardexService service;

    @GetMapping
    public KardexResponse consultar(
        @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate desde,
        @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate hasta,
        @RequestParam(required=false) String tipo, @RequestParam(required=false) String busqueda,
        @RequestParam(defaultValue="0") int page, @RequestParam(defaultValue="20") int size) {
        return service.consultar(desde,hasta,tipo,busqueda,page,size);
    }
}
