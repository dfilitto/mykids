export const FONTS = {
  regular: 'Nunito_500Medium',
  semiBold: 'Nunito_700Bold',
  bold: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
};

export const CHILD_THEMES = [
  {
    key: 'purple',
    label: 'Roxo Mágico',
    primary: '#7C3AED',
    dark: '#4C1D95',
    soft: '#F3E8FF',
    gradient: ['#7C3AED', '#4F46E5', '#2563EB'],
  },
  {
    key: 'blue',
    label: 'Azul Espacial',
    primary: '#2563EB',
    dark: '#1E3A8A',
    soft: '#DBEAFE',
    gradient: ['#1D4ED8', '#0284C7', '#06B6D4'],
  },
  {
    key: 'pink',
    label: 'Rosa Estrela',
    primary: '#DB2777',
    dark: '#831843',
    soft: '#FCE7F3',
    gradient: ['#EC4899', '#A855F7', '#7C3AED'],
  },
  {
    key: 'green',
    label: 'Verde Aventura',
    primary: '#059669',
    dark: '#064E3B',
    soft: '#D1FAE5',
    gradient: ['#059669', '#0D9488', '#0284C7'],
  },
  {
    key: 'orange',
    label: 'Laranja Solar',
    primary: '#EA580C',
    dark: '#9A3412',
    soft: '#FFEDD5',
    gradient: ['#FF6B00', '#F97316', '#F59E0B'],
  },
];

export const PIGGY_MASCOTS = [
  {
    key: 'piggy_classic',
    label: 'Clássico',
    bg: '#5B21B6',
    ring: '#FBBF24',
    image: require('../../assets/piggies/piggy_classic.jpg'),
  },
  {
    key: 'piggy_royal',
    label: 'Real',
    bg: '#7E22CE',
    ring: '#F59E0B',
    image: require('../../assets/piggies/piggy_royal.jpg'),
  },
  {
    key: 'piggy_astronaut',
    label: 'Astronauta',
    bg: '#1D4ED8',
    ring: '#38BDF8',
    image: require('../../assets/piggies/piggy_astronaut.jpg'),
  },
  {
    key: 'piggy_ninja',
    label: 'Ninja',
    bg: '#B91C1C',
    ring: '#FB923C',
    image: require('../../assets/piggies/piggy_ninja.jpg'),
  },
  {
    key: 'piggy_unicorn',
    label: 'Unicórnio',
    bg: '#DB2777',
    ring: '#E879F9',
    image: require('../../assets/piggies/piggy_unicorn.jpg'),
  },
  {
    key: 'piggy_hero',
    label: 'Super-Herói',
    bg: '#0284C7',
    ring: '#EF4444',
    image: require('../../assets/piggies/piggy_hero.jpg'),
  },
];

export const APP_WALLPAPERS = [
  {
    key: 'wall_none',
    label: 'Limpo',
    type: 'solid',
    bg: '#F6F8FC',
    previewColors: ['#F8FAFC', '#E2E8F0'],
  },
  {
    key: 'wall_galaxy',
    label: 'Galáxia',
    type: 'image',
    image: require('../../assets/wallpapers/wall_galaxy.jpg'),
    scrim: 'rgba(255,255,255,0.34)',
    previewColors: ['#EDE9FE', '#FCE7F3'],
  },
  {
    key: 'wall_clouds',
    label: 'Nuvens',
    type: 'image',
    image: require('../../assets/wallpapers/wall_clouds.jpg'),
    scrim: 'rgba(255,255,255,0.30)',
    previewColors: ['#DBEAFE', '#FFEDD5'],
  },
  {
    key: 'wall_mint',
    label: 'Menta',
    type: 'gradient',
    colors: ['#ECFDF5', '#F0FDFA', '#E0F2FE'],
    previewColors: ['#A7F3D0', '#BAE6FD'],
  },
  {
    key: 'wall_sunset',
    label: 'Pôr do Sol',
    type: 'gradient',
    colors: ['#FFF7ED', '#FEF3C7', '#FCE7F3'],
    previewColors: ['#FED7AA', '#FBCFE8'],
  },
];

