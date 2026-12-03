import { getRegionByColor, isAmbiguousPurple, isSpanningPath } from '@/data/regionColorMapping';

export const CAMPO_GRANDE_CELEIRO_Y_THRESHOLD = 650;

export interface SvgBounds {
  y: number;
  height: number;
}

export function normalizeSvgColor(fill: string | null): string {
  return (fill || '').replace('#', '').trim().toUpperCase();
}

/**
 * Cada path recebe uma única região. A posição do clique nunca redefine essa
 * classificação, evitando que uma região vizinha seja acesa no mesmo elemento.
 */
export function resolvePathRegion(fill: string | null, bounds: SvgBounds): string | null {
  const color = normalizeSvgColor(fill);
  if (!color || color === 'NONE' || isSpanningPath(color)) return null;

  const slug = getRegionByColor(color);
  if (!slug) return null;
  if (!isAmbiguousPurple(color)) return slug;

  const centerY = bounds.y + bounds.height / 2;
  return centerY > CAMPO_GRANDE_CELEIRO_Y_THRESHOLD ? 'celeiro-ms' : 'campo-grande-ipes';
}

export function annotateSvgRegions(svg: SVGSVGElement): void {
  svg.querySelectorAll('[data-region]').forEach((element) => {
    element.removeAttribute('data-region');
    (element as SVGElement).style.removeProperty('filter');
    (element as SVGElement).style.removeProperty('opacity');
  });

  svg.querySelectorAll<SVGGElement>('g[fill]').forEach((group) => {
    const fill = group.getAttribute('fill');
    group.querySelectorAll<SVGPathElement>('path').forEach((path) => {
      let region: string | null = null;
      try {
        region = resolvePathRegion(fill, path.getBBox());
      } catch {
        region = null;
      }

      if (region) {
        path.setAttribute('data-region', region);
        path.style.cursor = 'pointer';
      } else {
        path.style.removeProperty('cursor');
      }
    });
  });
}

export function highlightSvgRegion(svg: SVGSVGElement, activeSlug: string | null): void {
  svg.querySelectorAll<SVGPathElement>('path[data-region]').forEach((path) => {
    const isActive = Boolean(activeSlug) && path.dataset.region === activeSlug;
    path.style.transition = 'filter 180ms ease, opacity 180ms ease';
    path.style.filter = isActive
      ? 'brightness(1.3) drop-shadow(0 0 7px rgba(255,255,255,0.85))'
      : activeSlug
        ? 'brightness(0.72)'
        : 'none';
    path.style.opacity = activeSlug && !isActive ? '0.78' : '1';
  });
}
