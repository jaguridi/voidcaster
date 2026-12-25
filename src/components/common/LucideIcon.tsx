import React from 'react';
import {
  Activity,
  Anchor,
  BatteryCharging,
  Bookmark,
  Bot,
  Bug,
  CircleGauge,
  Coins,
  Copy,
  Cpu,
  Crosshair,
  Droplets,
  EyeOff,
  Flame,
  Ghost,
  Hammer,
  Heart,
  HeartPulse,
  Layers,
  Radio,
  RotateCcw,
  Scan,
  Shield,
  ShieldCheck,
  ShieldHalf,
  ShoppingCart,
  Skull,
  Sparkles,
  Sword,
  Swords,
  Syringe,
  Target,
  Timer,
  TrendingUp,
  UserPlus,
  Waves,
  Zap
} from 'lucide-react';

/**
 * Icon resolution by name (talents, implants, classes, meta upgrades, sector
 * nodes and enemy intents carry icon names as plain strings).
 *
 * The map is explicit on purpose: a `import * as Lucide from 'lucide-react'`
 * registry defeats tree-shaking and drags the whole icon library (~800 KB) into
 * the bundle. Every name below is used as an `icon:` string somewhere in
 * `src/data`; when a new one is added there, add it here too — unknown names
 * fall back safely instead of crashing.
 */
export type IconComponent = React.ComponentType<{ className?: string }>;

export const ICON_MAP: Record<string, IconComponent> = {
  Activity,
  Anchor,
  BatteryCharging,
  Bookmark,
  Bot,
  Bug,
  CircleGauge,
  Coins,
  Copy,
  Cpu,
  Crosshair,
  Droplets,
  EyeOff,
  Flame,
  Ghost,
  Hammer,
  Heart,
  HeartPulse,
  Layers,
  Radio,
  RotateCcw,
  Scan,
  Shield,
  ShieldCheck,
  ShieldHalf,
  ShoppingCart,
  Skull,
  Sparkles,
  Sword,
  Swords,
  Syringe,
  Target,
  Timer,
  TrendingUp,
  UserPlus,
  Waves,
  Zap
};

export const resolveLucideIcon = (
  name: string | undefined,
  fallback: IconComponent = Sparkles as IconComponent
): IconComponent => {
  if (!name || !/^[A-Z]/.test(name)) return fallback;
  const candidate = ICON_MAP[name];
  if (candidate && (typeof candidate === 'function' || typeof candidate === 'object')) {
    return candidate;
  }
  return fallback;
};

interface LucideIconProps {
  name?: string;
  className?: string;
  fallback?: IconComponent;
}

export const LucideIcon: React.FC<LucideIconProps> = ({ name, className, fallback }) => {
  const Icon = resolveLucideIcon(name, fallback);
  return <Icon className={className} />;
};