export const COLORS = {
  // Base neutra limpa
  background: '#F6F8FC',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF2FF',
  border: '#E2E8F0',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',

  // Modo Responsavel (Indigo / Ardosia confiavel)
  parentPrimary: '#4F46E5',
  parentPrimaryDark: '#3730A3',
  parentSoft: '#EEF2FF',

  // Modo Crianca (Vibrante / Gamificado)
  childPrimary: '#7C3AED',
  childPrimaryDark: '#5B21B6',
  childSoft: '#F3E8FF',
  childBg: '#F8F5FF',

  // Acentos gamificacao & financas
  coin: '#F59E0B',
  coinSoft: '#FEF3C7',
  coinDark: '#B45309',
  xp: '#06B6D4',
  xpSoft: '#CFFAFE',
  streak: '#F97316',
  streakSoft: '#FFEDD5',

  // Status
  success: '#10B981',
  successSoft: '#D1FAE5',
  warning: '#F59E0B',
  warningSoft: '#FEF3C7',
  danger: '#EF4444',
  dangerSoft: '#FEE2E2',
  info: '#3B82F6',
  infoSoft: '#DBEAFE',
};

export const AVATARS = [
  // Fantasia & Herois (estilo Crunchyroll / Anime)
  {
    key: 'fantasy_warrior',
    category: 'fantasy',
    label: 'Guerreiro',
    emoji: '⚔️',
    bg: '#1E40AF',
    ring: '#3B82F6',
    image: require('../../assets/avatars/fantasy_warrior.jpg'),
  },
  {
    key: 'fantasy_heroine',
    category: 'fantasy',
    label: 'Heroína',
    emoji: '⚡',
    bg: '#9D174D',
    ring: '#EC4899',
    image: require('../../assets/avatars/fantasy_heroine.jpg'),
  },
  {
    key: 'fantasy_fairy',
    category: 'fantasy',
    label: 'Fada',
    emoji: '✨',
    bg: '#6B21A8',
    ring: '#A855F7',
    image: require('../../assets/avatars/fantasy_fairy.jpg'),
  },
  {
    key: 'fantasy_wizard',
    category: 'fantasy',
    label: 'Mago',
    emoji: '🔮',
    bg: '#312E81',
    ring: '#6366F1',
    image: require('../../assets/avatars/fantasy_wizard.jpg'),
  },
  {
    key: 'fantasy_ninja',
    category: 'fantasy',
    label: 'Ninja',
    emoji: '⭐',
    bg: '#1E293B',
    ring: '#EF4444',
    image: require('../../assets/avatars/fantasy_ninja.jpg'),
  },
  {
    key: 'fantasy_princess',
    category: 'fantasy',
    label: 'Princesa',
    emoji: '👑',
    bg: '#B45309',
    ring: '#F59E0B',
    image: require('../../assets/avatars/fantasy_princess.jpg'),
  },
  {
    key: 'fantasy_queen',
    category: 'fantasy',
    label: 'Princesa Real',
    emoji: '💎',
    bg: '#BE185D',
    ring: '#F472B6',
    image: require('../../assets/avatars/fantasy_queen.jpg'),
  },
  {
    key: 'fantasy_elf',
    category: 'fantasy',
    label: 'Elfo',
    emoji: '🏹',
    bg: '#065F46',
    ring: '#10B981',
    image: require('../../assets/avatars/fantasy_elf.jpg'),
  },
  {
    key: 'fantasy_astronaut',
    category: 'fantasy',
    label: 'Astronauta',
    emoji: '🚀',
    bg: '#1D4ED8',
    ring: '#38BDF8',
    image: require('../../assets/avatars/fantasy_astronaut.jpg'),
  },

  // Pessoas & Familia (estilo Netflix / Crunchyroll - 100% padronizados, masculino e feminino)
  {
    key: 'person_mom',
    category: 'people',
    label: 'Mãe',
    emoji: '💜',
    bg: '#6D28D9',
    ring: '#8B5CF6',
    image: require('../../assets/avatars/person_mom.jpg'),
  },
  {
    key: 'person_dad',
    category: 'people',
    label: 'Pai',
    emoji: '💙',
    bg: '#1D4ED8',
    ring: '#3B82F6',
    image: require('../../assets/avatars/person_dad.jpg'),
  },
  {
    key: 'person_girl',
    category: 'people',
    label: 'Menina',
    emoji: '🌸',
    bg: '#DB2777',
    ring: '#FB7185',
    image: require('../../assets/avatars/person_girl.jpg'),
  },
  {
    key: 'person_boy',
    category: 'people',
    label: 'Menino',
    emoji: '⚡',
    bg: '#0E7490',
    ring: '#06B6D4',
    image: require('../../assets/avatars/person_boy.jpg'),
  },
  {
    key: 'person_teen_girl',
    category: 'people',
    label: 'Jovem F',
    emoji: '✨',
    bg: '#7E22CE',
    ring: '#C026D3',
    image: require('../../assets/avatars/person_teen_girl.jpg'),
  },
  {
    key: 'person_teen_boy',
    category: 'people',
    label: 'Jovem M',
    emoji: '🎧',
    bg: '#047857',
    ring: '#10B981',
    image: require('../../assets/avatars/person_teen_boy.jpg'),
  },
  {
    key: 'person_grandma',
    category: 'people',
    label: 'Vovó',
    emoji: '💛',
    bg: '#B45309',
    ring: '#F59E0B',
    image: require('../../assets/avatars/person_grandma.jpg'),
  },
  {
    key: 'person_grandpa',
    category: 'people',
    label: 'Vovô',
    emoji: '🧡',
    bg: '#C2410C',
    ring: '#F97316',
    image: require('../../assets/avatars/person_grandpa.jpg'),
  },
];

