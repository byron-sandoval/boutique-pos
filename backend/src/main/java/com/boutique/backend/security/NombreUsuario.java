package com.boutique.backend.security;

import com.boutique.backend.usuario.entity.Usuario;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.util.StringUtils;

public final class NombreUsuario {
    private NombreUsuario() {
    }

    public static String delAutor(Usuario autor) {
        var autenticacion = SecurityContextHolder.getContext().getAuthentication();
        if (autenticacion instanceof JwtAuthenticationToken jwt && jwt.isAuthenticated()
            && autor.getKeycloakId() != null && autor.getKeycloakId().equals(jwt.getToken().getSubject())
            && jwt.getToken().getClaims().get("preferred_username") instanceof String nombre
            && StringUtils.hasText(nombre)) {
            return nombre;
        }
        return autor.getUsername();
    }
}
