import {
  Armchair, Battery, Bolt, Box, Bus, Cable, Car, CircleDot, Cog, Construction, Container, Cpu,
  Cylinder, Disc, Drill, Droplet, Fan, Flame, Forklift, Fuel, Funnel, Gauge, Hammer, Layers,
  Lightbulb, Nut, Package, Plug, Shield, Snowflake, Thermometer, Tractor, Truck, Wind, Wrench,
  type LucideIcon,
} from "lucide-react";

/**
 * Íconos que se pueden asignar a una categoría. En la base de datos se guarda la clave (por ejemplo "truck"),
 * no el componente. El servidor solo acepta claves de esta lista.
 */
export const CATEGORY_ICONS = {
  truck: { label: "Camión", Icon: Truck },
  tractor: { label: "Tractor", Icon: Tractor },
  bus: { label: "Bus", Icon: Bus },
  car: { label: "Vehículo", Icon: Car },
  forklift: { label: "Montacargas", Icon: Forklift },
  container: { label: "Contenedor", Icon: Container },
  cog: { label: "Engranaje", Icon: Cog },
  wrench: { label: "Llave", Icon: Wrench },
  hammer: { label: "Martillo", Icon: Hammer },
  drill: { label: "Taladro", Icon: Drill },
  nut: { label: "Tuerca", Icon: Nut },
  bolt: { label: "Perno", Icon: Bolt },
  disc: { label: "Disco o freno", Icon: Disc },
  "circle-dot": { label: "Rodamiento", Icon: CircleDot },
  cylinder: { label: "Cilindro", Icon: Cylinder },
  gauge: { label: "Medidor", Icon: Gauge },
  fuel: { label: "Combustible", Icon: Fuel },
  droplet: { label: "Aceite o líquido", Icon: Droplet },
  funnel: { label: "Filtro", Icon: Funnel },
  flame: { label: "Motor o calor", Icon: Flame },
  thermometer: { label: "Temperatura", Icon: Thermometer },
  snowflake: { label: "Refrigeración", Icon: Snowflake },
  fan: { label: "Ventilador", Icon: Fan },
  wind: { label: "Aire", Icon: Wind },
  battery: { label: "Batería", Icon: Battery },
  plug: { label: "Conector", Icon: Plug },
  cable: { label: "Cable", Icon: Cable },
  lightbulb: { label: "Iluminación", Icon: Lightbulb },
  cpu: { label: "Electrónica", Icon: Cpu },
  shield: { label: "Protección", Icon: Shield },
  armchair: { label: "Cabina o asiento", Icon: Armchair },
  construction: { label: "Construcción", Icon: Construction },
  layers: { label: "Carrocería", Icon: Layers },
  package: { label: "Repuesto", Icon: Package },
  box: { label: "Accesorio", Icon: Box },
} as const satisfies Record<string, { label: string; Icon: LucideIcon }>;

export type CategoryIconName = keyof typeof CATEGORY_ICONS;

/** Indica si un valor recibido del formulario es una clave de ícono permitida. */
export function isCategoryIconName(value: unknown): value is CategoryIconName {
  return typeof value === "string" && Object.hasOwn(CATEGORY_ICONS, value);
}

/** Resuelve el icono configurado; usa Package cuando no hay una clave válida. */
export function getCategoryIcon(value: unknown): LucideIcon {
  return isCategoryIconName(value) ? CATEGORY_ICONS[value].Icon : Package;
}

/** Lista de opciones lista para pasar al componente IconSelector. */
export const CATEGORY_ICON_OPTIONS = Object.entries(CATEGORY_ICONS).map(([value, { label, Icon }]) => ({ value, label, Icon }));
