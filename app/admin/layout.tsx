"use client";

import { AppShell } from "@/components/app-shell";
import { Award, BookOpen, Calculator, Globe, Inbox, LayoutDashboard, UserPlus, Users } from "lucide-react";

const adminNav = [
  { name: "Panel", href: "/admin", icon: LayoutDashboard },
  { name: "Sitio web", href: "/admin/sitio/inicio", icon: Globe },
  { name: "Usuarios", href: "/admin/usuarios", icon: UserPlus },
  { name: "Cursos", href: "/admin/cursos", icon: BookOpen },
  { name: "Diplomas", href: "/admin/diplomas", icon: Award },
  { name: "Cotizaciones", href: "/admin/cotizaciones", icon: Calculator },
  { name: "Matrículas", href: "/admin/matriculas", icon: Users },
  { name: "Contacto", href: "/admin/contactos", icon: Inbox },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell
      basePath="/admin"
      navigation={adminNav}
      brandTitle="EduKids Admin"
      brandSubtitle="Campus virtual"
      brandLogo="/assets/logo-edukids.png"
      logoutPath="/campus/login"
    >
      {children}
    </AppShell>
  );
}
