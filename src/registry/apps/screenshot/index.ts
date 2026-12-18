import React from 'react';
import { z } from 'zod';
import { defineApp, type AppModule } from '../../types';
import type { ScreenshotAppDef } from './schema';
import { screenshotLayout } from './layout';
import { ScreenshotApp } from './ScreenshotApp';

const noProps = z.object({});
const cache = new WeakMap<ScreenshotAppDef, AppModule>();

const titleCase = (s: string) => s.replace(/(^|-)([a-z])/g, (_, d: string, c: string) => (d ? ' ' : '') + c.toUpperCase());

/**
 * Turns a screenshot app definition (data) into an app module, so the engine,
 * gestures and camera treat Simple apps exactly like coded ones. Hotspots
 * become targets with the same names.
 */
export const screenshotAppModule = (def: ScreenshotAppDef): AppModule => {
  const hit = cache.get(def);
  if (hit) return hit;
  const layout = screenshotLayout(def);
  const firstInput = def.hotspots.find((h) => h.textStyle);
  const mod = defineApp<Record<string, never>>({
    id: def.id,
    label: def.label,
    modes: ['simple'],
    styles: def.images.map((i) => ({ id: i.style, label: titleCase(i.style) })),
    schema: noProps as unknown as z.ZodType<Record<string, never>>,
    defaultProps: {},
    targets: def.hotspots.map((h) => ({ name: h.name, kind: h.kind, label: h.name })),
    layout: () => layout,
    // The caret takes the colour of the text typed into that input.
    caretColour: (_style, target) =>
      def.hotspots.find((h) => h.name === target)?.textStyle?.color ?? firstInput?.textStyle?.color ?? '#1f6feb',
    Component: (p) => React.createElement(ScreenshotApp, { ...p, def }),
  });
  cache.set(def, mod);
  return mod;
};
