package com.boutique.backend.venta.service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Locale;
import java.util.Set;

import com.boutique.backend.usuario.repository.UsuarioRepository;
import com.boutique.backend.venta.dto.ReporteVentasResponse;
import com.boutique.backend.venta.repository.ReporteVentasRepository;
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
public class ReporteVentasService {
    private final ReporteVentasRepository reportes;
    private final UsuarioRepository usuarios;
    private static final ZoneId ZONA = ZoneId.of("America/Managua");

    @Transactional(readOnly=true, isolation=Isolation.REPEATABLE_READ)
    public ReporteVentasResponse consultar(LocalDate desde, LocalDate hasta, String metodo, String estado,
        String personal, String agrupacion, int pagina, int tamano) {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (!(authentication instanceof JwtAuthenticationToken jwt) || !jwt.isAuthenticated()
            || jwt.getAuthorities().stream().noneMatch(a->a.getAuthority().equals("ROLE_ADMIN"))) {
            throw new AccessDeniedException("Solo el administrador puede consultar el reporte de ventas.");
        }
        var usuario = usuarios.findByKeycloakId(jwt.getToken().getSubject())
            .orElseThrow(()->new AccessDeniedException("El usuario debe estar registrado."));
        if (!Boolean.TRUE.equals(usuario.getActivo()) || usuario.getSucursal()==null
            || !Boolean.TRUE.equals(usuario.getSucursal().getActiva())) {
            throw new AccessDeniedException("El usuario y su sucursal deben estar activos.");
        }
        String pago = normalizar(metodo);
        String situacion = normalizar(estado);
        String grupo = normalizar(agrupacion);
        if (grupo.isEmpty()) grupo="DIA";
        if (desde==null || hasta==null || desde.getYear()<1 || hasta.getYear()>9998 || desde.isAfter(hasta)
            || pagina<0 || tamano<1 || tamano>100
            || !Set.of("","EFECTIVO","TARJETA","TRANSFERENCIA").contains(pago)
            || !Set.of("","COMPLETADA","ANULADA").contains(situacion)
            || !Set.of("DIA","MES").contains(grupo) || (personal!=null && personal.length()>100)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Revisa las fechas y filtros del reporte de ventas.");
        }
        String texto=personal==null?"":personal.trim().toLowerCase(Locale.ROOT);
        String busqueda="%"+texto.replace("!","!!").replace("%","!%").replace("_","!_")+"%";
        var filtro=new ReporteVentasRepository.Filtro(usuario.getSucursal().getId(),desde.atStartOfDay(ZONA).toInstant(),
            hasta.plusDays(1).atStartOfDay(ZONA).toInstant(),pago,situacion,busqueda);
        var resumen=reportes.resumen(filtro);
        long cantidad=resumen.completadas()+resumen.anuladas();
        return new ReporteVentasResponse(usuario.getSucursal().getNombre(),desde,hasta,resumen,
            reportes.periodos(filtro,grupo.equals("MES")),reportes.productos(filtro),reportes.filas(filtro,pagina,tamano),
            new ReporteVentasResponse.Pagina(pagina,(int)((cantidad+tamano-1)/tamano),cantidad));
    }

    private static String normalizar(String valor) {
        return valor==null?"":valor.trim().toUpperCase(Locale.ROOT);
    }
}
