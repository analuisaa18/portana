/** "Projetos Gráficos" → "projetos-graficos" (sem acentos, só a-z, 0-9 e hífen). */
export const slugify = (value: string): string =>
  (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
