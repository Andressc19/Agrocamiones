/** Analiza imports reales; las convenciones de rutas de Next.js no son aristas de imports. */
module.exports = {
  forbidden: [
    { name: "no-circular", severity: "warn", from: {}, to: { circular: true } },
    { name: "no-unresolved", severity: "error", from: {}, to: { couldNotResolve: true } },
    {
      name: "no-private-database-in-shared-ui",
      severity: "error",
      comment: "La interfaz genérica recibe datos por props y no consulta la base de datos.",
      from: { path: "^components/ui/" },
      to: { path: "^lib/(db|users/access|catalog/queries|quotes/queries)" },
    },
  ],
  options: {
    includeOnly: "^(app|components|lib)/",
    doNotFollow: { path: "node_modules" },
    exclude: "(^|/)(node_modules|\\.next|\\.local-storage)/",
    tsConfig: { fileName: "tsconfig.json" },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      extensions: [".js", ".jsx", ".ts", ".tsx", ".json", ".css"],
      conditionNames: ["import", "require", "node", "default"],
    },
    reporterOptions: { dot: { collapsePattern: "^(app/[^/]+|components/[^/]+|lib/[^/]+)" } },
  },
};
