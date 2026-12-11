import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

type Rgb = [number, number, number];

/** Convierte oklch() a sRGB lineal para poder medir el contraste WCAG real de los tokens. */
function oklchToLinearSrgb(L: number, C: number, h: number): Rgb {
  const hr = (h * Math.PI) / 180;
  const a = C * Math.cos(hr);
  const b = C * Math.sin(hr);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  return [
    clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    clamp(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s),
  ];
}

function luminance([r, g, b]: Rgb): number {
  const ch = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

function contrast(a: Rgb, b: Rgb): number {
  const la = luminance(a);
  const lb = luminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

const css = readFileSync("src/styles.css", "utf8");

function block(selector: string): string {
  const m = new RegExp(`^${selector.replace(/\./g, "\\.")}\\s*\\{([^}]*)\\}`, "m").exec(css);
  const body = m?.[1];
  if (body === undefined) throw new Error(`No se encontró el bloque ${selector} en src/styles.css`);
  return body;
}

function token(scope: string, name: string): Rgb {
  const m = new RegExp(`${name}\\s*:\\s*oklch\\(\\s*([\\d.]+)\\s+([\\d.]+)\\s+([\\d.]+)`).exec(scope);
  const L = m?.[1];
  const C = m?.[2];
  const h = m?.[3];
  if (L === undefined || C === undefined || h === undefined) {
    throw new Error(`Falta el token ${name} en oklch() dentro del bloque`);
  }
  return oklchToLinearSrgb(Number(L), Number(C), Number(h));
}

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(p) ? [p] : [];
  });

const AA_TEXT = 4.5;

const SURFACES = [
  "--background",
  "--panel",
  "--panel-raised",
  "--card",
  "--popover",
  "--muted",
  "--accent",
  "--menu-bg",
] as const;

describe("contraste de accesibilidad", () => {
  for (const theme of [
    { name: "oscuro", selector: ":root" },
    { name: "claro", selector: ":root.light" },
  ]) {
    it(`el texto secundario supera 4,5:1 sobre todas las superficies del tema ${theme.name}`, () => {
      const scope = block(theme.selector);
      const fg = token(scope, "--muted-foreground");
      for (const surface of SURFACES) {
        expect(contrast(fg, token(scope, surface)), `${theme.name}: --muted-foreground sobre ${surface}`).toBeGreaterThanOrEqual(AA_TEXT);
      }
    });

    it(`el texto principal y la etiqueta del menú superan 4,5:1 en el tema ${theme.name}`, () => {
      const scope = block(theme.selector);
      expect(contrast(token(scope, "--foreground"), token(scope, "--panel"))).toBeGreaterThanOrEqual(AA_TEXT);
      expect(contrast(token(scope, "--ice-label"), token(scope, "--menu-bg"))).toBeGreaterThanOrEqual(AA_TEXT);
    });

    it(`los iconos del menú superan 3:1 en el tema ${theme.name}`, () => {
      const scope = block(theme.selector);
      expect(contrast(token(scope, "--ice"), token(scope, "--bubble"))).toBeGreaterThanOrEqual(3);
    });
  }

  it("registra la etiqueta del menú como token de Tailwind", () => {
    expect(css).toContain("--color-ice-label: var(--ice-label);");
  });

  it("permite ampliar la pantalla", () => {
    const root = readFileSync("src/routes/__root.tsx", "utf8");
    expect(root).not.toContain("user-scalable=no");
    expect(root).not.toContain("maximum-scale");
  });

  it("no deja texto con opacidad por debajo del mínimo de contraste", () => {
    const offenders: string[] = [];
    for (const f of files("src")) {
      const m = readFileSync(f, "utf8").match(/text-(?:ice|muted-foreground|foreground|amber-foreground|run|lcd-foreground|screen-foreground)\/\d+/g);
      if (m) offenders.push(`${f}: ${m.join(", ")}`);
    }
    expect(offenders).toEqual([]);
  });
});
