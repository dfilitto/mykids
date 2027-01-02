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
import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { showAlert } from '../../services/feedback';
import {
  Card,
  EmptyState,
  InputField,
  PiggyAvatar,
  PrimaryButton,
  ProgressBar,
  StatusBadge,
} from '../../components/Ui';
import { AppBackground } from '../../components/AppBackground';
import { AppearanceModal } from '../../components/AppearanceModal';
import { CelebrationModal } from '../../components/CelebrationModal';
import {
  COLORS,
  GOAL_ICONS,
  formatBrlFromCents,
  getGoalEmoji,
  getPiggyMeta,
} from '../../theme/theme';

const INTER_ORANGE = '#FF6B00';
const INTER_SOFT = '#FFF3E8';

const TIPS = [
  'Guardar um pouquinho toda semana faz o seu sonho chegar muito mais rápido!',
  'Separar coins no Porquinho protege sua meta antes de gastar tudo de uma vez.',
  'Quando o Porquinho chegar a 100%, você libera as coins direto para pedir sua mesada!',
];

export function ChildGoalsScreen() {
  const { child, family, refreshSession } = useAuth();
  const [data, setData] = useState({ coins_balance: 0, coins_locked_goals: 0, goals: [] });
  const [refreshing, setRefreshing] = useState(false);

  // Modal Nova Meta ("Novo Porquinho")
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [targetCoins, setTargetCoins] = useState('100');
  const [iconKey, setIconKey] = useState('goal_piggy');

  // Modal Guardar / Resgatar personalizado
  const [moveTarget, setMoveTarget] = useState(null); // { goal, direction: 'deposit' | 'withdraw' }
  const [moveAmount, setMoveAmount] = useState('10');
  const [saving, setSaving] = useState(false);
  const [quickBusyKey, setQuickBusyKey] = useState(null);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [savingAppearance, setSavingAppearance] = useState(false);
  const [celebration, setCelebration] = useState(null);

  const piggyMeta = getPiggyMeta(child?.piggy_key);

  const loadGoals = useCallback(async () => {
    if (!child?.id) return;
    setRefreshing(true);
    try {
      const res = await api.listGoals(child.id);
      setData(res);
    } catch (e) {
      showAlert('Erro', e.message || 'Erro ao carregar cofrinho.');
    } finally {
      setRefreshing(false);
    }
  }, [child?.id]);

  useFocusEffect(
    useCallback(() => {
      loadGoals();
    }, [loadGoals])
  );

  const coinsPerBrl = Math.max(1, family?.coins_per_brl || 10);
  const toCents = (coins) => Math.round((Number(coins || 0) * 100) / coinsPerBrl);

  const activeGoals = (data.goals || []).filter((g) => g.status === 'active');
  const completedGoals = (data.goals || []).filter((g) => g.status === 'completed');
  const tipText = TIPS[(activeGoals.length + (data.coins_locked_goals || 0)) % TIPS.length];

  const handleCreateGoal = async () => {
    if (title.trim().length < 2) {
      showAlert('Atenção', 'Dê um nome para o seu objetivo!');
      return;
    }
    setSaving(true);
    try {
      await api.createGoal(child.id, {
        title: title.trim(),
        target_coins: Number(targetCoins) || 50,
        icon_key: iconKey,
      });
      setCreateOpen(false);
      setTitle('');
      setTargetCoins('100');
      loadGoals();
    } catch (e) {
      showAlert('Erro', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAppearance = async (prefs) => {
    if (!child?.id) return;
    setSavingAppearance(true);
    try {
      await api.updateChildProfile(child.id, prefs);
      await refreshSession();
      setAppearanceOpen(false);
    } catch (e) {
      showAlert('Ops', e.message || 'Não foi possível salvar a personalização.');
    } finally {
      setSavingAppearance(false);
    }
  };

  const handleQuickDeposit = async (goal, amount) => {
    if ((data.coins_balance || 0) < amount) {
      showAlert(
        'Saldo livre insuficiente',
        `Você tem ${data.coins_balance || 0} coins livres na carteira. Complete missões para juntar mais!`
      );
      return;
    }
    const key = `${goal.id}-${amount}`;
    setQuickBusyKey(key);
    try {
      await api.depositGoal(goal.id, amount);
      const reached100 = goal.saved_coins + amount >= goal.target_coins;
      await loadGoals();
      refreshSession();
      if (reached100) {
        setCelebration({
          title: 'Meta 100% Batida!',
          subtitle: `Você juntou todas as ${goal.target_coins} coins para "${goal.title}"! Agora já pode liberar na carteira.`,
          image: piggyMeta.image,
          gradient: ['#FF5E00', '#F59E0B'],
        });
      }
    } catch (e) {
      showAlert('Ops', e.message);
    } finally {
      setQuickBusyKey(null);
    }
  };

  const handleMoveCoins = async () => {
    if (!moveTarget) return;
    const qty = Number(moveAmount) || 0;
    if (qty <= 0) {
      showAlert('Atenção', 'Informe uma quantidade maior que zero.');
      return;
    }
    setSaving(true);
    try {
      if (moveTarget.direction === 'deposit') {
        await api.depositGoal(moveTarget.goal.id, qty);
      } else {
        await api.withdrawGoal(moveTarget.goal.id, qty);
      }
      setMoveTarget(null);
      await loadGoals();
      refreshSession();
    } catch (e) {
      showAlert('Ops', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteGoal = async (goal) => {
    try {
      await api.completeGoal(goal.id);
      setCelebration({
        title: 'Objetivo Conquistado!',
        subtitle: `Parabéns! Suas ${goal.saved_coins} coins (${formatBrlFromCents(toCents(goal.saved_coins))}) voltaram para a carteira prontas para você resgatar sua mesada!`,
        image: piggyMeta.image,
        gradient: ['#10B981', '#059669'],
      });
      await loadGoals();
      refreshSession();
    } catch (e) {
      showAlert('Ops', e.message);
    }
  };

  const openQuickHeroAction = (direction) => {
    if (activeGoals.length === 0) {
      setCreateOpen(true);
      return;
    }
    const first =
      direction === 'withdraw'
        ? activeGoals.find((g) => g.saved_coins > 0) || activeGoals[0]
        : activeGoals[0];
    setMoveAmount(direction === 'withdraw' ? String(Math.min(10, first.saved_coins || 10)) : '10');
    setMoveTarget({ goal: first, direction });
  };

  return (
    <AppBackground fallbackBg="#FFF9F5">
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadGoals} />}
        >
          {/* Hero Estilo Meu Porquinho do Inter com Mascote Personalizavel */}
          <LinearGradient
            colors={['#FF5E00', '#FF7A00', '#FFA02E']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.hero}
          >
            <View style={styles.heroDecor} />
            <View style={styles.heroHeader}>
              <TouchableOpacity activeOpacity={0.85} onPress={() => setAppearanceOpen(true)}>
                <PiggyAvatar piggyKey={child?.piggy_key} size={68} editable />
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroEyebrow}>MEU PORQUINHO • {piggyMeta.label.toUpperCase()}</Text>
                <Text style={styles.heroTitle}>Cofrinho de Sonhos</Text>
                <TouchableOpacity onPress={() => setAppearanceOpen(true)}>
                  <Text style={styles.swapPiggyHint}>Trocar mascote / fundo ✨</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.ratePill}>
                <Text style={styles.ratePillText}>{coinsPerBrl} 🪙 = R$ 1</Text>
              </View>
            </View>

          <Text style={styles.heroBalanceLabel}>Total guardado no Cofrinho</Text>
          <Text style={styles.heroMoney}>{formatBrlFromCents(toCents(data.coins_locked_goals))}</Text>
          <Text style={styles.heroCoins}>🐷 {data.coins_locked_goals || 0} coins poupadas</Text>

          <View style={styles.heroWalletStrip}>
            <Text style={styles.heroWalletText}>
              Carteira livre para guardar:{' '}
              <Text style={{ fontWeight: '900', color: '#FFFFFF' }}>
                🪙 {data.coins_balance || 0} ({formatBrlFromCents(toCents(data.coins_balance))})
              </Text>
            </Text>
          </View>
        </LinearGradient>

        <View style={styles.body}>
          {/* Acoes Rapidas Circulares estilo Inter */}
          <View style={styles.quickActionsCard}>
            <TouchableOpacity
              style={styles.quickActionItem}
              onPress={() => openQuickHeroAction('deposit')}
            >
              <View style={[styles.circleIcon, { backgroundColor: INTER_SOFT }]}>
                <Ionicons name="add" size={26} color={INTER_ORANGE} />
              </View>
              <Text style={styles.quickActionLabel}>Guardar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionItem}
              onPress={() => openQuickHeroAction('withdraw')}
            >
              <View style={[styles.circleIcon, { backgroundColor: '#F1F5F9' }]}>
                <Ionicons name="arrow-down" size={22} color={COLORS.text} />
              </View>
              <Text style={styles.quickActionLabel}>Resgatar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickActionItem}
              onPress={() => setCreateOpen(true)}
            >
              <View style={[styles.circleIcon, { backgroundColor: '#F3E8FF' }]}>
                <Ionicons name="sparkles" size={22} color={COLORS.childPrimary} />
              </View>
              <Text style={styles.quickActionLabel}>Novo Objetivo</Text>
            </TouchableOpacity>
          </View>

          {/* Dica de Educacao Financeira */}
          <View style={styles.tipCard}>
            <Text style={styles.tipEmoji}>💡</Text>
            <Text style={styles.tipText}>{tipText}</Text>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Meus Objetivos ({activeGoals.length})</Text>
            <TouchableOpacity onPress={() => setCreateOpen(true)}>
              <Text style={styles.newLink}>+ Criar</Text>
            </TouchableOpacity>
          </View>

          {activeGoals.length === 0 ? (
            <EmptyState
              emoji="🐷✨"
              title="Crie seu primeiro Porquinho!"
              subtitle="Escolha um sonho (jogo, brinquedo, livro ou passeio) e vá guardando suas coins até chegar em 100%!"
              actionLabel="Criar Meu Primeiro Objetivo"
              onAction={() => setCreateOpen(true)}
              accent={INTER_ORANGE}
            />
          ) : (
            activeGoals.map((g) => {
              const missingCoins = Math.max(0, g.target_coins - g.saved_coins);
              return (
                <Card
                  key={g.id}
                  style={[
                    styles.goalCard,
                    g.can_complete && { borderColor: COLORS.success, borderWidth: 2 },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <View style={styles.rowCenter}>
                      <View style={styles.goalIconWrap}>
                        <Text style={{ fontSize: 30 }}>{getGoalEmoji(g.icon_key)}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.goalTitle}>{g.title}</Text>
                        <Text style={styles.goalMoney}>
                          {formatBrlFromCents(toCents(g.saved_coins))}{' '}
                          <Text style={styles.goalTargetMoney}>
                            de {formatBrlFromCents(toCents(g.target_coins))}
                          </Text>
                        </Text>
                        <Text style={styles.subText}>
                          🪙 {g.saved_coins} / {g.target_coins} coins
                          {missingCoins > 0 ? ` • faltam ${missingCoins}` : ' • meta batida!'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.pctPill}>
                      <Text style={styles.pctPillText}>{Math.round(g.progress_percent)}%</Text>
                    </View>
                  </View>

                  <View style={{ marginVertical: 14 }}>
                    <ProgressBar
                      percent={g.progress_percent}
                      color={g.can_complete ? COLORS.success : INTER_ORANGE}
                      bg="#FFE4CC"
                      height={12}
                    />
                  </View>

                  {/* Deposito rapido em 1 toque */}
                  {!g.can_complete ? (
                    <>
                      <Text style={styles.quickLabel}>Guardar em 1 toque:</Text>
                      <View style={styles.quickChipsRow}>
                        {[10, 25, 50].map((val) => {
                          const busy = quickBusyKey === `${g.id}-${val}`;
                          return (
                            <TouchableOpacity
                              key={val}
                              disabled={busy}
                              onPress={() => handleQuickDeposit(g, val)}
                              style={[styles.quickChip, busy && { opacity: 0.5 }]}
                            >
                              <Text style={styles.quickChipText}>+{val} 🪙</Text>
                            </TouchableOpacity>
                          );
                        })}
                        <TouchableOpacity
                          onPress={() => {
                            setMoveAmount('20');
                            setMoveTarget({ goal: g, direction: 'deposit' });
                          }}
                          style={[styles.quickChip, { backgroundColor: '#F1F5F9', borderColor: '#CBD5E1' }]}
                        >
                          <Text style={[styles.quickChipText, { color: COLORS.text }]}>Outro</Text>
                        </TouchableOpacity>
                      </View>
                    </>
                  ) : (
                    <PrimaryButton
                      title="🎉 Concluir e Liberar na Carteira!"
                      color={COLORS.success}
                      onPress={() => handleCompleteGoal(g)}
                    />
                  )}

                  {g.saved_coins > 0 && !g.can_complete ? (
                    <TouchableOpacity
                      onPress={() => {
                        setMoveAmount(String(Math.min(10, g.saved_coins)));
                        setMoveTarget({ goal: g, direction: 'withdraw' });
                      }}
                      style={styles.withdrawLink}
                    >
                      <Text style={styles.withdrawLinkText}>Resgatar coins de volta para a carteira</Text>
                    </TouchableOpacity>
                  ) : null}
                </Card>
              );
            })
          )}

          {completedGoals.length > 0 ? (
            <>
              <Text style={[styles.sectionTitle, { marginTop: 10 }]}>
                Objetivos Conquistados 🏆
              </Text>
              {completedGoals.map((g) => (
                <Card key={g.id} style={{ borderColor: COLORS.successSoft, backgroundColor: '#F0FDF4' }}>
                  <View style={styles.rowBetween}>
                    <View style={styles.rowCenter}>
                      <Text style={{ fontSize: 28 }}>{getGoalEmoji(g.icon_key)}</Text>
                      <View>
                        <Text style={styles.goalTitle}>{g.title}</Text>
                        <Text style={styles.subText}>
                          Meta de {g.target_coins} coins ({formatBrlFromCents(toCents(g.target_coins))})
                        </Text>
                      </View>
                    </View>
                    <StatusBadge label="Concluído 🎉" tone="success" />
                  </View>
                </Card>
              ))}
            </>
          ) : null}
        </View>
      </ScrollView>

      {/* Modal Criar Objetivo */}
      <Modal visible={createOpen} transparent animationType="fade" onRequestClose={() => setCreateOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Novo Objetivo no Porquinho 🐷</Text>
            <InputField
              label="Qual é o seu sonho / meta?"
              value={title}
              onChangeText={setTitle}
              placeholder="Ex.: Jogo Novo, Patins ou Livro"
              style={{ marginTop: 12 }}
            />
            <InputField
              label="Quantas coins precisa juntar?"
              value={targetCoins}
              onChangeText={(t) => setTargetCoins(t.replace(/\D/g, ''))}
              keyboardType="number-pad"
            />
            <Text style={styles.previewMoney}>
              Equivale a {formatBrlFromCents(toCents(targetCoins))} na taxa da família
            </Text>

            <View style={styles.iconGrid}>
              {GOAL_ICONS.map((ic) => (
                <TouchableOpacity
                  key={ic.key}
                  onPress={() => setIconKey(ic.key)}
                  style={[styles.iconPick, iconKey === ic.key && styles.iconPickActive]}
                >
                  <Text style={{ fontSize: 26 }}>{ic.emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.btnRow}>
              <PrimaryButton title="Cancelar" outline color={COLORS.textSecondary} onPress={() => setCreateOpen(false)} style={{ flex: 1 }} />
              <PrimaryButton title="Criar Objetivo" color={INTER_ORANGE} loading={saving} onPress={handleCreateGoal} style={{ flex: 1.3 }} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Guardar / Retirar */}
      <Modal visible={Boolean(moveTarget)} transparent animationType="fade" onRequestClose={() => setMoveTarget(null)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {moveTarget?.direction === 'deposit' ? 'Guardar no Porquinho 🐷' : 'Resgatar para a Carteira'}
            </Text>
            <Text style={styles.subText}>
              Objetivo: {moveTarget?.goal?.title} •{' '}
              {moveTarget?.direction === 'deposit'
                ? `Disponível livre: ${data.coins_balance} coins`
                : `Guardado nesta meta: ${moveTarget?.goal?.saved_coins} coins`}
            </Text>
            <InputField
              label="Quantidade de coins"
              value={moveAmount}
              onChangeText={(t) => setMoveAmount(t.replace(/\D/g, ''))}
              keyboardType="number-pad"
              style={{ marginTop: 12 }}
            />
            <Text style={styles.previewMoney}>
              Valor equivalente: {formatBrlFromCents(toCents(moveAmount))}
            </Text>
            <View style={styles.btnRow}>
              <PrimaryButton title="Cancelar" outline color={COLORS.textSecondary} onPress={() => setMoveTarget(null)} style={{ flex: 1 }} />
              <PrimaryButton title="Confirmar" color={INTER_ORANGE} loading={saving} onPress={handleMoveCoins} style={{ flex: 1.3 }} />
            </View>
          </View>
        </View>
      </Modal>
      {/* Modal Personalizar Mascote / Tema / Fundo */}
      <AppearanceModal
        visible={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
        mode="child"
        initialTheme={child?.theme_key}
        initialPiggy={child?.piggy_key}
        initialWallpaper={child?.wallpaper_key}
        onSave={handleSaveAppearance}
        saving={savingAppearance}
      />

      {/* Celebracao com Confete */}
      <CelebrationModal
        visible={Boolean(celebration)}
        onClose={() => setCelebration(null)}
        title={celebration?.title}
        subtitle={celebration?.subtitle}
        image={celebration?.image}
        gradient={celebration?.gradient}
      />
      </SafeAreaView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  swapPiggyHint: { color: '#FFF7ED', fontSize: 12, fontWeight: '800', marginTop: 2, textDecorationLine: 'underline' },
  scroll: { paddingBottom: 34 },
  hero: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 46,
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
    backgroundColor: 'rgba(255,255,255,0.12)',
    top: -60,
    right: -40,
  },
  heroHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  piggyBadge: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroEyebrow: { color: '#FFE4CC', fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  heroTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '900' },
  ratePill: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  ratePillText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  heroBalanceLabel: { color: '#FFE4CC', fontSize: 13, fontWeight: '700' },
  heroMoney: { color: '#FFFFFF', fontSize: 38, fontWeight: '900', letterSpacing: -0.5, marginTop: 2 },
  heroCoins: { color: '#FFF7ED', fontSize: 15, fontWeight: '800', marginTop: 2 },
  heroWalletStrip: {
    marginTop: 14,
    backgroundColor: 'rgba(0,0,0,0.14)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  heroWalletText: { color: '#FFE4CC', fontSize: 12, fontWeight: '700' },
  body: { paddingHorizontal: 18 },
  quickActionsCard: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 16,
    marginTop: -26,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FFE4CC',
    shadowColor: '#FF6B00',
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
  quickActionItem: { alignItems: 'center', gap: 6 },
  circleIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionLabel: { fontSize: 12, fontWeight: '800', color: COLORS.text },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFF3E8',
    borderRadius: 16,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FFD5B3',
  },
  tipEmoji: { fontSize: 22 },
  tipText: { flex: 1, fontSize: 12, fontWeight: '700', color: '#9A3412', lineHeight: 17 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 17, fontWeight: '900', color: COLORS.text },
  newLink: { fontSize: 14, fontWeight: '800', color: INTER_ORANGE },
  goalCard: { borderColor: '#FFE4CC' },
  goalIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: INTER_SOFT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  goalTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  goalMoney: { fontSize: 15, fontWeight: '900', color: INTER_ORANGE, marginTop: 2 },
  goalTargetMoney: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  subText: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  pctPill: {
    backgroundColor: INTER_SOFT,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pctPillText: { fontSize: 13, fontWeight: '900', color: INTER_ORANGE },
  quickLabel: { fontSize: 11, fontWeight: '800', color: COLORS.textSecondary, marginBottom: 8 },
  quickChipsRow: { flexDirection: 'row', gap: 8 },
  quickChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: INTER_SOFT,
    borderWidth: 1.5,
    borderColor: '#FFBD80',
    alignItems: 'center',
  },
  quickChipText: { fontSize: 12, fontWeight: '900', color: INTER_ORANGE },
  withdrawLink: { marginTop: 12, alignItems: 'center' },
  withdrawLinkText: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: COLORS.text },
  previewMoney: { fontSize: 13, fontWeight: '800', color: INTER_ORANGE, marginBottom: 10 },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 10 },
  iconPick: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: INTER_SOFT,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  iconPickActive: { borderColor: INTER_ORANGE },
});
