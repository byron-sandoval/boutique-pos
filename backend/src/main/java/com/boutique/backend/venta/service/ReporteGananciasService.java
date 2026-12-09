package com.boutique.backend.venta.service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Locale;
import java.util.Set;
import com.boutique.backend.usuario.repository.UsuarioRepository;
import com.boutique.backend.venta.dto.ReporteGananciasResponse;
import com.boutique.backend.venta.repository.ReporteGananciasRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class ReporteGananciasService {
    private final ReporteGananciasRepository reportes;
    private final UsuarioRepository usuarios;
    private static final ZoneId ZONA=ZoneId.of("America/Managua");

    @Transactional(readOnly=true,isolation=Isolation.REPEATABLE_READ)
    public ReporteGananciasResponse consultar(LocalDate desde,LocalDate hasta,String agrupacion,int pagina,int tamano) {
        var auth=SecurityContextHolder.getContext().getAuthentication();
        if (!(auth instanceof JwtAuthenticationToken jwt) || !jwt.isAuthenticated()
            || jwt.getAuthorities().stream().noneMatch(a->a.getAuthority().equals("ROLE_ADMIN"))) {
            throw new AccessDeniedException("Solo el administrador puede consultar las ganancias.");
        }
        var usuario=usuarios.findByKeycloakId(jwt.getToken().getSubject())
            .orElseThrow(()->new AccessDeniedException("El usuario debe estar registrado."));
        if (!Boolean.TRUE.equals(usuario.getActivo()) || usuario.getSucursal()==null || !Boolean.TRUE.equals(usuario.getSucursal().getActiva())) {
            throw new AccessDeniedException("El usuario y su sucursal deben estar activos.");
        }
        String grupo=agrupacion==null?"DIA":agrupacion.trim().toUpperCase(Locale.ROOT);
        if (desde==null || hasta==null || desde.getYear()<1 || hasta.getYear()>9998 || desde.isAfter(hasta)
            || pagina<0 || tamano<1 || tamano>100 || !Set.of("DIA","MES").contains(grupo)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Revisa las fechas del reporte de ganancias.");
        }
        var filtro=new ReporteGananciasRepository.Filtro(usuario.getSucursal().getId(),desde.atStartOfDay(ZONA).toInstant(),hasta.plusDays(1).atStartOfDay(ZONA).toInstant());
        var resumen=reportes.resumen(filtro);
        return new ReporteGananciasResponse(usuario.getSucursal().getNombre(),desde,hasta,resumen,reportes.periodos(filtro,grupo.equals("MES")),
            reportes.productos(filtro),reportes.filas(filtro,pagina,tamano),new ReporteGananciasResponse.Pagina(pagina,(int)((resumen.ventas()+tamano-1)/tamano),resumen.ventas()));
    }
}
