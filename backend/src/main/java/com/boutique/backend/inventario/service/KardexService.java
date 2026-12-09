package com.boutique.backend.inventario.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Set;

import com.boutique.backend.inventario.dto.KardexResponse;
import com.boutique.backend.inventario.repository.KardexRepository;
import com.boutique.backend.usuario.repository.UsuarioRepository;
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
public class KardexService {
    private final KardexRepository kardex;
    private final UsuarioRepository usuarios;
    private static final Set<String> TIPOS = Set.of("SALDO_INICIAL","COMPRA","VENTA","ANULACION_COMPRA","ANULACION_VENTA","AJUSTE");
    private static final ZoneId ZONA = ZoneId.of("America/Managua");

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public KardexResponse consultar(LocalDate desde, LocalDate hasta, String tipo, String busqueda, int pagina, int tamano) {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (!(authentication instanceof JwtAuthenticationToken jwt) || !jwt.isAuthenticated()
            || jwt.getAuthorities().stream().noneMatch(a->a.getAuthority().equals("ROLE_ADMIN"))) {
            throw new AccessDeniedException("Solo el administrador puede consultar el kárdex.");
        }
        var usuario = usuarios.findByKeycloakId(jwt.getToken().getSubject())
            .orElseThrow(()->new AccessDeniedException("El usuario debe estar registrado."));
        if (!Boolean.TRUE.equals(usuario.getActivo()) || usuario.getSucursal()==null
            || !Boolean.TRUE.equals(usuario.getSucursal().getActiva())) {
            throw new AccessDeniedException("El usuario y su sucursal deben estar activos.");
        }
        if (pagina<0 || tamano<1 || tamano>100 || (desde!=null && hasta!=null && desde.isAfter(hasta))
            || (hasta!=null && hasta.getYear()>9998) || (tipo!=null && !tipo.isBlank() && !TIPOS.contains(tipo))
            || (busqueda!=null && busqueda.length()>100)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Revisa las fechas y filtros del kárdex.");
        }
        Instant inicio = desde==null?Instant.EPOCH:desde.atStartOfDay(ZONA).toInstant();
        Instant fin = (hasta==null?LocalDate.of(9999,1,1):hasta.plusDays(1)).atStartOfDay(ZONA).toInstant();
        String filtroTipo=tipo==null?"":tipo.trim();
        String texto=busqueda==null?"":busqueda.trim().toLowerCase(java.util.Locale.ROOT);
        String filtroBusqueda="%"+texto.replace("!","!!").replace("%","!%").replace("_","!_")+"%";
        Long sucursal=usuario.getSucursal().getId();
        var totales=kardex.totales(sucursal,inicio,fin,filtroTipo,filtroBusqueda);
        long cantidad=((Number)totales.get("cantidad")).longValue();
        var movimientos=kardex.movimientos(sucursal,inicio,fin,filtroTipo,filtroBusqueda,pagina,tamano);
        return new KardexResponse(movimientos,new KardexResponse.Pagina(pagina,(int)((cantidad+tamano-1)/tamano),cantidad),
            new KardexResponse.Resumen(((Number)totales.get("entradas")).longValue(),((Number)totales.get("salidas")).longValue()),
            usuario.getSucursal().getNombre(),kardex.registradoDesde(sucursal));
    }
}
