import React, { useCallback, useState } from 'react';
import {
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { confirmDialog, showAlert } from '../../services/feedback';
import { pickTaskPhoto } from '../../services/photoHelper';
import {
  AvatarCircle,
  Card,
  EmptyState,
  InputField,
  PrimaryButton,
  ProgressBar,
  StatusBadge,
} from '../../components/Ui';
import { ProtectedTaskPhoto } from '../../components/ProtectedTaskPhoto';
import { PinModal } from '../../components/PinModal';
import {
  COLORS,
  WEEKDAYS,
  formatDayShort,
  getTaskEmoji,
} from '../../theme/theme';

export function ChildMissionsScreen() {
  const { child, isSharedChild, exitSharedChildMode, logout, refreshSession } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [schedule, setSchedule] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Modal de envio da missao de hoje
  const [submitTask, setSubmitTask] = useState(null);
  const [pickedPhoto, setPickedPhoto] = useState(null);
  const [childNote, setChildNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Modal de detalhes (foto ou imagem padrao + feedback)
  const [detailTask, setDetailTask] = useState(null);

  // Modal PIN para sair do modo compartilhado
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinLoading, setPinLoading] = useState(false);
  const [pinError, setPinError] = useState('');

  const loadData = useCallback(async () => {
    if (!child?.id) return;
    setRefreshing(true);
    try {
      const [dashRes, schedRes] = await Promise.all([
        api.getChildDashboard(child.id),
        api.getChildSchedule(child.id),
      ]);
      setDashboard(dashRes);
      setSchedule(schedRes);
      setSelectedDate((prev) => {
        const exists = (schedRes.days || []).some((d) => d.date === prev);
        return exists ? prev : schedRes.today;
      });
    } catch (e) {
      showAlert('Ops', e.message || 'Erro ao carregar suas missões.');
    } finally {
      setRefreshing(false);
    }
  }, [child?.id]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handlePickPhoto = async (source) => {
    try {
      const photo = await pickTaskPhoto(source);
      if (photo) {
        setPickedPhoto(photo);
      }
    } catch (e) {
      showAlert('Foto', e.message || 'Não foi possível capturar a foto.');
    }
  };

  const handleSubmitMission = async () => {
    if (!submitTask) return;
    if (submitTask.requires_photo && !pickedPhoto) {
      showAlert('Foto obrigatória', 'Tire ou escolha uma foto mostrando a missão realizada!');
      return;
    }

    setSubmitting(true);
    try {
      await api.submitTask(submitTask.task_template_id, {
        photo: pickedPhoto,
        childNote,
      });
      setSubmitTask(null);
      setPickedPhoto(null);
      setChildNote('');
      showAlert(
        'Missão Enviada! 🚀',
        'Sua foto em baixa resolução foi enviada! Agora é só aguardar o responsável aprovar para ganhar suas coins e XP.'
      );
      await loadData();
      refreshSession();
    } catch (e) {
      showAlert('Não foi possível enviar', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyExitPin = async (pin) => {
    setPinError('');
    setPinLoading(true);
    try {
      await exitSharedChildMode(pin);
      setPinModalOpen(false);
    } catch (e) {
      setPinError(e.message || 'PIN incorreto.');
    } finally {
      setPinLoading(false);
    }
  };

  const profile = dashboard?.child || child;
  const days = schedule?.days || [];
  const activeDay = days.find((d) => d.date === selectedDate) || days.find((d) => d.is_today) || null;

  const taskBadge = (status) => {
    const map = {
      today_pending: { label: 'Fazer Hoje', tone: 'purple' },
      in_review: { label: 'Em análise ⏳', tone: 'warning' },
      approved: { label: 'Aprovada ✅', tone: 'success' },
      rejected: { label: 'Não aceita ❌', tone: 'danger' },
      missed: { label: 'Encerrada 🔒', tone: 'neutral' },
      upcoming: { label: 'Em breve 🔒', tone: 'info' },
    };
    return map[status] || { label: status, tone: 'neutral' };
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadData} />}
      >
        {/* Cabecalho Gamificado */}
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <AvatarCircle
              avatarKey={profile?.avatar_key}
              photoUrl={profile?.avatar_photo_url}
              size={68}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.heroName}>Oi, {profile?.nickname || profile?.name}! 👋</Text>
              <View style={styles.heroBadges}>
                <View style={styles.levelPill}>
                  <Text style={styles.levelPillText}>⭐ Nível {profile?.current_level || 1}</Text>
                </View>
                <View style={styles.streakPill}>
                  <Text style={styles.streakPillText}>🔥 {profile?.current_streak || 0} dias</Text>
                </View>
              </View>
            </View>
            {isSharedChild ? (
              <TouchableOpacity
                onPress={() => {
                  setPinError('');
                  setPinModalOpen(true);
                }}
                style={styles.exitChip}
              >
                <Text style={styles.exitChipText}>Pais 🔒</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={() =>
                  confirmDialog(
                    'Sair da conta?',
                    'Você precisará do código novamente para entrar.',
                    logout,
                    'Sair'
                  )
                }
                style={styles.exitChip}
              >
                <Text style={styles.exitChipText}>Sair</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.xpBox}>
            <View style={styles.rowBetween}>
              <Text style={styles.xpText}>
                XP {profile?.level_progress?.xp_total || 0} / {profile?.level_progress?.next_level_xp || 100}
              </Text>
              <Text style={styles.coinHero}>🪙 {profile?.coins_balance || 0} coins</Text>
            </View>
            <ProgressBar
              percent={profile?.level_progress?.progress_percent || 0}
              color="#38BDF8"
              bg="rgba(255,255,255,0.22)"
              height={10}
            />
          </View>
        </View>

        {/* Seletor da Semana */}
        <Text style={styles.sectionTitle}>Sua Semana</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.weekRow}>
          {days.map((d) => {
            const wd = WEEKDAYS.find((w) => w.iso === d.weekday_iso);
            const isSelected = activeDay?.date === d.date;
            return (
              <TouchableOpacity
                key={d.date}
                onPress={() => setSelectedDate(d.date)}
                style={[
                  styles.dayChip,
                  d.is_today && styles.dayChipToday,
                  isSelected && styles.dayChipSelected,
                ]}
              >
                <Text style={[styles.dayShort, isSelected && styles.dayTextSelected]}>
                  {wd?.short}
                </Text>
                <Text style={[styles.dayNum, isSelected && styles.dayTextSelected]}>
                  {formatDayShort(d.date)}
                </Text>
                {d.is_today ? (
                  <Text style={[styles.todayTag, isSelected && { color: '#FEF08A' }]}>HOJE</Text>
                ) : d.is_past ? (
                  <Text style={[styles.lockMini, isSelected && { color: '#E9D5FF' }]}>Passado</Text>
                ) : (
                  <Text style={[styles.lockMini, isSelected && { color: '#E9D5FF' }]}>Futuro</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Aviso claro quando visualizando dia passado ou futuro */}
        {activeDay && !activeDay.is_today ? (
          <View style={styles.lockBanner}>
            <Text style={styles.lockBannerText}>
              {activeDay.is_past
                ? '🔒 Tarefas de dias anteriores ficam apenas para consulta e não podem ser feitas depois.'
                : '🗓️ Estas são suas próximas missões! Você só poderá realizá-las no dia certo.'}
            </Text>
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>
          {activeDay?.is_today ? 'Missões de Hoje 🎯' : `Missões de ${formatDayShort(activeDay?.date)}`}
        </Text>

        {!activeDay || activeDay.tasks.length === 0 ? (
          <EmptyState
            emoji="🌈"
            title="Nenhuma missão para este dia!"
            subtitle="Aproveite para descansar ou conferir seu cofrinho de metas."
          />
        ) : (
          activeDay.tasks.map((task) => {
            const badge = taskBadge(task.status);
            const hasExecution = Boolean(task.execution);
            return (
              <Card
                key={`${activeDay.date}-${task.task_template_id}`}
                style={[
                  styles.missionCard,
                  !activeDay.is_today && styles.missionCardMuted,
                ]}
              >
                <View style={styles.rowStart}>
                  <Text style={{ fontSize: 30 }}>{getTaskEmoji(task.category_icon)}</Text>
                  <View style={{ flex: 1 }}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.missionTitle}>{task.title}</Text>
                      <StatusBadge label={badge.label} tone={badge.tone} />
                    </View>
                    {task.description ? (
                      <Text style={styles.missionDesc}>{task.description}</Text>
                    ) : null}
                    <Text style={styles.rewardLine}>
                      🪙 +{task.coins_reward} coins  •  ⚡ +{task.xp_reward} XP
                    </Text>
                  </View>
                </View>

                {task.status === 'approved' && task.execution ? (
                  <View style={styles.resultBannerSuccess}>
                    <Text style={styles.resultBannerTextSuccess}>
                      🎉 Parabéns! Você ganhou +{task.execution.coins_awarded} coins e +{task.execution.xp_awarded} XP!
                    </Text>
                  </View>
                ) : null}

                {task.status === 'rejected' && task.execution ? (
                  <View style={styles.resultBannerDanger}>
                    <Text style={styles.resultBannerTextDanger}>
                      💬 Recado: {task.execution.review_note || 'Tarefa não aceita pelo responsável.'}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.missionActions}>
                  {task.can_interact ? (
                    <PrimaryButton
                      title={
                        task.status === 'rejected'
                          ? 'Refazer e Enviar Foto 📸'
                          : 'Concluir Missão 📸'
                      }
                      color={COLORS.childPrimary}
                      onPress={() => {
                        setSubmitTask(task);
                        setPickedPhoto(null);
                        setChildNote('');
                      }}
                      style={{ flex: 1 }}
                    />
                  ) : null}

                  {hasExecution ? (
                    <PrimaryButton
                      title="Ver Detalhes"
                      outline
                      color={COLORS.childPrimary}
                      onPress={() => setDetailTask(task)}
                      style={{ flex: task.can_interact ? 0.7 : 1 }}
                    />
                  ) : null}
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* Modal Enviar Missao de Hoje */}
      <Modal
        visible={Boolean(submitTask)}
        animationType="slide"
        onRequestClose={() => setSubmitTask(null)}
      >
        <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Concluir Missão 🎯</Text>
            <TouchableOpacity onPress={() => setSubmitTask(null)}>
              <Text style={styles.cancelLink}>Cancelar</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <Card>
              <Text style={styles.missionTitle}>
                {getTaskEmoji(submitTask?.category_icon)} {submitTask?.title}
              </Text>
              {submitTask?.description ? (
                <Text style={styles.missionDesc}>{submitTask.description}</Text>
              ) : null}
              <Text style={[styles.rewardLine, { marginTop: 8 }]}>
                Recompensa ao aprovar: 🪙 +{submitTask?.coins_reward} coins • ⚡ +{submitTask?.xp_reward} XP
              </Text>
            </Card>

            <Card>
              <Text style={styles.sectionTitle}>
                1. Foto da missão {submitTask?.requires_photo ? '(obrigatória)' : '(opcional)'}
              </Text>
              <Text style={styles.missionDesc}>
                A foto é enviada em baixa resolução e apagada automaticamente depois que o responsável validar.
              </Text>

              {pickedPhoto ? (
                <Image
                  source={{ uri: pickedPhoto.uri }}
                  style={styles.previewImg}
                  resizeMode="cover"
                />
              ) : null}

              <View style={[styles.missionActions, { marginTop: 12 }]}>
                <PrimaryButton
                  title="📷 Tirar Foto"
                  color={COLORS.childPrimary}
                  onPress={() => handlePickPhoto('camera')}
                  style={{ flex: 1 }}
                />
                <PrimaryButton
                  title="🖼️ Galeria"
                  outline
                  color={COLORS.childPrimary}
                  onPress={() => handlePickPhoto('gallery')}
                  style={{ flex: 1 }}
                />
              </View>
            </Card>

            <Card>
              <InputField
                label="2. Quer escrever algo sobre a tarefa? (opcional)"
                value={childNote}
                onChangeText={setChildNote}
                placeholder="Ex.: Deixei tudo bem arrumadinho!"
                multiline
              />
              <PrimaryButton
                title="Marcar como Feita e Enviar 🚀"
                color={COLORS.success}
                loading={submitting}
                onPress={handleSubmitMission}
              />
            </Card>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Modal Detalhes da Missao (com Foto ou Imagem Padrao Embutida) */}
      <Modal
        visible={Boolean(detailTask)}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailTask(null)}
      >
        <View style={styles.backdrop}>
          <View style={styles.detailCard}>
            <Text style={styles.modalTitle}>
              {getTaskEmoji(detailTask?.category_icon)} {detailTask?.title}
            </Text>
            <View style={{ marginVertical: 10 }}>
              <ProtectedTaskPhoto
                executionId={detailTask?.execution?.id}
                photoStatus={detailTask?.execution?.photo_status}
                height={200}
              />
            </View>
            {detailTask?.execution?.child_note ? (
              <Text style={styles.detailLine}>Seu comentário: "{detailTask.execution.child_note}"</Text>
            ) : null}
            {detailTask?.execution?.review_note ? (
              <Text style={styles.detailLine}>
                Retorno do responsável: "{detailTask.execution.review_note}"
              </Text>
            ) : null}
            {detailTask?.status === 'approved' ? (
              <Text style={[styles.detailLine, { color: COLORS.success, fontWeight: '800' }]}>
                Ganho: +{detailTask.execution.coins_awarded} coins e +{detailTask.execution.xp_awarded} XP!
              </Text>
            ) : null}
            <PrimaryButton
              title="Fechar"
              color={COLORS.childPrimary}
              onPress={() => setDetailTask(null)}
              style={{ marginTop: 12 }}
            />
          </View>
        </View>
      </Modal>

      <PinModal
        visible={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        onConfirm={handleVerifyExitPin}
        loading={pinLoading}
        error={pinError}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.childBg },
  scroll: { padding: 18, paddingBottom: 32 },
  heroCard: {
    backgroundColor: COLORS.childPrimary,
    borderRadius: 22,
    padding: 18,
    marginBottom: 18,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroName: { fontSize: 19, fontWeight: '900', color: '#FFFFFF' },
  heroBadges: { flexDirection: 'row', gap: 8, marginTop: 6 },
  levelPill: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  levelPillText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  streakPill: {
    backgroundColor: 'rgba(249,115,22,0.9)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  streakPillText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  exitChip: {
    backgroundColor: 'rgba(15,23,42,0.28)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  exitChipText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  xpBox: { marginTop: 14, gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rowStart: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  xpText: { color: '#E9D5FF', fontSize: 12, fontWeight: '700' },
  coinHero: { color: '#FDE68A', fontSize: 15, fontWeight: '900' },
  sectionTitle: { fontSize: 17, fontWeight: '900', color: COLORS.childPrimaryDark, marginBottom: 10 },
  weekRow: { gap: 8, paddingBottom: 14 },
  dayChip: {
    width: 68,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E9D5FF',
  },
  dayChipToday: {
    borderColor: COLORS.childPrimary,
    backgroundColor: '#F3E8FF',
  },
  dayChipSelected: {
    backgroundColor: COLORS.childPrimary,
    borderColor: COLORS.childPrimaryDark,
  },
  dayShort: { fontSize: 12, fontWeight: '800', color: COLORS.textSecondary },
  dayNum: { fontSize: 14, fontWeight: '900', color: COLORS.text, marginTop: 2 },
  dayTextSelected: { color: '#FFFFFF' },
  todayTag: { fontSize: 9, fontWeight: '900', color: COLORS.childPrimary, marginTop: 3 },
  lockMini: { fontSize: 9, fontWeight: '700', color: COLORS.textMuted, marginTop: 3 },
  lockBanner: {
    backgroundColor: '#EDE9FE',
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#C4B5FD',
  },
  lockBannerText: { fontSize: 12, fontWeight: '700', color: COLORS.childPrimaryDark, lineHeight: 18 },
  missionCard: { borderColor: '#DDD6FE' },
  missionCardMuted: { opacity: 0.85 },
  missionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text, flexShrink: 1 },
  missionDesc: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4, lineHeight: 18 },
  rewardLine: { fontSize: 13, fontWeight: '800', color: COLORS.coinDark, marginTop: 6 },
  resultBannerSuccess: {
    marginTop: 10,
    backgroundColor: COLORS.successSoft,
    padding: 10,
    borderRadius: 12,
  },
  resultBannerTextSuccess: { fontSize: 12, fontWeight: '800', color: '#047857' },
  resultBannerDanger: {
    marginTop: 10,
    backgroundColor: COLORS.dangerSoft,
    padding: 10,
    borderRadius: 12,
  },
  resultBannerTextDanger: { fontSize: 12, fontWeight: '700', color: '#B91C1C' },
  missionActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: { fontSize: 18, fontWeight: '900', color: COLORS.text },
  cancelLink: { fontSize: 14, fontWeight: '700', color: COLORS.childPrimary },
  previewImg: { width: '100%', height: 200, borderRadius: 14, marginTop: 12 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  detailCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20 },
  detailLine: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4, lineHeight: 18 },
});
