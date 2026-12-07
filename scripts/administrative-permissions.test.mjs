import { test } from "node:test";
import assert from "node:assert/strict";
import { validatePermissions } from "../lib/users/permissions.ts";

test("rechaza permisos inventados o privilegios de administración de usuarios", () => {
  assert.equal(validatePermissions(["usuarios.editar"]), null);
  assert.equal(validatePermissions(["admin"]), null);
  assert.equal(validatePermissions([]), null);
});

test("exige consulta en el mismo módulo antes de permitir cambios", () => {
  assert.equal(validatePermissions(["productos.crear"]), null);
  assert.equal(validatePermissions(["productos.ver", "cotizaciones.editar"]), null);
  assert.deepEqual(validatePermissions(["productos.ver", "productos.editar"]), ["productos.ver", "productos.editar"]);
});

test("permite consulta sin modificación y elimina duplicados", () => {
  assert.deepEqual(validatePermissions(["productos.ver", "productos.ver"]), ["productos.ver"]);
  assert.deepEqual(validatePermissions(["cotizaciones.ver", "configuracion.ver"]), ["cotizaciones.ver", "configuracion.ver"]);
});
