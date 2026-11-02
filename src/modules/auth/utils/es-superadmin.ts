type UsuarioConRol = {
  rol?: string | { nombre?: string } | null;
};

export function esSuperadmin(
  usuario: UsuarioConRol | null | undefined,
): boolean {
  const nombre =
    typeof usuario?.rol === 'string'
      ? usuario.rol
      : usuario?.rol?.nombre;

  return nombre?.trim().toUpperCase() === 'SUPERADMIN';
}
