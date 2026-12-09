package com.boutique.backend.venta.service;

import java.util.List;
import java.util.Optional;
import com.boutique.backend.empresa.entity.Sucursal;
import com.boutique.backend.usuario.entity.Usuario;
import com.boutique.backend.usuario.repository.UsuarioRepository;
import com.boutique.backend.venta.repository.CatalogoVentaRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.data.domain.Page;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class CatalogoVentaServiceTest {
    final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    final CatalogoVentaRepository catalogo = mock(CatalogoVentaRepository.class);
    final CatalogoVentaService service = new CatalogoVentaService(catalogo, usuarios);
    Usuario autenticar(String rol) {
        var jwt = Jwt.withTokenValue("prueba").header("alg", "none").subject("kc-1").build();
        SecurityContextHolder.getContext().setAuthentication(new JwtAuthenticationToken(jwt, List.of(new SimpleGrantedAuthority("ROLE_"+rol))));
        var sucursal = new Sucursal(); sucursal.setId(7L); sucursal.setActiva(true);
        var usuario = new Usuario(); usuario.setActivo(true); usuario.setSucursal(sucursal);
        when(usuarios.findByKeycloakId("kc-1")).thenReturn(Optional.of(usuario));
        return usuario;
    }
    @AfterEach void limpiar() { SecurityContextHolder.clearContext(); }
    @ParameterizedTest @ValueSource(strings={"ADMIN","CAJERO"})
    void limitaALaSucursalPropiaYNormalizaBusquedaSinTildes(String rol) {
        autenticar(rol);
        when(catalogo.listar(7L, 2L, "cinturon", List.of(), 1)).thenReturn(Page.empty());
        assertNotNull(service.listar(" CINTURÓN ", 2L, List.of(), 1));
        verify(catalogo).listar(7L, 2L, "cinturon", List.of(), 1);
    }
    @Test void noPermiteUsuariosNiSucursalesInactivos() {
        var usuario = autenticar("CAJERO"); usuario.setActivo(false);
        assertThrows(AccessDeniedException.class, () -> service.listar("", null, List.of(), 0));
        usuario.setActivo(true); usuario.getSucursal().setActiva(false);
        assertThrows(AccessDeniedException.class, () -> service.listar("", null, List.of(), 0));
        verifyNoInteractions(catalogo);
    }
    @Test void rechazaAnonimosYRolesDesconocidos() {
        assertThrows(AccessDeniedException.class, () -> service.listar("", null, List.of(), 0));
        autenticar("OTRO");
        assertThrows(AccessDeniedException.class, () -> service.listar("", null, List.of(), 0));
        verifyNoInteractions(catalogo);
    }
    @Test void rechazaFiltrosInvalidosSinConsultarCatalogo() {
        autenticar("ADMIN");
        assertThrows(ResponseStatusException.class, () -> service.listar("x".repeat(101), null, List.of(), 0));
        assertThrows(ResponseStatusException.class, () -> service.listar("", 0L, List.of(), 0));
        assertThrows(ResponseStatusException.class, () -> service.listar("", null, List.of(), -1));
        assertThrows(ResponseStatusException.class, () -> service.listar("", null, List.of(-1L), 0));
        verifyNoInteractions(catalogo);
    }
}
