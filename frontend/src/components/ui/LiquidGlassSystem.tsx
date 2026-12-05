import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export type LiquidGlassConfig = {
  button?: boolean;
  floating?: boolean;
  blurAmount: number;
  refraction: number;
  chromAberration: number;
  edgeHighlight?: number;
  specular?: number;
  fresnel?: number;
  cornerRadius: number;
  zRadius: number;
  opacity?: number;
  tintStrength?: number;
  shadowOpacity?: number;
  shadowSpread?: number;
};

type GlassInstance = {
  destroy: () => void;
  markChanged: (element?: HTMLElement) => void;
  fps?: number;
};

type LiquidGlassApi = {
  init: (options: { root: HTMLElement; glassElements: HTMLElement[] }) => Promise<GlassInstance>;
};

export const LIQUID_GLASS_PRESETS: Record<"panel" | "navbar" | "button" | "floatingPill", LiquidGlassConfig> = {
  panel: {
    blurAmount: 0.28, refraction: 0.72, chromAberration: 0.05, edgeHighlight: 0.08,
    specular: 0.15, fresnel: 1, cornerRadius: 24, zRadius: 36, opacity: 0.96,
    tintStrength: 0.04, shadowOpacity: 0.28, shadowSpread: 12,
  },
  navbar: {
    blurAmount: 0.35, refraction: 0.65, chromAberration: 0.04, edgeHighlight: 0.1,
    specular: 0.2, fresnel: 1, cornerRadius: 32, zRadius: 28, opacity: 0.95,
    shadowOpacity: 0.32, shadowSpread: 14,
  },
  button: {
    button: true, blurAmount: 0.18, refraction: 0.8, chromAberration: 0.06, edgeHighlight: 0.12,
    specular: 0.3, fresnel: 1, cornerRadius: 999, zRadius: 24, shadowOpacity: 0.25,
  },
  floatingPill: {
    floating: true, blurAmount: 0.25, refraction: 0.75, chromAberration: 0.05,
    cornerRadius: 40, zRadius: 40,
  },
};

const SELECTOR_PRESETS: Array<{ selector: string; preset: keyof typeof LIQUID_GLASS_PRESETS; priority: number }> = [
  { selector: ".tf-sidebar, .tf-mobile-nav, .tf-glass-toast", preset: "navbar", priority: 0 },
  { selector: "[data-liquid-glass], .tf-glass-surface", preset: "panel", priority: 1 },
  { selector: '[data-glass-preset="floatingPill"], .tf-glass-hud', preset: "floatingPill", priority: 1 },
  { selector: ".card", preset: "panel", priority: 2 },
  { selector: ".btn-primary", preset: "button", priority: 3 },
];
const MAX_ACTIVE_GLASS_ROOTS = 4;
const CDN_URL = "https://cdn.jsdelivr.net/npm/@ybouane/liquidglass/dist/index.js";

let apiPromise: Promise<LiquidGlassApi> | undefined;
const activeInstances = new Set<{ root: HTMLElement; instance: GlassInstance }>();

function loadLiquidGlass(): Promise<LiquidGlassApi> {
  if (!apiPromise) {
    const importFromUrl = new Function("url", "return import(url)") as (url: string) => Promise<{ LiquidGlass: LiquidGlassApi }>;
    apiPromise = importFromUrl(CDN_URL).then((module) => module.LiquidGlass);
  }
  return apiPromise;
}

export function markLiquidGlassChanged(element: HTMLElement) {
  for (const entry of activeInstances) {
    if (entry.root.contains(element)) entry.instance.markChanged(element);
  }
}

type Session = {
  root: HTMLElement;
  elements: HTMLElement[];
  cancelled: boolean;
  instance?: GlassInstance;
  scene: HTMLDivElement;
  originalRootPosition: string;
  originalRootIsolation: string;
  siblingStyles: Array<{ element: HTMLElement; position: string; zIndex: string }>;
  elementStyles: Array<{ element: HTMLElement; position: string; zIndex: string; config: string | undefined }>;
};

function isVisible(element: HTMLElement) {
  const style = getComputedStyle(element);
  return style.display !== "none" && style.visibility !== "hidden" && element.getBoundingClientRect().width > 0;
}

