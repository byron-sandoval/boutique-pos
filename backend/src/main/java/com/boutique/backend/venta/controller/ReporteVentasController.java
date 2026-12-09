package com.boutique.backend.venta.controller;

import java.time.LocalDate;
import com.boutique.backend.venta.dto.ReporteVentasResponse;
import com.boutique.backend.venta.service.ReporteVentasService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reportes/ventas")
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
@RequiredArgsConstructor
public class ReporteVentasController {
    private final ReporteVentasService service;

    @GetMapping
    public ReporteVentasResponse consultar(
        @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate desde,
        @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate hasta,
        @RequestParam(required=false) String metodo, @RequestParam(required=false) String estado,
        @RequestParam(required=false) String personal, @RequestParam(defaultValue="DIA") String agrupacion,
        @RequestParam(defaultValue="0") int page, @RequestParam(defaultValue="20") int size) {
        return service.consultar(desde,hasta,metodo,estado,personal,agrupacion,page,size);
    }
}