const LEGACY_AVATAR_MAP = {
  avatar_astronaut: 'fantasy_astronaut',
  avatar_unicorn: 'fantasy_fairy',
  avatar_dino: 'fantasy_warrior',
  avatar_lion: 'fantasy_warrior',
  avatar_fox: 'fantasy_elf',
  avatar_panda: 'person_boy',
  avatar_rocket: 'fantasy_astronaut',
  avatar_cat: 'person_girl',
  fantasy_witch: 'fantasy_fairy',
  fantasy_elf_girl: 'fantasy_elf',
  fantasy_prince: 'fantasy_warrior',
  fantasy_mermaid: 'fantasy_queen',
  person_woman: 'person_mom',
  person_man: 'person_dad',
};

export const TASK_ICONS = [
  { key: 'task_bed', label: 'Cama', emoji: '🛏️', icon: 'bed', color: '#4F46E5', bg: '#EEF2FF' },
  { key: 'task_dishes', label: 'Louça', emoji: '🍽️', icon: 'restaurant', color: '#0284C7', bg: '#E0F2FE' },
  { key: 'task_study', label: 'Estudar', emoji: '📚', icon: 'book', color: '#7C3AED', bg: '#F3E8FF' },
  { key: 'task_broom', label: 'Arrumar', emoji: '🧹', icon: 'sparkles', color: '#EA580C', bg: '#FFEDD5' },
  { key: 'task_tooth', label: 'Higiene', emoji: '🪥', icon: 'water', color: '#0891B2', bg: '#CFFAFE' },
  { key: 'task_pet', label: 'Pet', emoji: '🐶', icon: 'paw', color: '#D97706', bg: '#FEF3C7' },
  { key: 'task_plant', label: 'Plantas', emoji: '🌱', icon: 'leaf', color: '#059669', bg: '#D1FAE5' },
  { key: 'task_star', label: 'Missão', emoji: '⭐', icon: 'star', color: '#DB2777', bg: '#FCE7F3' },
];

