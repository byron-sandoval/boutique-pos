package com.boutique.backend.usuario.controller;

import java.util.List;
import java.util.Map;

import com.boutique.backend.shared.exception.RecursoNoEncontradoException;
import com.boutique.backend.shared.exception.ServicioExternoException;
import com.boutique.backend.shared.exception.ConflictoException;
import com.boutique.backend.usuario.dto.UsuarioCreateRequest;
import com.boutique.backend.usuario.dto.UsuarioResponse;
import com.boutique.backend.usuario.dto.UsuarioPasswordTemporalRequest;
import com.boutique.backend.usuario.dto.RolUsuario;
import com.boutique.backend.usuario.service.UsuarioService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Sort;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageImpl;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.web.PageableHandlerMethodArgumentResolver;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.validation.beanvalidation.LocalValidatorFactoryBean;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Validacion y respuestas HTTP sin servicios reales; permisos en SecurityConfigTest.
@ExtendWith(MockitoExtension.class)
class UsuarioControllerTest {

    @Mock private UsuarioService service;
    private MockMvc mvc;
    private LocalValidatorFactoryBean validator;

    @BeforeEach
    void setUp() {
        validator = new LocalValidatorFactoryBean();
        validator.afterPropertiesSet();
        mvc = MockMvcBuilders.standaloneSetup(new UsuarioController(service))
            .setControllerAdvice(new UsuarioErrorHandler()).setValidator(validator)
            .setCustomArgumentResolvers(new PageableHandlerMethodArgumentResolver()).build();
    }

    @AfterEach
    void tearDown() { validator.close(); }

