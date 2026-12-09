package com.boutique.backend.inventario.service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import com.boutique.backend.empresa.entity.Sucursal;
import com.boutique.backend.inventario.repository.KardexRepository;
import com.boutique.backend.usuario.entity.Usuario;
import com.boutique.backend.usuario.repository.UsuarioRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class KardexServiceTest {
    @Mock KardexRepository repository;
    @Mock UsuarioRepository usuarios;
    KardexService service;
    Usuario usuario;

    @BeforeEach void preparar() { service=new KardexService(repository,usuarios); }
    @AfterEach void limpiar() { SecurityContextHolder.clearContext(); }

    private void autenticar(String rol) {
        var jwt=Jwt.withTokenValue("prueba").header("alg","RS256").subject("kc-1").build();
        SecurityContextHolder.getContext().setAuthentication(new JwtAuthenticationToken(jwt,List.of(new SimpleGrantedAuthority("ROLE_"+rol))));
    }
    private void admin() {
        autenticar("ADMIN");
        var sucursal=new Sucursal(); sucursal.setId(7L); sucursal.setActiva(true); sucursal.setNombre("Principal");
        usuario=new Usuario(); usuario.setActivo(true); usuario.setSucursal(sucursal);
        when(usuarios.findByKeycloakId("kc-1")).thenReturn(Optional.of(usuario));
    }

    @Test void noConsultaSinSesionNiComoCajero() {
        assertThrows(AccessDeniedException.class,()->service.consultar(null,null,null,null,0,20));
        autenticar("CAJERO");
        assertThrows(AccessDeniedException.class,()->service.consultar(null,null,null,null,0,20));
        verifyNoInteractions(repository,usuarios);
    }
    @Test void bloqueaSucursalInactiva() {
        admin(); usuario.getSucursal().setActiva(false);
        assertThrows(AccessDeniedException.class,()->service.consultar(null,null,null,null,0,20));
        verifyNoInteractions(repository);
    }
    @Test void validaRangosYLimitaElTamanoSinConsultarMovimientos() {
        admin();
        assertThrows(ResponseStatusException.class,()->service.consultar(LocalDate.of(2026,12,5),LocalDate.of(2026,12,4),null,null,0,20));
        assertThrows(ResponseStatusException.class,()->service.consultar(null,null,null,null,-1,20));
        assertThrows(ResponseStatusException.class,()->service.consultar(null,null,null,null,0,101));
        assertThrows(ResponseStatusException.class,()->service.consultar(null,null,"OTRO",null,0,20));
        verifyNoInteractions(repository);
    }
    @Test void usaSoloSuSucursalDiasCompletosDeManaguaYPaginacionEstable() {
        admin();
        var inicio=Instant.parse("2026-12-01T06:00:00Z");
        var fin=Instant.parse("2026-12-05T06:00:00Z");
        when(repository.totales(7L,inicio,fin,"VENTA","%azul!%!_!!%")).thenReturn(Map.of("cantidad",21L,"entradas",0L,"salidas",30L));
        when(repository.movimientos(7L,inicio,fin,"VENTA","%azul!%!_!!%",1,20)).thenReturn(List.of());
        when(repository.registradoDesde(7L)).thenReturn(inicio);

        var respuesta=service.consultar(LocalDate.of(2026,12,1),LocalDate.of(2026,12,4),"VENTA"," AZUL%_! ",1,20);

        assertEquals(2,respuesta.page().totalPages());
        assertEquals(21,respuesta.page().totalElements());
        assertEquals(30,respuesta.resumen().salidas());
        assertEquals("Principal",respuesta.sucursal());
        verify(repository).movimientos(7L,inicio,fin,"VENTA","%azul!%!_!!%",1,20);
    }
    @Test void admiteSucursalSinMovimientosSinInventarSaldos() {
        admin();
        when(repository.totales(eq(7L),any(),any(),eq(""),eq("%%"))).thenReturn(Map.of("cantidad",0L,"entradas",0L,"salidas",0L));
        when(repository.movimientos(eq(7L),any(),any(),eq(""),eq("%%"),eq(0),eq(20))).thenReturn(List.of());
        var respuesta=service.consultar(null,null,null,null,0,20);
        assertNull(respuesta.registradoDesde());
        assertEquals(0,respuesta.page().totalPages());
        assertTrue(respuesta.content().isEmpty());
    }
}
