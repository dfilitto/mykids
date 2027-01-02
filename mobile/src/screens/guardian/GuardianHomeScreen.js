import React, { useCallback, useState } from 'react';
import {
  Modal,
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
import { showAlert } from '../../services/feedback';
import {
  AvatarCircle,
  Card,
  EmptyState,
  PrimaryButton,
  ProgressBar,
  StatusBadge,
} from '../../components/Ui';
import { AppBackground } from '../../components/AppBackground';
import { COLORS, formatBrlFromCents, formatDateBr, getTaskEmoji } from '../../theme/theme';

export function GuardianHomeScreen({ navigation }) {
  const { guardian, family, enterSharedChildMode } = useAuth();
  const [childrenList, setChildrenList] = useState([]);
  const [today, setToday] = useState('');
  const [pendingReviews, setPendingReviews] = useState(0);
  const [pendingRedemptions, setPendingRedemptions] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [switchingId, setSwitchingId] = useState(null);

  const [inspectChild, setInspectChild] = useState(null);
  const [inspectSchedule, setInspectSchedule] = useState(null);
  const [inspectLoading, setInspectLoading] = useState(false);

  const loadData = useCallback(async () => {
    setRefreshing(true);
    try {
      const [kidsRes, revRes, redRes] = await Promise.all([
        api.listChildren(),
        api.getPendingReviews(),
        api.listRedemptions('pending'),
      ]);
      setChildrenList(kidsRes.children || []);
      setToday(kidsRes.today || '');
      setPendingReviews(revRes.count || 0);
      setPendingRedemptions((redRes.redemptions || []).length);
    } catch (e) {
      showAlert('Ops', e.message || 'Erro ao carregar painel da família.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleEnterChildMode = async (child) => {
    if (!guardian?.has_pin) {
      showAlert(
        'Configure seu PIN primeiro',
        'Para usar o Modo Criança neste mesmo celular, defina primeiro um PIN de 4 dígitos na aba Família → Perfil/PIN.'
      );
      navigation.navigate('Familia');
      return;
    }

    setSwitchingId(child.id);
    try {
      await enterSharedChildMode(child.id);
    } catch (e) {
      showAlert('Não foi possível trocar', e.message || 'Erro ao ativar Modo Criança.');
    } finally {
      setSwitchingId(null);
    }
  };

  const openChildAgenda = async (child) => {
    setInspectChild(child);
    setInspectSchedule(null);
    setInspectLoading(true);
    try {
      const data = await api.getChildSchedule(child.id);
      setInspectSchedule(data);
    } catch (e) {
      showAlert('Erro', e.message || 'Não foi possível carregar agenda.');
    } finally {
      setInspectLoading(false);
    }
  };

  const statusMeta = (status) => {
    const map = {
      approved: { label: 'Aprovada', tone: 'success' },
      in_review: { label: 'Em análise', tone: 'warning' },
      rejected: { label: 'Reprovada', tone: 'danger' },
      today_pending: { label: 'Pendente hoje', tone: 'info' },
      missed: { label: 'Não feita', tone: 'neutral' },
      upcoming: { label: 'Futura', tone: 'purple' },
    };
    return map[status] || { label: status, tone: 'neutral' };
  };

  return (
    <AppBackground>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadData} />}
      >
        <LinearGradient
          colors={['#312E81', '#4F46E5', '#6366F1']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.heroDecor} />
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.navigate('Familia')}>
              <AvatarCircle
                avatarKey={guardian?.avatar_key || 'person_mom'}
                photoUrl={guardian?.avatar_photo_url}
                size={64}
                ringColor="#C7D2FE"
              />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={styles.greeting}>Olá, {guardian?.name?.split(' ')[0]} 👋</Text>
              <Text style={styles.subGreeting}>
                {family?.name} {today ? `• ${formatDateBr(today)}` : ''}
              </Text>
              <View style={styles.rateChip}>
                <Text style={styles.rateChipText}>
                  🪙 {family?.coins_per_brl || 10} coins = R$ 1,00
                </Text>
              </View>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.body}>
          <View style={styles.kpiRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.kpiCard, pendingReviews > 0 && { borderColor: COLORS.warning }]}
              onPress={() => navigation.navigate('Aprovar')}
            >
              <Text style={[styles.kpiNumber, pendingReviews > 0 && { color: COLORS.warning }]}>
                {pendingReviews}
              </Text>
              <Text style={styles.kpiLabel}>Tarefas p/ aprovar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.kpiCard, pendingRedemptions > 0 && { borderColor: COLORS.success }]}
              onPress={() => navigation.navigate('Familia')}
            >
              <Text style={[styles.kpiNumber, pendingRedemptions > 0 && { color: COLORS.success }]}>
                {pendingRedemptions}
              </Text>
              <Text style={styles.kpiLabel}>Pedidos de mesada</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.quickRow}>
            <PrimaryButton
              title="📋 Cadastrar / Ver Tarefas"
              color={COLORS.parentPrimary}
              onPress={() => navigation.navigate('Tarefas')}
              style={{ flex: 1.4, minHeight: 46, paddingVertical: 10 }}
              textStyle={{ fontSize: 13 }}
            />
            <PrimaryButton
              title="👨‍👩‍👧‍👦 Família"
              outline
              color={COLORS.parentPrimary}
              onPress={() => navigation.navigate('Familia')}
              style={{ flex: 0.9, minHeight: 46, paddingVertical: 10 }}
              textStyle={{ fontSize: 13 }}
            />
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Seus Filhos ({childrenList.length})</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Familia')}>
              <Text style={styles.linkText}>+ Gerenciar</Text>
            </TouchableOpacity>
          </View>

          {childrenList.length === 0 ? (
            <EmptyState
              emoji="🧒👧"
              title="Nenhum filho cadastrado ainda"
              subtitle="Cadastre seus filhos na aba Família para criar tarefas, gerar o código de acesso e acompanhar a evolução deles!"
              actionLabel="Cadastrar Primeiro Filho"
              onAction={() => navigation.navigate('Familia')}
            />
          ) : (
            childrenList.map((kid) => (
              <Card key={kid.id}>
                <View style={styles.kidHeader}>
                  <AvatarCircle
                    avatarKey={kid.avatar_key}
                    photoUrl={kid.avatar_photo_url}
                    size={66}
                  />
                  <View style={{ flex: 1 }}>
                    <View style={styles.kidNameRow}>
                      <Text style={styles.kidName}>{kid.nickname || kid.name}</Text>
                      <StatusBadge label={`Nível ${kid.current_level}`} tone="purple" />
                    </View>
                    <Text style={styles.kidCode}>Código: {kid.access_code}</Text>
                  </View>
                  <View style={styles.coinBox}>
                    <Text style={styles.coinValue}>🪙 {kid.coins_balance}</Text>
                    <Text style={styles.coinMoney}>
                      {formatBrlFromCents(kid.estimated_brl_cents)}
                    </Text>
                  </View>
                </View>

                <View style={styles.xpWrap}>
                  <View style={styles.xpRow}>
                    <Text style={styles.xpLabel}>
                      XP: {kid.level_progress?.xp_total || 0} (faltam {kid.level_progress?.xp_needed_for_next || 0} p/ Nível {kid.current_level + 1})
                    </Text>
                    <Text style={styles.streakLabel}>🔥 {kid.current_streak}d</Text>
                  </View>
                  <ProgressBar percent={kid.level_progress?.progress_percent || 0} color={COLORS.xp} />
                </View>

                <View style={styles.kidStatsRow}>
                  <Text style={styles.smallStat}>✅ Aprovadas hoje: {kid.approved_today_count}</Text>
                  <Text style={styles.smallStat}>⏳ Em análise: {kid.pending_reviews_count}</Text>
                </View>

                <View style={styles.kidActions}>
                  <PrimaryButton
                    title="Ver Semana"
                    outline
                    color={COLORS.parentPrimary}
                    onPress={() => openChildAgenda(kid)}
                    style={{ flex: 1, minHeight: 42, paddingVertical: 8 }}
                    textStyle={{ fontSize: 13 }}
                  />
                  <PrimaryButton
                    title="Usar como Criança"
                    color={COLORS.childPrimary}
                    loading={switchingId === kid.id}
                    onPress={() => handleEnterChildMode(kid)}
                    style={{ flex: 1.3, minHeight: 42, paddingVertical: 8 }}
                    textStyle={{ fontSize: 13 }}
                  />
                </View>
              </Card>
            ))
          )}
        </View>
      </ScrollView>

      <Modal
        visible={Boolean(inspectChild)}
        animationType="slide"
        onRequestClose={() => setInspectChild(null)}
      >
        <SafeAreaView style={styles.modalSafe} edges={['top', 'left', 'right']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              Semana de {inspectChild?.nickname || inspectChild?.name}
            </Text>
            <TouchableOpacity onPress={() => setInspectChild(null)}>
              <Text style={styles.linkText}>Fechar</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalScroll}>
            {inspectLoading ? (
              <Text style={styles.smallStat}>Carregando tarefas da semana...</Text>
            ) : (
              (inspectSchedule?.days || []).map((day) => (
                <Card key={day.date} style={day.is_today && { borderColor: COLORS.parentPrimary, borderWidth: 1.5 }}>
                  <View style={styles.dayHeader}>
                    <Text style={styles.dayTitle}>
                      {formatDateBr(day.date)} {day.is_today ? '• HOJE' : ''}
                    </Text>
                    <Text style={styles.smallStat}>{day.tasks.length} tarefa(s)</Text>
                  </View>
                  {day.tasks.length === 0 ? (
                    <Text style={styles.emptyDay}>Sem tarefas agendadas.</Text>
                  ) : (
                    day.tasks.map((t) => {
                      const sm = statusMeta(t.status);
                      return (
                        <View key={`${day.date}-${t.task_template_id}`} style={styles.agendaTaskRow}>
                          <Text style={{ fontSize: 18 }}>{getTaskEmoji(t.category_icon)}</Text>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.agendaTaskTitle}>{t.title}</Text>
                            <Text style={styles.smallStat}>
                              +{t.coins_reward} coins • +{t.xp_reward} XP
                            </Text>
                          </View>
                          <StatusBadge label={sm.label} tone={sm.tone} />
                        </View>
                      );
                    })
                  )}
                </Card>
              ))
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
      </SafeAreaView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  modalSafe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { paddingBottom: 34 },
  hero: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 44,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: 'hidden',
    position: 'relative',
  },
  heroDecor: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(255,255,255,0.09)',
    top: -50,
    right: -40,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  greeting: { fontSize: 22, fontWeight: '900', color: '#FFFFFF' },
  subGreeting: { fontSize: 13, color: '#E0E7FF', marginTop: 2 },
  rateChip: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  rateChipText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  body: { paddingHorizontal: 18 },
  kpiRow: { flexDirection: 'row', gap: 12, marginTop: -26, marginBottom: 14 },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#E8EDF5',
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  kpiNumber: { fontSize: 30, fontWeight: '900', color: COLORS.parentPrimary },
  kpiLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginTop: 2 },
  quickRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 17, fontWeight: '900', color: COLORS.text },
  linkText: { fontSize: 14, fontWeight: '700', color: COLORS.parentPrimary },
  kidHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  kidNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  kidName: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  kidCode: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2, fontWeight: '600' },
  coinBox: { alignItems: 'flex-end' },
  coinValue: { fontSize: 16, fontWeight: '900', color: COLORS.coinDark },
  coinMoney: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  xpWrap: { marginTop: 12 },
  xpRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  xpLabel: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  streakLabel: { fontSize: 12, color: COLORS.streak, fontWeight: '800' },
  kidStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  smallStat: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '600' },
  kidActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  modalScroll: { padding: 18, paddingBottom: 32 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  dayTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  emptyDay: { fontSize: 12, color: COLORS.textMuted, fontStyle: 'italic' },
  agendaTaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  agendaTaskTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
});