export function LiquidGlassRuntime() {
  const { pathname } = useLocation();

  useEffect(() => {
    const host = document.getElementById("root");
    if (!host || !("WebGLRenderingContext" in window)) return;

    const sessions = new Map<HTMLElement, Session>();
    let scanFrame = 0;
    let stopped = false;

    const dispose = (session: Session) => {
      session.cancelled = true;
      if (session.instance) {
        for (const entry of [...activeInstances]) {
          if (entry.root === session.root) activeInstances.delete(entry);
        }
        session.instance.destroy();
      }
      if (session.root.style.position === "relative") session.root.style.position = session.originalRootPosition;
      session.root.style.isolation = session.originalRootIsolation;
      for (const { element, position, zIndex } of session.siblingStyles) {
        if (element.isConnected) {
          element.style.position = position;
          element.style.zIndex = zIndex;
        }
      }
      for (const { element, position, zIndex, config } of session.elementStyles) {
        element.style.position = position;
        element.style.zIndex = zIndex;
        if (config === undefined) delete element.dataset.config;
        else element.dataset.config = config;
      }
      session.scene.remove();
    };

    const start = (root: HTMLElement, elements: HTMLElement[], presets: Map<HTMLElement, keyof typeof LIQUID_GLASS_PRESETS>) => {
      const scene = document.createElement("div");
      scene.className = "tf-liquid-scene";
      scene.setAttribute("aria-hidden", "true");
      const originalRootPosition = root.style.position;
      const originalRootIsolation = root.style.isolation;
      const siblingStyles = [...root.children].filter((child): child is HTMLElement => child instanceof HTMLElement).map((element) => ({
        element,
        position: element.style.position,
        zIndex: element.style.zIndex,
      }));
      if (getComputedStyle(root).position === "static") root.style.position = "relative";
      root.style.isolation = "isolate";
      for (const { element } of siblingStyles) {
        if (getComputedStyle(element).position === "static") element.style.position = "relative";
        if (getComputedStyle(element).zIndex === "auto") element.style.zIndex = "1";
      }
      const elementStyles = elements.map((element) => ({
        element,
        position: element.style.position,
        zIndex: element.style.zIndex,
        config: element.dataset.config,
      }));
      root.prepend(scene);

      for (const element of elements) {
        if (getComputedStyle(element).position === "static") element.style.position = "relative";
        if (getComputedStyle(element).zIndex === "auto") element.style.zIndex = "1";
        const current = element.dataset.config;
        if (!current) element.dataset.config = JSON.stringify(LIQUID_GLASS_PRESETS[presets.get(element) ?? "panel"]);
        element.querySelectorAll<HTMLImageElement>("img").forEach((image) => image.crossOrigin = "anonymous");
      }

      const session: Session = { root, elements, cancelled: false, scene, originalRootPosition, originalRootIsolation, siblingStyles, elementStyles };
      sessions.set(root, session);

      void document.fonts.ready.then(loadLiquidGlass).then(async (LiquidGlass) => {
        if (session.cancelled || stopped) return;
        const instance = await LiquidGlass.init({ root, glassElements: elements });
        if (session.cancelled || stopped) {
          instance.destroy();
          return;
        }
        session.instance = instance;
        activeInstances.add({ root, instance });
      }).catch(() => {
        // The shared translucent CSS treatment remains active if WebGL or the CDN is unavailable.
      });
    };

    const scan = () => {
      scanFrame = 0;
      if (stopped) return;
      const groups = new Map<HTMLElement, { elements: HTMLElement[]; presets: Map<HTMLElement, keyof typeof LIQUID_GLASS_PRESETS>; priority: number }>();
      for (const { selector, preset, priority } of SELECTOR_PRESETS) {
        host.querySelectorAll<HTMLElement>(selector).forEach((element) => {
          const root = element.parentElement;
          if (!root || !isVisible(element)) return;
          const rootStyle = getComputedStyle(root);
          if (rootStyle.overflowX === "hidden" || rootStyle.overflowX === "clip" ||
              rootStyle.overflowY === "hidden" || rootStyle.overflowY === "clip") return;
          // Avoid overlapping WebGL roots when a card is embedded in another card.
          if (root.closest(".card")) return;
          const group = groups.get(root);
          if (group) {
            if (!group.elements.includes(element)) group.elements.push(element);
            group.presets.set(element, preset);
            if (priority < group.priority) {
              group.priority = priority;
            }
          } else {
            groups.set(root, { elements: [element], presets: new Map([[element, preset]]), priority });
          }
        });
      }

      const selected = [...groups.entries()]
        .sort((a, b) => a[1].priority - b[1].priority)
        .slice(0, MAX_ACTIVE_GLASS_ROOTS);
      const selectedRoots = new Set(selected.map(([root]) => root));

      for (const [root, session] of sessions) {
        const current = selected.find(([candidate]) => candidate === root)?.[1];
        if (!selectedRoots.has(root) || !current || current.elements.length !== session.elements.length ||
            current.elements.some((element, index) => element !== session.elements[index])) {
          dispose(session);
          sessions.delete(root);
        }
      }
      for (const [root, group] of selected) {
        if (!sessions.has(root)) start(root, group.elements, group.presets);
      }
    };

    const scheduleScan = () => {
      if (!scanFrame) scanFrame = requestAnimationFrame(scan);
    };
    const observer = new MutationObserver(scheduleScan);
    observer.observe(host, { childList: true, subtree: true });
    window.addEventListener("resize", scheduleScan);
    scheduleScan();

    return () => {
      stopped = true;
      observer.disconnect();
      window.removeEventListener("resize", scheduleScan);
      if (scanFrame) cancelAnimationFrame(scanFrame);
      sessions.forEach(dispose);
      sessions.clear();
    };
  }, [pathname]);

  return null;
}
