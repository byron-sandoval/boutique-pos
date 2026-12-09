package com.boutique.backend.venta.controller;

import java.time.LocalDate;
import com.boutique.backend.venta.dto.ReporteGananciasResponse;
import com.boutique.backend.venta.service.ReporteGananciasService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reportes/ganancias")
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
@RequiredArgsConstructor
public class ReporteGananciasController {
    private final ReporteGananciasService service;
    @GetMapping
    public ReporteGananciasResponse consultar(
        @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate desde,
        @RequestParam @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate hasta,
        @RequestParam(defaultValue="DIA") String agrupacion,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size) {
        return service.consultar(desde,hasta,agrupacion,page,size);
    }
}
