import { Home, ArrowLeftRight, Boxes, History, PanelsTopLeft } from "lucide-react";

export const navItems = [
  { title: "Inicio", short: "Inicio", url: "/", icon: Home },
  { title: "Registrar movimiento", short: "Registrar", url: "/registrar-movimiento", icon: ArrowLeftRight },
  { title: "Consultar inventario", short: "Inventario", url: "/inventario", icon: Boxes },
  { title: "Historial general", short: "Historial", url: "/historial", icon: History },
  { title: "Salidas por tablero", short: "Tableros", url: "/salidas-por-tablero", icon: PanelsTopLeft },
] as const;
