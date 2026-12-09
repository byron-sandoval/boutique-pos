package com.boutique.backend.venta.service;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import com.boutique.backend.usuario.repository.UsuarioRepository;
import com.boutique.backend.venta.dto.ArticuloCatalogoResponse;
import com.boutique.backend.venta.repository.CatalogoVentaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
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
public class CatalogoVentaService {
    private final CatalogoVentaRepository catalogo;
    private final UsuarioRepository usuarios;

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public Page<ArticuloCatalogoResponse> listar(String busqueda, Long categoria, List<Long> ids, int pagina) {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (!(authentication instanceof JwtAuthenticationToken jwt) || !jwt.isAuthenticated()
            || jwt.getAuthorities().stream().noneMatch(a -> List.of("ROLE_ADMIN", "ROLE_CAJERO").contains(a.getAuthority()))) {
            throw new AccessDeniedException("Se requiere ADMIN o CAJERO para consultar el catálogo.");
        }
        var usuario = usuarios.findByKeycloakId(jwt.getToken().getSubject())
            .orElseThrow(() -> new AccessDeniedException("El usuario debe estar registrado."));
        if (!Boolean.TRUE.equals(usuario.getActivo()) || usuario.getSucursal() == null
            || !Boolean.TRUE.equals(usuario.getSucursal().getActiva())) {
            throw new AccessDeniedException("El usuario y su sucursal deben estar activos.");
        }
        if (pagina < 0 || (busqueda != null && busqueda.length() > 100) || (categoria != null && categoria <= 0)
            || ids == null || ids.size() > 500 || ids.stream().anyMatch(id -> id == null || id <= 0)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Revisa los filtros del catálogo.");
        }
        String texto = Normalizer.normalize(busqueda == null ? "" : busqueda.trim(), Normalizer.Form.NFD)
            .replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
        return catalogo.listar(usuario.getSucursal().getId(), categoria, texto, ids, pagina);
    }
}
