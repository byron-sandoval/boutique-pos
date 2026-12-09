package com.boutique.backend.venta.repository;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.DriverManager;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;
import static org.junit.jupiter.api.Assertions.*;

// Solo tablas temporales y rollback; también verifica la migración sin tocar las tablas reales.
@EnabledIfEnvironmentVariable(named="REPORTE_TEST_JDBC_URL",matches=".+")
class ReporteGananciasRepositoryTest {
    Connection connection;
    ReporteGananciasRepository repository;
    final Instant inicio=Instant.parse("2026-11-01T06:00:00Z"),fin=Instant.parse("2026-12-01T06:00:00Z");
    @BeforeEach void preparar() throws Exception {
        connection=DriverManager.getConnection(System.getenv("REPORTE_TEST_JDBC_URL"),System.getenv("REPORTE_TEST_DB_USER"),System.getenv("REPORTE_TEST_DB_PASSWORD"));
        connection.setAutoCommit(false);
        try (var sql=connection.createStatement()) {
            sql.execute("""
                create temporary table usuario(id bigint,username text,nombre text) on commit drop;
                create temporary table producto(id bigint,costo numeric(12,2)) on commit drop;
                create temporary table venta(id bigint,sucursal_id bigint,usuario_id bigint,numero_factura text,
                  fecha timestamptz,subtotal numeric(12,2),descuento numeric(12,2),iva numeric(12,2),total numeric(12,2),
                  tipo_cambio_aplicado numeric(12,4),estado text) on commit drop;
                create temporary table detalle_venta(id bigint,venta_id bigint,cantidad integer) on commit drop;
                insert into usuario values(1,'ana','Ana'); insert into producto values(1,150);
                insert into venta values
                (1,7,1,'F-1','2026-11-01 06:00:00+00',1000,100,135,1035,1,'COMPLETADA'),
                (2,7,1,'F-2','2026-12-01 05:59:59+00',10,2,1.2,9.2,36.85,'COMPLETADA'),
                (3,7,1,'ANTIGUA','2026-11-15 12:00:00+00',200,0,30,230,1,'COMPLETADA'),
                (4,7,1,'ANULADA','2026-11-05 12:00:00+00',400,0,60,460,1,'ANULADA'),
                (5,8,1,'OTRA','2026-11-05 12:00:00+00',999,0,0,999,1,'COMPLETADA'),
                (6,7,1,'ANTES','2026-11-01 05:59:59+00',999,0,0,999,1,'COMPLETADA'),
                (7,7,1,'DESPUES','2026-12-01 06:00:00+00',999,0,0,999,1,'COMPLETADA'),
                (8,7,1,'DESCUENTO-TOTAL','2026-11-02 12:00:00+00',100,100,0,0,1,'COMPLETADA'),
                (9,7,1,'COSTO-CERO','2026-11-03 12:00:00+00',50,0,7.5,57.5,1,'COMPLETADA'),
                (10,7,1,'INCOMPLETA','2026-11-04 12:00:00+00',100,0,15,115,1,'COMPLETADA'),
                (11,7,1,'SIN-DETALLES','2026-11-05 12:00:00+00',75,0,0,75,1,'COMPLETADA');
                insert into detalle_venta values(30,3,1);
                """);
            try (var archivo=getClass().getResourceAsStream("/db/changelog/changes/010-costo-historico-venta.sql")) {
                assertNotNull(archivo);
                sql.execute(new String(archivo.readAllBytes(),java.nio.charset.StandardCharsets.UTF_8));
            }
            sql.execute("""
                insert into detalle_venta values(1,1,2,150),(2,1,1,100),(3,2,1,100),(4,4,1,20),
                  (5,5,1,1),(6,6,1,1),(7,7,1,1),(8,8,1,25),(9,9,1,0),(10,10,1,20),(11,10,1,null);
                """);
        }
        try (var sql=connection.createStatement()) {
            sql.execute("""
                alter table producto add column nombre text;
                update producto set nombre='Camisa';
                create temporary table variante_producto(id bigint,producto_id bigint) on commit drop;
                insert into variante_producto values(1,1),(2,1);
                alter table detalle_venta add column variante_id bigint;
                alter table detalle_venta add column monto numeric(12,2);
                update detalle_venta set variante_id=1,monto=0;
                update detalle_venta set monto=600 where id=1;
                update detalle_venta set monto=300,variante_id=2 where id=2;
                update detalle_venta set monto=8 where id=3;
                update detalle_venta set monto=50 where id=9;
                """);
        }
        repository=new ReporteGananciasRepository(JdbcClient.create(new SingleConnectionDataSource(connection,true)));
    }
    @AfterEach void limpiar() throws Exception { if(connection!=null)try{connection.rollback();}finally{connection.close();} }
    private ReporteGananciasRepository.Filtro filtro() { return new ReporteGananciasRepository.Filtro(7L,inicio,fin); }
    private void dinero(String esperado,BigDecimal real) { assertNotNull(real); assertEquals(0,new BigDecimal(esperado).compareTo(real)); }
    @Test void calculaSinIvaConDescuentosCostosHistoricosEnNioYMargenPonderado() {
        var r=repository.resumen(filtro());
        assertEquals(7,r.ventas()); assertEquals(3,r.pendientes());
        dinero("1619.80",r.ventasNetas()); dinero("1244.80",r.ventasNetasConCosto());
        dinero("525",r.costoVentas()); dinero("719.80",r.gananciaBruta()); dinero("57.82",r.margen());
        var filas=repository.filas(filtro(),0,20);
        var usd=filas.stream().filter(v->v.id()==2L).findFirst().orElseThrow();
        dinero("294.80",usd.ventasNetas()); dinero("100",usd.costoVentas()); dinero("194.80",usd.gananciaBruta());
    }
    @Test void noInventaCostosAntiguosNiParcialesYAdmiteCostoCeroYPerdidas() {
        var filas=repository.filas(filtro(),0,20);
        for(long id:List.of(3L,10L,11L)) {
            var fila=filas.stream().filter(v->v.id()==id).findFirst().orElseThrow();
            assertTrue(fila.pendiente()); assertNull(fila.costoVentas()); assertNull(fila.gananciaBruta()); assertNull(fila.margen());
        }
        var regalo=filas.stream().filter(v->v.id()==8L).findFirst().orElseThrow();
        dinero("-25",regalo.gananciaBruta()); assertNull(regalo.margen());
        var gratis=filas.stream().filter(v->v.id()==9L).findFirst().orElseThrow();
        assertFalse(gratis.pendiente()); dinero("0",gratis.costoVentas()); dinero("100",gratis.margen());
        var antiguos=repository.resumen(new ReporteGananciasRepository.Filtro(7L,Instant.parse("2026-11-15T06:00:00Z"),Instant.parse("2026-11-16T06:00:00Z")));
        assertEquals(1,antiguos.pendientes()); assertNull(antiguos.gananciaBruta()); assertNull(antiguos.costoVentas());
    }
    @Test void fechasPaginacionYPeriodoMantienenTotalesSinOtraSucursal() {
        assertEquals(2,repository.filas(filtro(),0,2).size());
        assertEquals(2,repository.filas(filtro(),1,2).size());
        var mensual=repository.periodos(filtro(),true);
        assertEquals(1,mensual.size()); assertEquals(LocalDate.of(2026,11,1),mensual.getFirst().fecha());
        dinero("719.80",mensual.getFirst().gananciaBruta()); assertEquals(3,mensual.getFirst().pendientes());
        var diario=repository.periodos(filtro(),false);
        assertEquals(LocalDate.of(2026,11,30),diario.getLast().fecha());
        var vacio=repository.resumen(new ReporteGananciasRepository.Filtro(7L,fin,fin));
        assertEquals(0,vacio.ventas()); dinero("0",vacio.gananciaBruta()); assertNull(vacio.margen());
    }
    @Test void editarCostoActualNoCambiaGananciasYAnularSiLasExcluye() throws Exception {
        try(var sql=connection.createStatement()) { sql.executeUpdate("update producto set costo=999"); }
        dinero("719.80",repository.resumen(filtro()).gananciaBruta());
        try(var sql=connection.createStatement()) { sql.executeUpdate("update venta set estado='ANULADA' where id=1"); }
        dinero("219.80",repository.resumen(filtro()).gananciaBruta());
    }
    @Test void migracionConservaNullHistoricoYRechazaCostosNegativos() throws Exception {
        var punto=connection.setSavepoint();
        try(var sql=connection.createStatement()) {
            var error=assertThrows(java.sql.SQLException.class,()->sql.executeUpdate("update detalle_venta set costo_unitario_nio=-1 where id=1"));
            assertEquals("23514",error.getSQLState());
        } finally { connection.rollback(punto); }
        try(var sql=connection.createStatement();var rs=sql.executeQuery("select costo_unitario_nio from detalle_venta where id=30")) {
            assertTrue(rs.next()); assertNull(rs.getBigDecimal(1));
        }
    }
    @Test void clasificaProductosSumandoVariantesConDescuentosYExcluyeAnuladasSinCostoYOtraSucursal() {
        var productos=repository.productos(filtro());
        assertEquals(1,productos.size());
        assertEquals("Camisa",productos.getFirst().producto());
        dinero("719.80",productos.getFirst().gananciaBruta());
    }
    @Test void limitaADiezProductosDeTodoElPeriodoYDesempataPorId() throws Exception {
        try (var sql=connection.createStatement()) {
            sql.execute("""
                insert into producto(id,costo,nombre) select n,0,'Producto '||n from generate_series(20,31) n;
                insert into variante_producto select n,n from generate_series(20,31) n;
                insert into venta select n,7,1,'TOP-'||n,'2026-11-20 12:00:00+00',1000+n,0,0,1000+n,1,'COMPLETADA' from generate_series(20,31) n;
                insert into detalle_venta(id,venta_id,cantidad,costo_unitario_nio,variante_id,monto)
                  select 100+n,n,1,0,n,1000+n from generate_series(20,31) n;
                update venta set subtotal=1031,total=1031 where id=30;
                update detalle_venta set monto=1031 where venta_id=30;
                """);
        }
        var productos=repository.productos(filtro());
        assertEquals(10,productos.size());
        assertEquals(30L,productos.getFirst().id());
        assertEquals(31L,productos.get(1).id());
        assertEquals(22L,productos.getLast().id());
        assertEquals(productos,repository.productos(filtro()));
        repository.filas(filtro(),1,2);
        assertEquals(productos,repository.productos(filtro()));
    }
    @Test void reparteCentavosDeConversionSinInflarLaGananciaPorProducto() throws Exception {
        try (var sql=connection.createStatement()) {
            sql.execute("""
                insert into producto values(2,0,'A'),(3,0,'B');
                insert into variante_producto values(3,2),(4,3);
                insert into venta values(12,7,1,'CENTAVOS','2026-11-25 12:00:00+00',0.03,0,0,0.03,1.5,'COMPLETADA');
                insert into detalle_venta(id,venta_id,cantidad,costo_unitario_nio,variante_id,monto)
                  values(20,12,1,0,3,0.01),(21,12,1,0,4,0.01),(22,12,1,0,4,0.01);
                """);
        }
        var productos=repository.productos(new ReporteGananciasRepository.Filtro(7L,Instant.parse("2026-11-25T06:00:00Z"),Instant.parse("2026-11-26T06:00:00Z")));
        assertEquals(List.of(3L,2L),productos.stream().map(p->p.id()).toList());
        dinero("0.04",productos.getFirst().gananciaBruta());
        dinero("0.01",productos.getLast().gananciaBruta());
    }

}
