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
  { key: 'avatar_astronaut', label: 'Astronauta', emoji: '🧑‍🚀', bg: '#DBEAFE' },
  { key: 'avatar_unicorn', label: 'Unicórnio', emoji: '🦄', bg: '#FCE7F3' },
  { key: 'avatar_dino', label: 'Dino', emoji: '🦖', bg: '#D1FAE5' },
  { key: 'avatar_lion', label: 'Leão', emoji: '🦁', bg: '#FEF3C7' },
  { key: 'avatar_fox', label: 'Raposa', emoji: '🦊', bg: '#FFEDD5' },
  { key: 'avatar_panda', label: 'Panda', emoji: '🐼', bg: '#E2E8F0' },
  { key: 'avatar_rocket', label: 'Foguete', emoji: '🚀', bg: '#EDE9FE' },
  { key: 'avatar_cat', label: 'Gatinho', emoji: '🐱', bg: '#FEE2E2' },
];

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
  { key: 'reward_game', label: 'Jogo', emoji: '🎮' },
  { key: 'reward_park', label: 'Passeio', emoji: '🎢' },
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
  return AVATARS.find((a) => a.key === key) || AVATARS[0];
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
