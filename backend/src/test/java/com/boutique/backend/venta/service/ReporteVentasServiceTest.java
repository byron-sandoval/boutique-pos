package com.boutique.backend.venta.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import com.boutique.backend.empresa.entity.Sucursal;
import com.boutique.backend.usuario.entity.Usuario;
import com.boutique.backend.usuario.repository.UsuarioRepository;
import com.boutique.backend.venta.dto.ReporteVentasResponse.Resumen;
import com.boutique.backend.venta.repository.ReporteVentasRepository;
import com.boutique.backend.venta.repository.ReporteVentasRepository.Filtro;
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
class ReporteVentasServiceTest {
    @Mock ReporteVentasRepository reportes;
    @Mock UsuarioRepository usuarios;
    ReporteVentasService service;
    Usuario usuario;
    final LocalDate desde=LocalDate.of(2026,11,1), hasta=LocalDate.of(2026,11,30);

    @BeforeEach void preparar() { service=new ReporteVentasService(reportes,usuarios); }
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
        assertThrows(AccessDeniedException.class,()->service.consultar(desde,hasta,null,null,null,null,0,20));
        autenticar("CAJERO");
        assertThrows(AccessDeniedException.class,()->service.consultar(desde,hasta,null,null,null,null,0,20));
        verifyNoInteractions(reportes,usuarios);
    }
    @Test void bloqueaUsuariosOSucursalesInactivos() {
        admin(); usuario.setActivo(false);
        assertThrows(AccessDeniedException.class,()->service.consultar(desde,hasta,null,null,null,null,0,20));
        usuario.setActivo(true); usuario.getSucursal().setActiva(false);
        assertThrows(AccessDeniedException.class,()->service.consultar(desde,hasta,null,null,null,null,0,20));
        verifyNoInteractions(reportes);
    }
    @Test void rechazaFechasYFiltrosInvalidosAntesDeConsultar() {
        admin();
        assertThrows(ResponseStatusException.class,()->service.consultar(null,hasta,null,null,null,null,0,20));
        assertThrows(ResponseStatusException.class,()->service.consultar(hasta,desde,null,null,null,null,0,20));
        assertThrows(ResponseStatusException.class,()->service.consultar(desde,LocalDate.of(9999,1,1),null,null,null,null,0,20));
        assertThrows(ResponseStatusException.class,()->service.consultar(desde,hasta,"OTRO",null,null,null,0,20));
        assertThrows(ResponseStatusException.class,()->service.consultar(desde,hasta,null,"OTRO",null,null,0,20));
        assertThrows(ResponseStatusException.class,()->service.consultar(desde,hasta,null,null,null,"OTRO",0,20));
        assertThrows(ResponseStatusException.class,()->service.consultar(desde,hasta,null,null,"x".repeat(101),null,0,20));
        assertThrows(ResponseStatusException.class,()->service.consultar(desde,hasta,null,null,null,null,-1,20));
        assertThrows(ResponseStatusException.class,()->service.consultar(desde,hasta,null,null,null,null,0,101));
        verifyNoInteractions(reportes);
    }
    @Test void conservaTotalesDeTodoElPeriodoYAcotaFechasASucursalYHoraDeManagua() {
        admin();
        var filtro=new Filtro(7L,Instant.parse("2026-11-01T06:00:00Z"),Instant.parse("2026-12-01T06:00:00Z"),"TARJETA","","%ana!%!_!!%");
        var resumen=new Resumen(21L,new BigDecimal("2100.00"),new BigDecimal("100.00"),2L,new BigDecimal("50.00"),BigDecimal.ZERO,new BigDecimal("2100.00"),BigDecimal.ZERO);
        when(reportes.resumen(filtro)).thenReturn(resumen);
        when(reportes.periodos(filtro,true)).thenReturn(List.of());
        when(reportes.productos(filtro)).thenReturn(List.of());
        when(reportes.filas(filtro,1,20)).thenReturn(List.of());
        var respuesta=service.consultar(desde,hasta," tarjeta ",null," ANA%_! ","mes",1,20);
        assertEquals(23,respuesta.page().totalElements());
        assertEquals(2,respuesta.page().totalPages());
        assertEquals("Principal",respuesta.sucursal());
        assertSame(resumen,respuesta.resumen());
        verify(reportes).filas(filtro,1,20);
    }
}
