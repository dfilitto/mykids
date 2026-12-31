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
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { showAlert } from '../../services/feedback';
import {
  Card,
  EmptyState,
  InputField,
  PrimaryButton,
  ProgressBar,
  StatusBadge,
} from '../../components/Ui';
import { COLORS, GOAL_ICONS, getGoalEmoji } from '../../theme/theme';

export function ChildGoalsScreen() {
  const { child, refreshSession } = useAuth();
  const [data, setData] = useState({ coins_balance: 0, coins_locked_goals: 0, goals: [] });
  const [refreshing, setRefreshing] = useState(false);

  // Modal Nova Meta
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [targetCoins, setTargetCoins] = useState('100');
  const [iconKey, setIconKey] = useState('goal_piggy');

  // Modal Guardar / Retirar
  const [moveTarget, setMoveTarget] = useState(null); // { goal, direction: 'deposit' | 'withdraw' }
  const [moveAmount, setMoveAmount] = useState('10');
  const [saving, setSaving] = useState(false);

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

  const handleCreateGoal = async () => {
    if (title.trim().length < 2) {
      showAlert('Atenção', 'Dê um nome para sua meta!');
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
      showAlert(
        'Meta Concluída! 🎉🐷',
        `Parabéns! Suas ${goal.saved_coins} coins foram liberadas na carteira para você resgatar sua mesada!`
      );
      await loadGoals();
      refreshSession();
    } catch (e) {
      showAlert('Ops', e.message);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadGoals} />}
      >
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Meu Cofrinho 🐷</Text>
            <Text style={styles.subText}>
              Carteira livre: 🪙 {data.coins_balance} • No cofrinho: 🐷 {data.coins_locked_goals}
            </Text>
          </View>
          <PrimaryButton
            title="+ Meta"
            color={COLORS.childPrimary}
            onPress={() => setCreateOpen(true)}
            style={{ minHeight: 40, paddingVertical: 8, paddingHorizontal: 14 }}
            textStyle={{ fontSize: 13 }}
          />
        </View>

        {(data.goals || []).length === 0 ? (
          <EmptyState
            emoji="🐷✨"
            title="Crie sua primeira meta!"
            subtitle="Separe suas coins para juntar e conquistar um brinquedo, jogo ou passeio especial!"
            actionLabel="Criar Meta no Cofrinho"
            onAction={() => setCreateOpen(true)}
            accent={COLORS.childPrimary}
          />
        ) : (
          data.goals.map((g) => (
            <Card key={g.id} style={{ borderColor: '#DDD6FE' }}>
              <View style={styles.rowBetween}>
                <View style={styles.rowCenter}>
                  <Text style={{ fontSize: 30 }}>{getGoalEmoji(g.icon_key)}</Text>
                  <View>
                    <Text style={styles.goalTitle}>{g.title}</Text>
                    <Text style={styles.subText}>
                      {g.saved_coins} / {g.target_coins} coins ({g.progress_percent}%)
                    </Text>
                  </View>
                </View>
                <StatusBadge
                  label={g.status === 'completed' ? 'Concluída 🎉' : 'Ativa'}
                  tone={g.status === 'completed' ? 'success' : 'purple'}
                />
              </View>

              <View style={{ marginVertical: 12 }}>
                <ProgressBar
                  percent={g.progress_percent}
                  color={g.status === 'completed' ? COLORS.success : COLORS.childPrimary}
                  height={12}
                />
              </View>

              {g.status === 'active' ? (
                <View style={styles.btnRow}>
                  <PrimaryButton
                    title="Guardar +"
                    color={COLORS.childPrimary}
                    onPress={() => {
                      setMoveAmount('10');
                      setMoveTarget({ goal: g, direction: 'deposit' });
                    }}
                    style={{ flex: 1, minHeight: 40, paddingVertical: 8 }}
                    textStyle={{ fontSize: 13 }}
                  />
                  {g.saved_coins > 0 ? (
                    <PrimaryButton
                      title="Retirar"
                      outline
                      color={COLORS.textSecondary}
                      onPress={() => {
                        setMoveAmount(String(Math.min(10, g.saved_coins)));
                        setMoveTarget({ goal: g, direction: 'withdraw' });
                      }}
                      style={{ flex: 0.9, minHeight: 40, paddingVertical: 8 }}
                      textStyle={{ fontSize: 13 }}
                    />
                  ) : null}
                  {g.can_complete ? (
                    <PrimaryButton
                      title="Concluir 🎉"
                      color={COLORS.success}
                      onPress={() => handleCompleteGoal(g)}
                      style={{ flex: 1.1, minHeight: 40, paddingVertical: 8 }}
                      textStyle={{ fontSize: 13 }}
                    />
                  ) : null}
                </View>
              ) : null}
            </Card>
          ))
        )}
      </ScrollView>

      {/* Modal Criar Meta */}
      <Modal visible={createOpen} transparent animationType="fade" onRequestClose={() => setCreateOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Nova Meta do Cofrinho 🐷</Text>
            <InputField
              label="O que você quer conquistar?"
              value={title}
              onChangeText={setTitle}
              placeholder="Ex.: Jogo Novo ou Bicicleta"
              style={{ marginTop: 10 }}
            />
            <InputField
              label="Quantas coins precisa juntar?"
              value={targetCoins}
              onChangeText={(t) => setTargetCoins(t.replace(/\D/g, ''))}
              keyboardType="number-pad"
            />
            <View style={styles.iconGrid}>
              {GOAL_ICONS.map((ic) => (
                <TouchableOpacity
                  key={ic.key}
                  onPress={() => setIconKey(ic.key)}
                  style={[styles.iconPick, iconKey === ic.key && styles.iconPickActive]}
                >
                  <Text style={{ fontSize: 24 }}>{ic.emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.btnRow}>
              <PrimaryButton title="Cancelar" outline color={COLORS.textSecondary} onPress={() => setCreateOpen(false)} style={{ flex: 1 }} />
              <PrimaryButton title="Criar Meta" color={COLORS.childPrimary} loading={saving} onPress={handleCreateGoal} style={{ flex: 1.3 }} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Guardar / Retirar */}
      <Modal visible={Boolean(moveTarget)} transparent animationType="fade" onRequestClose={() => setMoveTarget(null)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {moveTarget?.direction === 'deposit' ? 'Guardar no Cofrinho 🐷' : 'Retirar do Cofrinho'}
            </Text>
            <Text style={styles.subText}>
              Meta: {moveTarget?.goal?.title} •{' '}
              {moveTarget?.direction === 'deposit'
                ? `Disponível na carteira: ${data.coins_balance} coins`
                : `Guardado na meta: ${moveTarget?.goal?.saved_coins} coins`}
            </Text>
            <InputField
              label="Quantidade de coins"
              value={moveAmount}
              onChangeText={(t) => setMoveAmount(t.replace(/\D/g, ''))}
              keyboardType="number-pad"
              style={{ marginTop: 12 }}
            />
            <View style={styles.btnRow}>
              <PrimaryButton title="Cancelar" outline color={COLORS.textSecondary} onPress={() => setMoveTarget(null)} style={{ flex: 1 }} />
              <PrimaryButton title="Confirmar" color={COLORS.childPrimary} loading={saving} onPress={handleMoveCoins} style={{ flex: 1.3 }} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.childBg },
  scroll: { padding: 18, paddingBottom: 32 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  title: { fontSize: 23, fontWeight: '900', color: COLORS.childPrimaryDark },
  subText: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  goalTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  btnRow: { flexDirection: 'row', gap: 8 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: COLORS.text },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 12 },
  iconPick: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  iconPickActive: { borderColor: COLORS.childPrimary },
});
