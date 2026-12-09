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

// PostgreSQL real, con tablas TEMPORARY que ocultan las tablas del negocio solo
// en esta conexión. Toda la preparación se revierte: no ejecuta migraciones.
@EnabledIfEnvironmentVariable(named="REPORTE_TEST_JDBC_URL",matches=".+")
class ReporteVentasRepositoryTest {
    Connection connection;
    ReporteVentasRepository repository;
    final Instant inicio=Instant.parse("2026-11-01T06:00:00Z"), fin=Instant.parse("2026-12-01T06:00:00Z");

    @BeforeEach void preparar() throws Exception {
        connection=DriverManager.getConnection(System.getenv("REPORTE_TEST_JDBC_URL"),
            System.getenv("REPORTE_TEST_DB_USER"),System.getenv("REPORTE_TEST_DB_PASSWORD"));
        connection.setAutoCommit(false);
        try (var sql=connection.createStatement()) {
            sql.execute("""
                create temporary table usuario(id bigint,username text,nombre text) on commit drop;
                create temporary table cliente(id bigint,nombre text) on commit drop;
                create temporary table venta(id bigint,sucursal_id bigint,usuario_id bigint,cliente_id bigint,
                  numero_factura text,fecha timestamptz,total numeric(12,2),tipo_cambio_aplicado numeric(12,4),
                  metodo_pago text,estado text) on commit drop;
                create temporary table producto(id bigint,nombre text) on commit drop;
                create temporary table variante_producto(id bigint,producto_id bigint) on commit drop;
                create temporary table detalle_venta(id bigint,venta_id bigint,variante_id bigint,cantidad integer) on commit drop;
                insert into usuario values (1,'ana','Ana Pérez'),(2,'beto','Beto');
                insert into cliente values (1,'Cliente de prueba');
                insert into producto values (10,'Camisa'),(11,'Perfume');
                insert into variante_producto values (100,10),(101,10),(102,11);
                insert into venta values
                  (1,7,1,1,'F-1','2026-11-01 06:00:00+00',100,1,'EFECTIVO','COMPLETADA'),
                  (2,7,2,null,'F-2','2026-12-01 05:59:59+00',10,36.85,'TARJETA','COMPLETADA'),
                  (3,7,1,null,'F-3','2026-11-15 12:00:00+00',200,1,'EFECTIVO','ANULADA'),
                  (4,8,1,null,'OTRA','2026-11-10 12:00:00+00',500,1,'EFECTIVO','COMPLETADA'),
                  (5,7,1,null,'ANTES','2026-11-01 05:59:59+00',600,1,'EFECTIVO','COMPLETADA'),
                  (6,7,1,null,'DESPUES','2026-12-01 06:00:00+00',700,1,'EFECTIVO','COMPLETADA'),
                  (7,7,1,null,'REDONDEO','2026-11-01 06:00:01+00',0.01,1.5,'EFECTIVO','COMPLETADA');
                insert into detalle_venta values (1,1,100,2),(2,1,101,3),(3,2,102,1),(4,3,100,99),(5,4,100,100);
                """);
        }
        repository=new ReporteVentasRepository(JdbcClient.create(new SingleConnectionDataSource(connection,true)));
    }
    @AfterEach void limpiar() throws Exception {
        if (connection!=null) { try { connection.rollback(); } finally { connection.close(); } }
    }
    private ReporteVentasRepository.Filtro filtro(String metodo,String estado,String personal) {
        return new ReporteVentasRepository.Filtro(7L,inicio,fin,metodo,estado,personal);
    }
    private void dinero(String esperado, BigDecimal real) { assertEquals(0,new BigDecimal(esperado).compareTo(real)); }

    @Test void sumaFacturasSinDuplicarlasPorDetallesConMonedaHistoricaYAnuladasSeparadas() {
        var f=filtro("","","%%");
        var r=repository.resumen(f);
        assertEquals(3,r.completadas()); assertEquals(1,r.anuladas());
        dinero("468.52",r.totalVendido()); dinero("156.17",r.promedioVenta()); dinero("200",r.totalAnulado());
        dinero("100.02",r.efectivo()); dinero("368.50",r.tarjeta()); dinero("0",r.transferencia());
        var productos=repository.productos(f);
        assertEquals(List.of(10L,11L),productos.stream().map(p->p.id()).toList());
        assertEquals(5,productos.getFirst().unidades());
        assertEquals(1,productos.get(1).unidades());
    }
    @Test void agrupaEnDiasOMesesDeManaguaIncluyendoElUltimoInstanteDelMes() {
        var f=filtro("","","%%");
        var dias=repository.periodos(f,false);
        assertEquals(List.of(LocalDate.of(2026,11,1),LocalDate.of(2026,11,30)),dias.stream().map(p->p.fecha()).toList());
        dinero("100.02",dias.getFirst().total()); dinero("368.50",dias.get(1).total());
        var meses=repository.periodos(f,true);
        assertEquals(1,meses.size()); assertEquals(3,meses.getFirst().ventas()); dinero("468.52",meses.getFirst().total());
    }
    @Test void filtraMetodoEstadoPersonalYNoInterpretaComodinesLiterales() {
        var tarjeta=repository.resumen(filtro("TARJETA","","%%"));
        assertEquals(1,tarjeta.completadas()); dinero("368.50",tarjeta.totalVendido());
        var anulado=filtro("","ANULADA","%%");
        assertEquals(1,repository.resumen(anulado).anuladas());
        dinero("0",repository.resumen(anulado).totalVendido());
        assertTrue(repository.periodos(anulado,false).isEmpty()); assertTrue(repository.productos(anulado).isEmpty());
        assertEquals(2,repository.resumen(filtro("","","%pérez%")).completadas());
        var ninguno=repository.resumen(filtro("","","%ana!%!_%"));
        assertEquals(0,ninguno.completadas()); dinero("0",ninguno.promedioVenta());
    }
    @Test void paginaElDetalleSinCambiarLosTotalesNiIncluirOtraSucursal() {
        var f=filtro("","","%%");
        assertEquals(List.of(2L,3L),repository.filas(f,0,2).stream().map(v->v.id()).toList());
        assertEquals(List.of(7L,1L),repository.filas(f,1,2).stream().map(v->v.id()).toList());
        assertEquals("Cliente de prueba",repository.filas(f,1,2).get(1).cliente());
        dinero("468.52",repository.resumen(f).totalVendido());
    }
}
