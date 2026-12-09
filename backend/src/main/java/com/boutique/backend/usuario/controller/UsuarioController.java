package com.boutique.backend.usuario.controller;

import java.net.URI;
import java.util.List;
import java.util.Map;

import com.boutique.backend.usuario.dto.UsuarioCreateRequest;
import com.boutique.backend.usuario.dto.UsuarioEstadoRequest;
import com.boutique.backend.usuario.dto.UsuarioResponse;
import com.boutique.backend.usuario.dto.UsuarioUpdateRequest;
import com.boutique.backend.usuario.dto.UsuarioPasswordTemporalRequest;
import com.boutique.backend.usuario.dto.RolUsuario;
import com.boutique.backend.usuario.service.UsuarioService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.data.web.PagedModel;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/usuarios")
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
public class UsuarioController {

    private final UsuarioService usuarioService;

    @GetMapping
    public PagedModel<UsuarioResponse> listar(
        @RequestParam(defaultValue = "") @Size(max = 100) String busqueda,
        @PageableDefault(size = 20, sort = "id") Pageable pageable) {
        return new PagedModel<>(busqueda.isBlank()
            ? usuarioService.listar(pageable) : usuarioService.listar(busqueda, pageable));
    }

    @GetMapping("/roles")
    public Map<Long, List<RolUsuario>> consultarRoles(
        @RequestParam @Size(min = 1, max = 12) List<@NotNull @Positive Long> ids) {
        return usuarioService.consultarRoles(ids);
    }

    @GetMapping("/{id}")
    public UsuarioResponse obtenerPorId(@PathVariable @Positive Long id) {
        return usuarioService.obtenerPorId(id);
    }

    @PostMapping
    public ResponseEntity<UsuarioResponse> crear(@Valid @RequestBody UsuarioCreateRequest request) {
        UsuarioResponse response = usuarioService.crear(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
            .path("/{id}").buildAndExpand(response.id()).toUri();
        return ResponseEntity.created(location).body(response);
    }

    @PutMapping("/{id}")
    public UsuarioResponse actualizar(@PathVariable @Positive Long id, @Valid @RequestBody UsuarioUpdateRequest request) {
        return usuarioService.actualizar(id, request);
    }

    @PatchMapping("/{id}/estado")
    public UsuarioResponse cambiarEstado(@PathVariable @Positive Long id, @Valid @RequestBody UsuarioEstadoRequest request) {
        return usuarioService.cambiarEstado(id, request.activo());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable @Positive Long id) {
        usuarioService.cambiarEstado(id, false);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/password-temporal")
    public ResponseEntity<Void> restablecerPasswordTemporal(@PathVariable @Positive Long id,
        @Valid @RequestBody UsuarioPasswordTemporalRequest request) {
        usuarioService.restablecerPasswordTemporal(id, request);
        return ResponseEntity.noContent().build();
    }
}