export const REWARD_ICONS = [
  { key: 'reward_trophy', label: 'Troféu', emoji: '🏆' },
  { key: 'reward_movie', label: 'Filme', emoji: '🎬' },
  { key: 'reward_icecream', label: 'Sorvete', emoji: '🍦' },
  { key: 'reward_pizza', label: 'Pizza', emoji: '🍕' },
  { key: 'reward_game', label: 'Jogo', emoji: '🎮' },
  { key: 'reward_park', label: 'Passeio', emoji: '🎢' },
  { key: 'reward_crown', label: 'Privilégio', emoji: '👑' },
  { key: 'reward_book', label: 'Livro', emoji: '📚' },
  { key: 'reward_camp', label: 'Cabana', emoji: '⛺' },
  { key: 'reward_gift', label: 'Presente', emoji: '🎁' },
];

export const GOAL_ICONS = [
  { key: 'goal_piggy', label: 'Cofrinho', emoji: '🐷' },
  { key: 'goal_toy', label: 'Brinquedo', emoji: '🧸' },
  { key: 'goal_game', label: 'Game', emoji: '🎮' },
  { key: 'goal_bike', label: 'Bicicleta', emoji: '🚲' },
  { key: 'goal_book', label: 'Livro', emoji: '📖' },
  { key: 'goal_travel', label: 'Passeio', emoji: '🏖️' },
];

export const WEEKDAYS = [
  { iso: 1, short: 'Seg', label: 'Segunda' },
  { iso: 2, short: 'Ter', label: 'Terça' },
  { iso: 3, short: 'Qua', label: 'Quarta' },
  { iso: 4, short: 'Qui', label: 'Quinta' },
  { iso: 5, short: 'Sex', label: 'Sexta' },
  { iso: 6, short: 'Sáb', label: 'Sábado' },
  { iso: 7, short: 'Dom', label: 'Domingo' },
];

export function getAvatarMeta(key) {
  const mappedKey = LEGACY_AVATAR_MAP[key] || key;
  return AVATARS.find((a) => a.key === mappedKey) || AVATARS[0];
}

export function getTaskEmoji(key) {
  return (TASK_ICONS.find((i) => i.key === key) || TASK_ICONS[TASK_ICONS.length - 1]).emoji;
}

export function getTaskIconMeta(key) {
  return TASK_ICONS.find((i) => i.key === key) || TASK_ICONS[TASK_ICONS.length - 1];
}

export function getChildTheme(key) {
  return CHILD_THEMES.find((t) => t.key === key) || CHILD_THEMES[0];
}

export function getPiggyMeta(key) {
  return PIGGY_MASCOTS.find((p) => p.key === key) || PIGGY_MASCOTS[0];
}

export function getWallpaperMeta(key) {
  return APP_WALLPAPERS.find((w) => w.key === key) || APP_WALLPAPERS[0];
}

export function getRewardEmoji(key) {
  return (REWARD_ICONS.find((i) => i.key === key) || REWARD_ICONS[0]).emoji;
}

export function getGoalEmoji(key) {
  return (GOAL_ICONS.find((i) => i.key === key) || GOAL_ICONS[0]).emoji;
}

export function formatBrlFromCents(cents) {
  const value = (Number(cents || 0) / 100).toFixed(2).replace('.', ',');
  return `R$ ${value}`;
}

export function formatDateBr(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return '';
  const clean = isoDate.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDayShort(isoDate) {
  if (!isoDate) return '';
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

export function formatRecurrenceLabel(task) {
  if (task.recurrence_type === 'daily') return 'Todos os dias';
  if (task.recurrence_type === 'once') return `Única (${formatDateBr(task.start_date)})`;
  if (task.recurrence_type === 'weekly_days') {
    const days = (task.recurrence_days || [])
      .map((d) => WEEKDAYS.find((w) => w.iso === Number(d))?.short)
      .filter(Boolean);
    return days.length ? days.join(', ') : 'Semanal';
  }
  return 'Personalizada';
}
