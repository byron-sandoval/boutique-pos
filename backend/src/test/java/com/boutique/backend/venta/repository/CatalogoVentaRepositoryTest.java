package com.boutique.backend.venta.repository;

import java.sql.Connection;
import java.sql.DriverManager;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;
import static org.junit.jupiter.api.Assertions.*;

// Las tablas son temporales de esta conexión y se eliminan con rollback; no cambia inventario real.
@EnabledIfEnvironmentVariable(named="CATALOGO_TEST_JDBC_URL", matches=".+")
class CatalogoVentaRepositoryTest {
    Connection connection;
    CatalogoVentaRepository catalogo;
    @BeforeEach void preparar() throws Exception {
        connection = DriverManager.getConnection(System.getenv("CATALOGO_TEST_JDBC_URL"), System.getenv("CATALOGO_TEST_DB_USER"), System.getenv("CATALOGO_TEST_DB_PASSWORD"));
        connection.setAutoCommit(false);
        try (var sql = connection.createStatement()) {
            sql.execute("""
                create temporary table producto(id bigint,categoria_id bigint,codigo text,nombre text,marca text,precio numeric,imagen_url text,activo boolean) on commit drop;
                create temporary table variante_producto(id bigint,producto_id bigint,sku text,talla text,color text,codigo_barras text,activo boolean) on commit drop;
                create temporary table inventario(variante_id bigint,sucursal_id bigint,stock integer) on commit drop;
                insert into producto select n,1,'P-'||n,'Zapato '||n,'Marca',100,null,true from generate_series(1,20) n;
                insert into variante_producto select n,n,'SKU-'||n,'42','Negro','BAR-'||n,true from generate_series(1,20) n;
                insert into inventario select n,7,10 from generate_series(1,20) n;
                insert into variante_producto values(101,1,'SKU-1-BLANCO','42','Blanco','BAR-BLANCO',true);
                insert into inventario values(101,7,8);
                insert into producto values
                (21,1,'INACTIVO','Inactivo',null,100,null,false),
                (22,1,'OTRA','Otra sucursal',null,100,null,true),
                (23,1,'AGOTADO','Agotado',null,100,null,true),
                (24,1,'VAR-INACTIVA','Variante inactiva',null,100,null,true),
                (25,1,'SIN-STOCK','Sin inventario',null,100,null,true),
                (30,2,'CINTURON','Cinturón 100%_original',null,200,null,true);
                insert into variante_producto select n,n,'SKU-'||n,'M','Azul','BAR-'||n,n<>24 from generate_series(21,25) n;
                insert into variante_producto values(30,30,'CIN-AZU','M','Azul','123456',true);
                insert into inventario values(21,7,10),(22,8,10),(23,7,0),(24,7,10),(30,7,3);
                """);
        }
        catalogo = new CatalogoVentaRepository(JdbcClient.create(new SingleConnectionDataSource(connection,true)));
    }
    @AfterEach void cerrar() throws Exception { if(connection != null) { connection.rollback(); connection.close(); } }
    @Test void paginaProductosDeOchoEnOchoSinDuplicarPorVariantes() {
        var primera = catalogo.listar(7L,1L,"",List.of(),0);
        var segunda = catalogo.listar(7L,1L,"",List.of(),1);
        var tercera = catalogo.listar(7L,1L,"",List.of(),2);
        assertEquals(20,primera.getTotalElements()); assertEquals(3,primera.getTotalPages());
        assertEquals(8,primera.getNumberOfElements()); assertEquals(8,segunda.getNumberOfElements()); assertEquals(4,tercera.getNumberOfElements());
        assertEquals(20,Stream.of(primera,segunda,tercera).flatMap(p->p.getContent().stream()).map(p->p.id()).distinct().count());
        assertEquals(20L,primera.getContent().getFirst().id());
        assertEquals(2,tercera.getContent().getLast().variantes().size());
        assertTrue(catalogo.listar(7L,1L,"",List.of(),3).isEmpty());
    }
    @Test void buscaEnTodoElCatalogoPorNombreCodigoSkuOBarcodeYLiterales() {
        for(String texto : List.of("cinturon","cin-azu","123456","100%_")) {
            var pagina = catalogo.listar(7L,null,texto,List.of(),0);
            assertEquals(1,pagina.getTotalElements()); assertEquals(30L,pagina.getContent().getFirst().id());
        }
        assertEquals(2,catalogo.listar(7L,null,"sku-1-blanco",List.of(),0).getContent().getFirst().variantes().size());
        assertEquals(0,catalogo.listar(7L,1L,"cinturon",List.of(),0).getTotalElements());
    }
    @Test void noIncluyeInactivosAgotadosOVariantesDeOtraSucursal() {
        assertEquals(21,catalogo.listar(7L,null,"",List.of(),0).getTotalElements());
        assertEquals(List.of(22L),catalogo.listar(8L,null,"",List.of(),0).getContent().stream().map(p->p.id()).toList());
        assertEquals(0,catalogo.listar(7L,null,"sku-24",List.of(),0).getTotalElements());
    }
    @Test void actualizaSoloProductosDelCarritoSinDescargarLosDemas() {
        var pagina = catalogo.listar(7L,null,"",List.of(1L,20L,23L),0);
        assertEquals(List.of(20L,1L),pagina.getContent().stream().map(p->p.id()).toList());
        assertEquals(2,pagina.getTotalElements());
    }
}
