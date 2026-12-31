import React, { useCallback, useState } from 'react';
import {
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../../services/api';
import { showAlert } from '../../services/feedback';
import {
  AvatarCircle,
  Card,
  EmptyState,
  InputField,
  PrimaryButton,
  StatusBadge,
} from '../../components/Ui';
import { ProtectedTaskPhoto } from '../../components/ProtectedTaskPhoto';
import { COLORS, formatDateBr, getTaskEmoji } from '../../theme/theme';

export function ApprovalQueueScreen() {
  const [items, setItems] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);

  // Modal de reprovacao com feedback e opcao de reenvio no mesmo dia
  const [rejectTarget, setRejectTarget] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
  const [allowResubmit, setAllowResubmit] = useState(true);

  const loadQueue = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await api.getPendingReviews();
      setItems(data.items || []);
    } catch (e) {
      showAlert('Erro', e.message || 'Falha ao carregar fila de aprovação.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadQueue();
    }, [loadQueue])
  );

  const handleApprove = async (item) => {
    setBusyId(item.id);
    try {
      const res = await api.reviewExecution(item.id, {
        decision: 'approved',
        review_note: 'Muito bem feito!',
      });
      let msg = `+${res.coins_awarded} coins e +${res.xp_awarded} XP creditados! A foto foi removida do servidor.`;
      if (res.leveled_up) {
        msg += `\n🎉 ${item.child.nickname || item.child.name} subiu para o Nível ${res.new_level}!`;
      }
      if (res.unlocked_rewards?.length) {
        msg += `\n🏆 Prêmio desbloqueado: ${res.unlocked_rewards.map((r) => r.title).join(', ')}`;
      }
      showAlert('Tarefa Aprovada!', msg);
      loadQueue();
    } catch (e) {
      showAlert('Erro', e.message || 'Não foi possível aprovar.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    try {
      await api.reviewExecution(rejectTarget.id, {
        decision: 'rejected',
        review_note: reviewNote.trim() || 'Precisa caprichar um pouco mais.',
        allow_resubmit: allowResubmit,
      });
      setRejectTarget(null);
      setReviewNote('');
      setAllowResubmit(true);
      showAlert(
        'Tarefa Reprovada',
        'A foto foi removida do servidor e a criança recebeu o seu retorno.'
      );
      loadQueue();
    } catch (e) {
      showAlert('Erro', e.message || 'Não foi possível reprovar.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadQueue} />}
      >
        <Text style={styles.title}>Aprovar Tarefas</Text>
        <Text style={styles.subtitle}>
          Confira a foto enviada pela criança. Assim que você aprovar ou reprovar, a foto é apagada automaticamente do servidor.
        </Text>

        {items.length === 0 ? (
          <EmptyState
            emoji="✅"
            title="Tudo em dia!"
            subtitle="Nenhuma tarefa aguardando sua aprovação no momento."
          />
        ) : (
          items.map((item) => (
            <Card key={item.id}>
              <View style={styles.topRow}>
                <AvatarCircle
                  avatarKey={item.child.avatar_key}
                  photoUrl={item.child.avatar_photo_url}
                  size={54}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.childName}>
                    {item.child.nickname || item.child.name}
                  </Text>
                  <Text style={styles.dateText}>
                    Dia {formatDateBr(item.scheduled_date)}
                    {item.resubmit_count > 0 ? ` • Reenvio #${item.resubmit_count}` : ''}
                  </Text>
                </View>
                <StatusBadge label="Em análise" tone="warning" />
              </View>

              <View style={styles.taskHeader}>
                <Text style={{ fontSize: 22 }}>{getTaskEmoji(item.task.category_icon)}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.taskTitle}>{item.task.title}</Text>
                  <Text style={styles.rewardText}>
                    🪙 +{item.task.coins_reward} coins  •  ⚡ +{item.task.xp_reward} XP
                  </Text>
                </View>
              </View>

              <ProtectedTaskPhoto
                executionId={item.id}
                photoStatus={item.photo_status}
                height={220}
              />

              {item.child_note ? (
                <View style={styles.noteBox}>
                  <Text style={styles.noteLabel}>Recado da criança:</Text>
                  <Text style={styles.noteText}>"{item.child_note}"</Text>
                </View>
              ) : null}

              <Text style={styles.privacyHint}>
                🔒 Privacidade: esta foto será excluída do servidor assim que você validar.
              </Text>

              <View style={styles.btnRow}>
                <PrimaryButton
                  title="Reprovar"
                  outline
                  color={COLORS.danger}
                  disabled={busyId === item.id}
                  onPress={() => {
                    setRejectTarget(item);
                    setReviewNote('');
                    setAllowResubmit(true);
                  }}
                  style={{ flex: 1 }}
                />
                <PrimaryButton
                  title="Aprovar"
                  color={COLORS.success}
                  loading={busyId === item.id}
                  onPress={() => handleApprove(item)}
                  style={{ flex: 1.4 }}
                />
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <Modal
        visible={Boolean(rejectTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setRejectTarget(null)}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Reprovar Tarefa</Text>
            <Text style={styles.modalSub}>
              {rejectTarget?.task?.title} ({rejectTarget?.child?.nickname || rejectTarget?.child?.name})
            </Text>

            <InputField
              label="Recado construtivo para a criança"
              value={reviewNote}
              onChangeText={setReviewNote}
              placeholder="Ex.: Faltou guardar os copos e secar a pia."
              multiline
            />

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.switchTitle}>Permitir refazer hoje?</Text>
                <Text style={styles.switchSub}>
                  A criança poderá tirar nova foto e reenviar ainda hoje.
                </Text>
              </View>
              <Switch
                value={allowResubmit}
                onValueChange={setAllowResubmit}
                trackColor={{ true: COLORS.parentPrimary }}
              />
            </View>

            <View style={styles.btnRow}>
              <PrimaryButton
                title="Cancelar"
                outline
                color={COLORS.textSecondary}
                onPress={() => setRejectTarget(null)}
                style={{ flex: 1 }}
              />
              <PrimaryButton
                title="Confirmar Reprovação"
                color={COLORS.danger}
                loading={busyId === rejectTarget?.id}
                onPress={handleConfirmReject}
                style={{ flex: 1.3 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 18, paddingBottom: 32 },
  title: { fontSize: 23, fontWeight: '900', color: COLORS.text },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4, marginBottom: 16, lineHeight: 19 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  childName: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  dateText: { fontSize: 12, color: COLORS.textSecondary },
  taskHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 12,
    marginBottom: 12,
  },
  taskTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  rewardText: { fontSize: 12, fontWeight: '700', color: COLORS.coinDark, marginTop: 2 },
  noteBox: {
    marginTop: 10,
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  noteLabel: { fontSize: 11, fontWeight: '700', color: COLORS.coinDark },
  noteText: { fontSize: 13, color: COLORS.text, marginTop: 2 },
  privacyHint: { fontSize: 11, color: COLORS.textMuted, marginTop: 8, marginBottom: 12 },
  btnRow: { flexDirection: 'row', gap: 10 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '900', color: COLORS.text },
  modalSub: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2, marginBottom: 14 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  switchTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  switchSub: { fontSize: 12, color: COLORS.textSecondary },
});
