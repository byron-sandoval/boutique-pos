package com.boutique.backend.venta.repository;

import java.util.Collection;
import jakarta.persistence.Entity;
import org.hibernate.cfg.Configuration;
import org.hibernate.engine.spi.SessionFactoryImplementor;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.ClassPathScanningCandidateComponentProvider;
import org.springframework.core.type.filter.AnnotationTypeFilter;
import org.springframework.data.jpa.repository.Query;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

class SaldoDolaresQueryTest {
    @Test
    void consultaDeSaldosUsaRelacionesYTiposValidosEnHibernate() throws Exception {
        var configuration = new Configuration();
        configuration.setProperty("hibernate.dialect", "org.hibernate.dialect.PostgreSQLDialect");
        configuration.setProperty("hibernate.boot.allow_jdbc_metadata_access", "false");
        configuration.setProperty("hibernate.hbm2ddl.auto", "none");
        var scanner = new ClassPathScanningCandidateComponentProvider(false);
        scanner.addIncludeFilter(new AnnotationTypeFilter(Entity.class));
        for (var entity : scanner.findCandidateComponents("com.boutique.backend")) {
            configuration.addAnnotatedClass(Class.forName(entity.getBeanClassName()));
        }
        var query = VentaRepository.class.getMethod("saldosDolares", Collection.class).getAnnotation(Query.class).value();
        try (var factory = configuration.buildSessionFactory()) {
            var translator = factory.unwrap(SessionFactoryImplementor.class).getQueryEngine().getHqlTranslator();
            assertDoesNotThrow(() -> translator.translate(query, null));
        }
    }
}
