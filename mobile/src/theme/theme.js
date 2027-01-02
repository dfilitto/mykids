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
  { key: 'task_bed', label: 'Cama', emoji: '🛏️' },
  { key: 'task_dishes', label: 'Louça', emoji: '🍽️' },
  { key: 'task_study', label: 'Estudar', emoji: '📚' },
  { key: 'task_broom', label: 'Arrumar', emoji: '🧹' },
  { key: 'task_tooth', label: 'Higiene', emoji: '🪥' },
  { key: 'task_pet', label: 'Pet', emoji: '🐶' },
  { key: 'task_plant', label: 'Plantas', emoji: '🌱' },
  { key: 'task_star', label: 'Missão', emoji: '⭐' },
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
