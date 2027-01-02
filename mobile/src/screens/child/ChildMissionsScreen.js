import React, { useCallback, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { pickTaskPhoto } from '../../services/photoHelper';
import { confirmDialog, showAlert } from '../../services/feedback';
import {
  AvatarCircle,
  Card,
  EmptyState,
  InputField,
  PrimaryButton,
  ProgressBar,
  StatusBadge,
  TaskIconBadge,
} from '../../components/Ui';
import { AppBackground } from '../../components/AppBackground';
import { AppearanceModal } from '../../components/AppearanceModal';
import { AvatarSelector } from '../../components/AvatarSelector';
import { CelebrationModal } from '../../components/CelebrationModal';
import { ProtectedTaskPhoto } from '../../components/ProtectedTaskPhoto';
import { PinModal } from '../../components/PinModal';
import {
  COLORS,
  WEEKDAYS,
  formatDayShort,
  getChildTheme,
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

  // Modal de personalizacao de Avatar / Foto da propria crianca
  const [profileOpen, setProfileOpen] = useState(false);
  const [editNickname, setEditNickname] = useState('');
  const [editAvatarKey, setEditAvatarKey] = useState('fantasy_warrior');
  const [editPhotoFile, setEditPhotoFile] = useState(null);
  const [editClearPhoto, setEditClearPhoto] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Modal PIN para sair do modo compartilhado
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinLoading, setPinLoading] = useState(false);
  const [pinError, setPinError] = useState('');

  // Personalizacao (Cor do Tema, Mascote do Porquinho e Fundo) + Celebracao Confete
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [savingAppearance, setSavingAppearance] = useState(false);
  const [celebration, setCelebration] = useState(null);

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

  const openProfileEditor = () => {
    const p = dashboard?.child || child;
    setEditNickname(p?.nickname || p?.name || '');
    setEditAvatarKey(p?.avatar_key || 'fantasy_warrior');
    setEditPhotoFile(null);
    setEditClearPhoto(false);
    setProfileOpen(true);
  };

  const handleSaveMyProfile = async () => {
    if (!child?.id) return;
    setSavingProfile(true);
    try {
      await api.updateChildProfile(child.id, {
        nickname: editNickname.trim() || null,
        avatar_key: editAvatarKey,
        clear_photo: editClearPhoto,
      });
      if (editPhotoFile?.uri) {
        await api.uploadChildAvatarPhoto(child.id, editPhotoFile);
      }
      setProfileOpen(false);
      await Promise.all([loadData(), refreshSession()]);
      showAlert('Visual atualizado! ✨', 'Seu avatar/foto foi salvo com sucesso!');
    } catch (e) {
      showAlert('Ops', e.message || 'Não foi possível salvar seu perfil.');
    } finally {
      setSavingProfile(false);
    }
  };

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

  const handleSaveAppearance = async (prefs) => {
    if (!child?.id) return;
    setSavingAppearance(true);
    try {
      await api.updateChildProfile(child.id, prefs);
      setAppearanceOpen(false);
      await Promise.all([loadData(), refreshSession()]);
    } catch (e) {
      showAlert('Ops', e.message || 'Não foi possível salvar a personalização.');
    } finally {
      setSavingAppearance(false);
    }
  };

  const handleSubmitMission = async () => {
    if (!submitTask) return;
    if (submitTask.requires_photo && !pickedPhoto) {
      showAlert('Foto obrigatória', 'Tire ou escolha uma foto mostrando a missão realizada!');
      return;
    }

    const submittedTitle = submitTask.title;
    const willCompleteDay = todayTotal > 0 && todayDone + 1 >= todayTotal;

    setSubmitting(true);
    try {
      await api.submitTask(submitTask.task_template_id, {
        photo: pickedPhoto,
        childNote,
      });
      setSubmitTask(null);
      setPickedPhoto(null);
      setChildNote('');
      setCelebration({
        emoji: willCompleteDay ? '🏆🎉' : '🚀✨',
        title: willCompleteDay ? 'Dia 100% Concluído!' : 'Missão Enviada!',
        subtitle: willCompleteDay
          ? `Você mandou super bem e enviou todas as missões de hoje! Agora é só aguardar a aprovação para receber suas coins e XP.`
          : `"${submittedTitle}" foi enviada para o responsável aprovar. Assim que aprovada, suas coins e XP entram na hora!`,
        gradient: childTheme.gradient.slice(0, 2),
      });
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
  const childTheme = getChildTheme(profile?.theme_key);
  const days = schedule?.days || [];
  const activeDay = days.find((d) => d.date === selectedDate) || days.find((d) => d.is_today) || null;
  const todayObj = days.find((d) => d.is_today);
  const todayTotal = todayObj?.tasks?.length || 0;
  const todayDone = (todayObj?.tasks || []).filter(
    (t) => t.status === 'approved' || t.status === 'in_review'
  ).length;
  const todayPct = todayTotal > 0 ? Math.round((todayDone / todayTotal) * 100) : 0;

  const taskAccent = (status) => {
    const map = {
      today_pending: { label: 'Fazer Hoje', tone: 'purple', bar: '#7C3AED', tileBg: '#F3E8FF' },
      in_review: { label: 'Em análise ⏳', tone: 'warning', bar: '#F59E0B', tileBg: '#FEF3C7' },
      approved: { label: 'Aprovada ✅', tone: 'success', bar: '#10B981', tileBg: '#D1FAE5' },
      rejected: { label: 'Refazer ❌', tone: 'danger', bar: '#EF4444', tileBg: '#FEE2E2' },
      missed: { label: 'Encerrada 🔒', tone: 'neutral', bar: '#94A3B8', tileBg: '#F1F5F9' },
      upcoming: { label: 'Em breve 🔒', tone: 'info', bar: '#3B82F6', tileBg: '#DBEAFE' },
    };
    return map[status] || { label: status, tone: 'neutral', bar: '#94A3B8', tileBg: '#F1F5F9' };
  };

  const dayDotColor = (day) => {
    if (!day.tasks?.length) return '#CBD5E1';
    if (day.tasks.every((t) => t.status === 'approved')) return '#10B981';
    if (day.tasks.some((t) => t.status === 'in_review' || t.status === 'approved')) return '#F59E0B';
    if (day.is_today) return '#7C3AED';
    return '#94A3B8';
  };

  return (
    <AppBackground fallbackBg="#F5F3FF">
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadData} />}
        >
          {/* Cabecalho Hero com Gradiente do Tema da Crianca */}
          <LinearGradient
            colors={childTheme.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroGradient}
          >
            <View style={styles.decorCircleOne} />
            <View style={styles.decorCircleTwo} />

            <View style={styles.heroTop}>
              <TouchableOpacity activeOpacity={0.85} onPress={openProfileEditor}>
                <AvatarCircle
                  avatarKey={profile?.avatar_key}
                  photoUrl={profile?.avatar_photo_url}
                  size={74}
                  editable
                  ringColor="#FDE047"
                />
              </TouchableOpacity>

              <View style={{ flex: 1 }}>
                <Text style={styles.heroHi}>Olá, campeão(ã)!</Text>
                <Text style={styles.heroName} numberOfLines={1}>
                  {profile?.nickname || profile?.name}
                </Text>
                <TouchableOpacity onPress={openProfileEditor}>
                  <Text style={styles.editProfileHint}>Trocar foto / avatar ✏️</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.heroRightBtns}>
                <TouchableOpacity
                  onPress={() => setAppearanceOpen(true)}
                  style={styles.themeChip}
                >
                  <Text style={styles.exitChipText}>🎨 Tema</Text>
                </TouchableOpacity>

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
            </View>

          {/* Pills de stats */}
          <View style={styles.statRow}>
            <View style={styles.statPill}>
              <Text style={styles.statPillText}>⭐ Nível {profile?.current_level || 1}</Text>
            </View>
            <View style={[styles.statPill, { backgroundColor: 'rgba(249,115,22,0.92)' }]}>
              <Text style={styles.statPillText}>🔥 {profile?.current_streak || 0} dias</Text>
            </View>
            <View style={[styles.statPill, { backgroundColor: 'rgba(245,158,11,0.95)' }]}>
              <Text style={styles.statPillText}>🪙 {profile?.coins_balance || 0}</Text>
            </View>
          </View>

          {/* Barra XP */}
          <View style={styles.xpBox}>
            <View style={styles.rowBetween}>
              <Text style={styles.xpText}>
                ⚡ {profile?.level_progress?.xp_total || 0} / {profile?.level_progress?.next_level_xp || 100} XP
              </Text>
              <Text style={styles.xpNextText}>
                Faltam {profile?.level_progress?.xp_needed_for_next || 0} XP p/ Nível {(profile?.current_level || 1) + 1}
              </Text>
            </View>
            <ProgressBar
              percent={profile?.level_progress?.progress_percent || 0}
              color="#38BDF8"
              bg="rgba(255,255,255,0.22)"
              height={10}
            />
          </View>
        </LinearGradient>

        <View style={styles.body}>
          {/* Card Progresso de Hoje sobreposto */}
          <Card style={styles.todayProgressCard}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={styles.progressTitle}>
                  {todayTotal > 0 && todayDone === todayTotal
                    ? '🎉 Missões de hoje enviadas!'
                    : '🎯 Missões de Hoje'}
                </Text>
                <Text style={styles.progressSub}>
                  {todayDone} de {todayTotal} concluídas ou em análise
                </Text>
              </View>
              <View style={styles.pctBadge}>
                <Text style={styles.pctText}>{todayPct}%</Text>
              </View>
            </View>
            <View style={{ marginTop: 10 }}>
              <ProgressBar
                percent={todayPct}
                color={todayPct === 100 ? COLORS.success : childTheme.primary}
                height={10}
              />
            </View>
          </Card>

          {/* Seletor da Semana */}
          <Text style={styles.sectionTitle}>Calendário da Semana</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.weekRow}>
            {days.map((d) => {
              const wd = WEEKDAYS.find((w) => w.iso === d.weekday_iso);
              const isSelected = activeDay?.date === d.date;
              return (
                <TouchableOpacity
                  key={d.date}
                  activeOpacity={0.85}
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
                  <View
                    style={[
                      styles.dayDot,
                      { backgroundColor: isSelected ? '#FDE047' : dayDotColor(d) },
                    ]}
                  />
                  <Text
                    style={[
                      styles.dayStateMini,
                      d.is_today && { color: isSelected ? '#FEF08A' : COLORS.childPrimary },
                      !d.is_today && isSelected && { color: '#E9D5FF' },
                    ]}
                  >
                    {d.is_today ? 'HOJE' : d.is_past ? 'Passou' : 'Breve'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {activeDay && !activeDay.is_today ? (
            <View style={styles.lockBanner}>
              <Text style={styles.lockBannerText}>
                {activeDay.is_past
                  ? '🔒 Atividades de dias anteriores ficam bloqueadas (apenas visualização).'
                  : '🗓️ Missões futuras desbloqueiam automaticamente quando o dia chegar!'}
              </Text>
            </View>
          ) : null}

          <Text style={styles.sectionTitle}>
            {activeDay?.is_today ? 'Suas Missões de Hoje' : `Agenda de ${formatDayShort(activeDay?.date)}`}
          </Text>

          {!activeDay || activeDay.tasks.length === 0 ? (
            <EmptyState
              emoji="🌈"
              title="Nenhuma missão para este dia!"
              subtitle="Aproveite para visitar seu Cofrinho ou conferir seus Prêmios!"
            />
          ) : (
            activeDay.tasks.map((task) => {
              const styleMeta = taskAccent(task.status);
              const hasExecution = Boolean(task.execution);
              return (
                <View
                  key={`${activeDay.date}-${task.task_template_id}`}
                  style={[
                    styles.missionCard,
                    !activeDay.is_today && { opacity: 0.85 },
                  ]}
                >
                  <View style={[styles.missionAccentBar, { backgroundColor: styleMeta.bar }]} />
                  <View style={styles.missionBody}>
                    <View style={styles.rowStart}>
                      <TaskIconBadge iconKey={task.category_icon} size={48} />
                      <View style={{ flex: 1 }}>
                        <View style={styles.rowBetween}>
                          <Text style={styles.missionTitle}>{task.title}</Text>
                          <StatusBadge label={styleMeta.label} tone={styleMeta.tone} />
                        </View>
                        {task.description ? (
                          <Text style={styles.missionDesc}>{task.description}</Text>
                        ) : null}
                        <View style={styles.rewardChips}>
                          <View style={styles.coinChip}>
                            <Text style={styles.coinChipText}>🪙 +{task.coins_reward}</Text>
                          </View>
                          <View style={styles.xpChip}>
                            <Text style={styles.xpChipText}>⚡ +{task.xp_reward} XP</Text>
                          </View>
                        </View>
                      </View>
                    </View>

                    {task.status === 'approved' && task.execution ? (
                      <View style={styles.resultBannerSuccess}>
                        <Text style={styles.resultBannerTextSuccess}>
                          🎉 Parabéns! Ganhou +{task.execution.coins_awarded} coins e +{task.execution.xp_awarded} XP!
                        </Text>
                      </View>
                    ) : null}

                    {task.status === 'rejected' && task.execution ? (
                      <View style={styles.resultBannerDanger}>
                        <Text style={styles.resultBannerTextDanger}>
                          💬 {task.execution.review_note || 'Tarefa não aceita pelo responsável.'}
                        </Text>
                      </View>
                    ) : null}

                    {(task.can_interact || hasExecution) ? (
                      <View style={styles.missionActions}>
                        {task.can_interact ? (
                          <PrimaryButton
                            title={
                              task.status === 'rejected'
                                ? 'Refazer Missão 📸'
                                : 'Concluir Missão 📸'
                            }
                            color={childTheme.primary}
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
                            style={{ flex: task.can_interact ? 0.72 : 1 }}
                          />
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Modal Personalizar Avatar / Foto da Crianca */}
      <Modal
        visible={profileOpen}
        animationType="slide"
        onRequestClose={() => setProfileOpen(false)}
      >
        <SafeAreaView style={styles.modalSafe} edges={['top', 'left', 'right', 'bottom']}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Meu Visual ✨</Text>
              <TouchableOpacity onPress={() => setProfileOpen(false)}>
                <Text style={styles.cancelLink}>Cancelar</Text>
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
              <AvatarSelector
                selectedKey={editAvatarKey}
                onSelectKey={setEditAvatarKey}
                photoUrl={!editClearPhoto ? profile?.avatar_photo_url : null}
                pickedPhoto={editPhotoFile}
                onPickPhoto={(file) => {
                  setEditPhotoFile(file);
                  setEditClearPhoto(false);
                }}
                onClearPhoto={() => {
                  setEditPhotoFile(null);
                  setEditClearPhoto(true);
                }}
                defaultCategory="fantasy"
                accentColor={COLORS.childPrimary}
              />

              <InputField
                label="Como você quer ser chamado(a)?"
                value={editNickname}
                onChangeText={setEditNickname}
                placeholder="Seu apelido divertido"
                style={{ marginTop: 12 }}
              />

              <PrimaryButton
                title="Salvar Meu Novo Visual 🚀"
                color={COLORS.childPrimary}
                loading={savingProfile}
                onPress={handleSaveMyProfile}
                style={{ marginTop: 8 }}
              />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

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
          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <Card>
              <Text style={styles.missionTitle}>
                {getTaskEmoji(submitTask?.category_icon)} {submitTask?.title}
              </Text>
              {submitTask?.description ? (
                <Text style={styles.missionDesc}>{submitTask.description}</Text>
              ) : null}
              <View style={[styles.rewardChips, { marginTop: 10 }]}>
                <View style={styles.coinChip}>
                  <Text style={styles.coinChipText}>🪙 +{submitTask?.coins_reward} coins</Text>
                </View>
                <View style={styles.xpChip}>
                  <Text style={styles.xpChipText}>⚡ +{submitTask?.xp_reward} XP</Text>
                </View>
              </View>
            </Card>

            <Card>
              <Text style={styles.sectionTitle}>
                1. Foto da missão {submitTask?.requires_photo ? '(obrigatória)' : '(opcional)'}
              </Text>
              <Text style={styles.missionDesc}>
                Foto em baixa resolução, apagada automaticamente depois que o responsável aprovar!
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
                label="2. Quer contar como foi? (opcional)"
                value={childNote}
                onChangeText={setChildNote}
                placeholder="Ex.: Deixei tudo brilhando!"
                multiline
              />
              <PrimaryButton
                title="Enviar para Aprovação 🚀"
                color={COLORS.success}
                loading={submitting}
                onPress={handleSubmitMission}
              />
            </Card>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Modal Detalhes da Missao */}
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
            <View style={{ marginVertical: 12 }}>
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
              style={{ marginTop: 14 }}
            />
          </View>
        </View>
      </Modal>

      <AppearanceModal
        visible={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
        mode="child"
        initialTheme={profile?.theme_key}
        initialPiggy={profile?.piggy_key}
        initialWallpaper={profile?.wallpaper_key}
        onSave={handleSaveAppearance}
        saving={savingAppearance}
      />

      <CelebrationModal
        visible={Boolean(celebration)}
        onClose={() => setCelebration(null)}
        emoji={celebration?.emoji}
        title={celebration?.title}
        subtitle={celebration?.subtitle}
        gradient={celebration?.gradient}
      />

      <PinModal
        visible={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        onConfirm={handleVerifyExitPin}
        loading={pinLoading}
        error={pinError}
      />
      </SafeAreaView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  modalSafe: { flex: 1, backgroundColor: '#F5F3FF' },
  heroRightBtns: { alignItems: 'flex-end', gap: 6 },
  themeChip: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  scroll: { paddingBottom: 34 },
  heroGradient: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 42,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: 'hidden',
    position: 'relative',
  },
  decorCircleOne: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -50,
    right: -40,
  },
  decorCircleTwo: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(56,189,248,0.14)',
    bottom: -20,
    left: -25,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  heroHi: { color: '#DDD6FE', fontSize: 12, fontWeight: '700' },
  heroName: { fontSize: 22, fontWeight: '900', color: '#FFFFFF' },
  editProfileHint: { color: '#FEF08A', fontSize: 12, fontWeight: '800', marginTop: 2 },
  exitChip: {
    backgroundColor: 'rgba(15,23,42,0.28)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  exitChipText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  statRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
  statPill: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statPillText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  xpBox: { marginTop: 14, gap: 6 },
  xpText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  xpNextText: { color: '#DDD6FE', fontSize: 11, fontWeight: '700' },
  body: { paddingHorizontal: 18 },
  todayProgressCard: {
    marginTop: -24,
    marginBottom: 18,
    borderColor: '#E9D5FF',
  },
  progressTitle: { fontSize: 15, fontWeight: '900', color: COLORS.text },
  progressSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  pctBadge: {
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pctText: { color: COLORS.childPrimary, fontWeight: '900', fontSize: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rowStart: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '900', color: COLORS.childPrimaryDark, marginBottom: 10 },
  weekRow: { gap: 8, paddingBottom: 16 },
  dayChip: {
    width: 68,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#EDE9FE',
    shadowColor: '#4C1D95',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  dayChipToday: {
    borderColor: COLORS.childPrimary,
    backgroundColor: '#FAF5FF',
  },
  dayChipSelected: {
    backgroundColor: COLORS.childPrimary,
    borderColor: COLORS.childPrimaryDark,
  },
  dayShort: { fontSize: 12, fontWeight: '800', color: COLORS.textSecondary },
  dayNum: { fontSize: 14, fontWeight: '900', color: COLORS.text, marginTop: 2 },
  dayTextSelected: { color: '#FFFFFF' },
  dayDot: { width: 7, height: 7, borderRadius: 4, marginTop: 5 },
  dayStateMini: { fontSize: 9, fontWeight: '800', color: COLORS.textMuted, marginTop: 3 },
  lockBanner: {
    backgroundColor: '#EDE9FE',
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#C4B5FD',
  },
  lockBannerText: { fontSize: 12, fontWeight: '700', color: COLORS.childPrimaryDark, lineHeight: 18 },
  missionCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EDE9FE',
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  missionAccentBar: { width: 6 },
  missionBody: { flex: 1, padding: 14 },
  iconTile: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text, flexShrink: 1 },
  missionDesc: { fontSize: 13, color: COLORS.textSecondary, marginTop: 3, lineHeight: 18 },
  rewardChips: { flexDirection: 'row', gap: 8, marginTop: 8 },
  coinChip: {
    backgroundColor: COLORS.coinSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  coinChipText: { fontSize: 12, fontWeight: '800', color: COLORS.coinDark },
  xpChip: {
    backgroundColor: COLORS.xpSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  xpChipText: { fontSize: 12, fontWeight: '800', color: '#0E7490' },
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
  modalScroll: { padding: 18, paddingBottom: 36 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: COLORS.text },
  cancelLink: { fontSize: 14, fontWeight: '700', color: COLORS.childPrimary },
  previewImg: { width: '100%', height: 210, borderRadius: 14, marginTop: 12 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  detailCard: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 20 },
  detailLine: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4, lineHeight: 18 },
});
