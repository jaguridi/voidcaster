// Player-facing Spanish names for the typed ids shared by every screen.
import type { CardKeyword, CardRarity, CardType, EnergyType, TargetType } from '../types/game';

export const CARD_TYPE_LABEL: Record<CardType, string> = {
  ATTACK: 'Ataque', PROTOCOL: 'Protocolo', DEPLOYABLE: 'Desplegable', TACTICAL: 'Táctica', IMPLANT: 'Implante', MALWARE: 'Malware'
};
export const RARITY_LABEL: Record<CardRarity, string> = { COMMON: 'Común', UNCOMMON: 'Infrecuente', RARE: 'Rara', LEGENDARY: 'Legendaria' };
export const ENERGY_LABEL: Record<EnergyType, string> = { KINETIC: 'Cinética', PLASMA: 'Plasma', CYBER: 'Cíber', VOID: 'Vacío', NEUTRAL: 'Neutral' };
export const ENERGY_COLOR: Record<EnergyType, string> = {
  KINETIC: 'var(--e-kinetic)', PLASMA: 'var(--e-plasma)', CYBER: 'var(--e-cyber)', VOID: 'var(--e-void)', NEUTRAL: 'var(--e-neutral)'
};
export const RARITY_COLOR: Record<CardRarity, string> = { COMMON: '#a9b0b6', UNCOMMON: '#8fd3e8', RARE: '#efbf6c', LEGENDARY: '#ff8a5c' };
export const KEYWORD_LABEL: Record<CardKeyword, string> = {
  RETAIN: 'Retener', PURGE: 'Purga', OVERCHARGE: 'Sobrecarga', COMBO: 'Combo', SURGE: 'Oleada', EXECUTE: 'Ejecutar', SIPHON: 'Sifón', PIERCE: 'Perforante', ECHO: 'Eco'
};
export const TARGET_LABEL: Record<TargetType, string> = { ENEMY: 'Un enemigo', ALL_ENEMIES: 'Todos los enemigos', SELF: 'Tú' };