    @Test
    void buscaConPaginacionYOrdenSolicitados() throws Exception {
        when(service.listar(eq("correo"), any(Pageable.class))).thenAnswer(invocation ->
            new PageImpl<>(List.of(response(true)), invocation.getArgument(1), 13));
        mvc.perform(get("/api/usuarios").param("busqueda", "correo").param("page", "1").param("size", "12")
                .param("sort", "activo,desc", "id,desc"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.page.number").value(1))
            .andExpect(jsonPath("$.page.totalElements").value(13));
        verify(service).listar("correo", PageRequest.of(1, 12, Sort.by(Sort.Order.desc("activo"), Sort.Order.desc("id"))));
    }

    @Test
    void rechazaBusquedaDemasiadoLarga() throws Exception {
        mvc.perform(get("/api/usuarios").param("busqueda", "x".repeat(101)))
            .andExpect(status().isBadRequest());
        verifyNoInteractions(service);
    }

    @Test
    void listarSinBusquedaMantieneElContratoAnterior() throws Exception {
        when(service.listar(any(Pageable.class))).thenAnswer(invocation ->
            new PageImpl<>(List.of(response(true)), invocation.getArgument(0), 1));
        mvc.perform(get("/api/usuarios"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.content[0].id").value(5));
    }

    @Test
    void altaDevuelve201YNoExponeLaContrasena() throws Exception {
        when(service.crear(any(UsuarioCreateRequest.class))).thenReturn(response(true));

        mvc.perform(post("/api/usuarios").contentType(MediaType.APPLICATION_JSON)
                .content(body("CAJERO", "Temporal-prueba-123")))
            .andExpect(status().isCreated())
            .andExpect(header().string("Location", "http://localhost/api/usuarios/5"))
            .andExpect(jsonPath("$.keycloakId").value("kc-1"))
            .andExpect(jsonPath("$.password").doesNotExist());
    }

    @Test
    void contrasenaInvalidaNoSeIncluyeEnLaRespuestaDeError() throws Exception {
        mvc.perform(post("/api/usuarios").contentType(MediaType.APPLICATION_JSON)
                .content(body("CAJERO", "XyZ789")))
            .andExpect(status().isBadRequest())
            .andExpect(content().string(not(containsString("XyZ789"))));

        verifyNoInteractions(service);
    }

    @Test
    void soloAceptaLosRolesDelPos() throws Exception {
        mvc.perform(post("/api/usuarios").contentType(MediaType.APPLICATION_JSON)
                .content(body("SUPERADMIN", "Temporal-prueba-123")))
            .andExpect(status().isBadRequest());

        verifyNoInteractions(service);
    }

    @Test
    void requiereUnaSucursalValida() throws Exception {
        mvc.perform(post("/api/usuarios").contentType(MediaType.APPLICATION_JSON)
                .content(body("CAJERO", "Temporal-prueba-123").replace("\"sucursalId\":1", "\"sucursalId\":0")))
            .andExpect(status().isBadRequest());

        verifyNoInteractions(service);
    }

    @Test
    void erroresDeIntegracionDevuelven503ConInstruccionDeRecuperacion() throws Exception {
        when(service.crear(any(UsuarioCreateRequest.class)))
            .thenThrow(new ServicioExternoException("Usuario guardado localmente; sincronizacion pendiente."));

        mvc.perform(post("/api/usuarios").contentType(MediaType.APPLICATION_JSON)
                .content(body("CAJERO", "Temporal-prueba-123")))
            .andExpect(status().isServiceUnavailable())
            .andExpect(jsonPath("$.detail").value("Usuario guardado localmente; sincronizacion pendiente."));
    }

    @Test
    void informaElMotivoCuandoSeIntentaDesactivarLaPropiaCuenta() throws Exception {
        when(service.cambiarEstado(5L, false))
            .thenThrow(new ConflictoException("No puedes desactivar tu propia cuenta desde esta operacion."));

        mvc.perform(patch("/api/usuarios/5/estado").contentType(MediaType.APPLICATION_JSON)
                .content("{\"activo\":false}"))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.detail").value("No puedes desactivar tu propia cuenta desde esta operacion."));
    }

    @Test
    void usuarioInexistenteSeInformaComo404() throws Exception {
        when(service.obtenerPorId(99L)).thenThrow(new RecursoNoEncontradoException("No existe el usuario."));

        mvc.perform(get("/api/usuarios/99")).andExpect(status().isNotFound());
    }

    @Test
    void exigeEstadoExplicito() throws Exception {
        mvc.perform(patch("/api/usuarios/5/estado").contentType(MediaType.APPLICATION_JSON).content("{}"))
            .andExpect(status().isBadRequest());

        verifyNoInteractions(service);
    }

    @Test
    void deleteEsDesactivacionYDevuelve204() throws Exception {
        when(service.cambiarEstado(5L, false)).thenReturn(response(false));

        mvc.perform(delete("/api/usuarios/5")).andExpect(status().isNoContent());

        verify(service).cambiarEstado(5L, false);
    }

    private String body(String rol, String password) {
        return """
            {"sucursalId":1,"cedula":"CED-1","nombre":"Operador","username":"operador",
             "email":"operador@example.com","rol":"%s","activo":true,"password":"%s"}
            """.formatted(rol, password);
    }

    @Test
    void restablecerDevuelve204SinExponerLaContrasena() throws Exception {
        mvc.perform(post("/api/usuarios/5/password-temporal").contentType(MediaType.APPLICATION_JSON)
                .content("{\"password\":\"Temporal-prueba-123\"}"))
            .andExpect(status().isNoContent())
            .andExpect(content().string(""));
        verify(service).restablecerPasswordTemporal(5L, new UsuarioPasswordTemporalRequest("Temporal-prueba-123"));
    }

    @Test
    void restablecerRechazaContrasenasInvalidasSinExponerlas() throws Exception {
        for (String password : List.of("", "        ", "corta", "x".repeat(129))) {
            mvc.perform(post("/api/usuarios/5/password-temporal").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"password\":\"" + password + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().string(not(containsString("\"password\""))));
        }
        mvc.perform(post("/api/usuarios/5/password-temporal").contentType(MediaType.APPLICATION_JSON).content("{}"))
            .andExpect(status().isBadRequest());
        verifyNoInteractions(service);
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   ", "correo-invalido"})
    void exigeCorreoValidoAlCrearYEditar(String email) throws Exception {
        String campo = email == null ? "" : "\"email\":\"" + email + "\",";
        String alta = body("CAJERO", "Temporal-prueba-123")
            .replace("\"email\":\"operador@example.com\",", campo);
        String perfil = "{" + campo + "\"sucursalId\":1,\"cedula\":\"CED-1\",\"nombre\":\"Operador\"}";

        mvc.perform(post("/api/usuarios").contentType(MediaType.APPLICATION_JSON).content(alta))
            .andExpect(status().isBadRequest());
        mvc.perform(put("/api/usuarios/5").contentType(MediaType.APPLICATION_JSON).content(perfil))
            .andExpect(status().isBadRequest());
        verifyNoInteractions(service);
    }

    @Test
    void devuelveRolesDeLosUsuariosSolicitados() throws Exception {
        when(service.consultarRoles(List.of(5L, 8L))).thenReturn(Map.of(5L, List.of(RolUsuario.ADMIN), 8L, List.of(RolUsuario.CAJERO)));

        mvc.perform(get("/api/usuarios/roles").param("ids", "5,8"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$['5'][0]").value("ADMIN"))
            .andExpect(jsonPath("$['8'][0]").value("CAJERO"));
    }

    @Test
    void limitaLaConsultaDeRolesAlTamanoDeUnaPagina() throws Exception {
        mvc.perform(get("/api/usuarios/roles").param("ids", "1,2,3,4,5,6,7,8,9,10,11,12,13"))
            .andExpect(status().isBadRequest());
        verifyNoInteractions(service);
    }

    private UsuarioResponse response(boolean activo) {
        return new UsuarioResponse(5L, "kc-1", 1L, "CED-1", "Operador", null, null, null, "operador", activo);
    }
}
