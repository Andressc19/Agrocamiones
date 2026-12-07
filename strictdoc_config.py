"""Configura StrictDoc local; las HU vigentes conservan sus identificadores originales."""

from pathlib import Path

from strictdoc.core.project_config import ProjectConfig, ProjectConfigDefault


def create_config():
    """Expone requisitos y referencias a archivos, sin publicar datos ni credenciales."""
    root = Path(__file__).resolve().parent
    # Los comodines de StrictDoc 0.33 no incluyen corchetes: declarar estas rutas literalmente.
    dynamic_routes = [
        "/" + folder.relative_to(root).as_posix().replace("[", r"\[").replace("]", r"\]").replace(".", "[.]") + "/**"
        for folder in (root / "app").rglob("*")
        if folder.is_dir() and "[" in folder.name
    ]
    return ProjectConfig(
        project_title="Agrocamiones — HU y evidencia de implementación",
        source_root_path=str(root),
        include_source_paths=["/app/**", "/components/**", "/lib/**", "/scripts/**", *dynamic_routes],
        exclude_source_paths=["/node_modules/**", "/.next/**", "/.local-storage/**", "/.git/**", "/public/**"],
        project_features=[
            *ProjectConfigDefault.DEFAULT_FEATURES,
            "PROJECT_STATISTICS_SCREEN",
            "TREE_MAP_SCREEN",
            "REQUIREMENT_TO_SOURCE_TRACEABILITY",
        ],
        server_host="127.0.0.1",
        server_port=5111,
        dir_for_sdoc_cache=".local-storage/observability/strictdoc-cache",
    )
