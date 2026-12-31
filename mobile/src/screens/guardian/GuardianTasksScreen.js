import React, { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../../services/api';
import { confirmDialog, showAlert } from '../../services/feedback';
import {
  AvatarCircle,
  Card,
  EmptyState,
  InputField,
  PrimaryButton,
  StatusBadge,
} from '../../components/Ui';
import {
  COLORS,
  TASK_ICONS,
  WEEKDAYS,
  formatRecurrenceLabel,
  getTaskEmoji,
} from '../../theme/theme';

export function GuardianTasksScreen({ navigation }) {
  const [tasks, setTasks] = useState([]);
  const [childrenList, setChildrenList] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Modal Criar/Editar tarefa
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryIcon, setCategoryIcon] = useState('task_bed');
  const [coinsReward, setCoinsReward] = useState('15');
  const [xpReward, setXpReward] = useState('25');
  const [requiresPhoto, setRequiresPhoto] = useState(true);
  const [recurrenceType, setRecurrenceType] = useState('daily'); // daily | weekly_days | once
  const [recurrenceDays, setRecurrenceDays] = useState([1, 2, 3, 4, 5]);
  const [selectedChildIds, setSelectedChildIds] = useState([]);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setRefreshing(true);
    try {
      const [tasksRes, kidsRes] = await Promise.all([api.listTasks(), api.listChildren()]);
      setTasks(tasksRes.tasks || []);
      setChildrenList((kidsRes.children || []).filter((c) => c.is_active));
    } catch (e) {
      showAlert('Erro', e.message || 'Falha ao carregar tarefas.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const openCreateModal = () => {
    if (childrenList.length === 0) {
      showAlert(
        'Cadastre um filho primeiro',
        'Antes de criar tarefas, cadastre pelo menos um filho na aba Família.'
      );
      navigation.navigate('Familia');
      return;
    }
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setCategoryIcon('task_bed');
    setCoinsReward('15');
    setXpReward('25');
    setRequiresPhoto(true);
    setRecurrenceType('daily');
    setRecurrenceDays([1, 2, 3, 4, 5]);
    setSelectedChildIds(childrenList.map((c) => c.id));
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description || '');
    setCategoryIcon(task.category_icon || 'task_star');
    setCoinsReward(String(task.coins_reward));
    setXpReward(String(task.xp_reward));
    setRequiresPhoto(Boolean(task.requires_photo));
    setRecurrenceType(task.recurrence_type || 'daily');
    setRecurrenceDays(task.recurrence_days?.length ? task.recurrence_days : [1, 2, 3, 4, 5]);
    setSelectedChildIds(task.child_ids || []);
    setFormError('');
    setModalOpen(true);
  };

  const toggleChild = (id) => {
    setSelectedChildIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleDay = (iso) => {
    setRecurrenceDays((prev) =>
      prev.includes(iso) ? prev.filter((d) => d !== iso) : [...prev, iso].sort((a, b) => a - b)
    );
  };

  const handleSave = async () => {
    setFormError('');
    if (title.trim().length < 2) {
      setFormError('Informe o nome da tarefa (mínimo 2 caracteres).');
      return;
    }
    if (selectedChildIds.length === 0) {
      setFormError('Selecione pelo menos um filho para esta tarefa.');
      return;
    }
    if (recurrenceType === 'weekly_days' && recurrenceDays.length === 0) {
      setFormError('Selecione pelo menos um dia da semana.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        category_icon: categoryIcon,
        coins_reward: Number(coinsReward) || 0,
        xp_reward: Number(xpReward) || 0,
        requires_photo: requiresPhoto,
        recurrence_type: recurrenceType,
        recurrence_days: recurrenceType === 'weekly_days' ? recurrenceDays : null,
        child_ids: selectedChildIds,
      };

      if (editingTask) {
        await api.updateTask(editingTask.id, payload);
      } else {
        await api.createTask(payload);
      }

      setModalOpen(false);
      await loadData();
    } catch (e) {
      setFormError(e.message || 'Falha ao salvar tarefa.');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = (task) => {
    confirmDialog(
      'Arquivar tarefa?',
      `A tarefa "${task.title}" deixará de aparecer nos próximos dias, mas o histórico já concluído será preservado.`,
      async () => {
        try {
          await api.deleteTask(task.id);
          loadData();
        } catch (e) {
          showAlert('Erro', e.message);
        }
      },
      'Arquivar'
    );
  };

  const childNameById = (id) => {
    const found = childrenList.find((c) => c.id === id);
    return found ? found.nickname || found.name : `#${id}`;
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadData} />}
      >
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Tarefas da Família</Text>
            <Text style={styles.subtitle}>
              Crie atividades individuais ou compartilhadas entre seus filhos.
            </Text>
          </View>
        </View>

        {childrenList.length === 0 ? (
          <Card style={styles.warningCard}>
            <Text style={styles.warningTitle}>👶 Cadastre um filho antes de criar tarefas</Text>
            <Text style={styles.warningSub}>
              As tarefas precisam ser atribuídas a pelo menos uma criança da família.
            </Text>
            <PrimaryButton
              title="Ir para Família e Cadastrar Filho"
              color={COLORS.parentPrimary}
              onPress={() => navigation.navigate('Familia')}
              style={{ marginTop: 12 }}
            />
          </Card>
        ) : (
          <PrimaryButton
            title="+ Adicionar Nova Tarefa"
            color={COLORS.parentPrimary}
            onPress={openCreateModal}
            style={{ marginBottom: 16 }}
          />
        )}

        {tasks.length === 0 ? (
          <EmptyState
            emoji="📋"
            title="Nenhuma tarefa cadastrada"
            subtitle="Crie atividades como arrumar a cama, lavar a louça ou fazer a lição de casa!"
            actionLabel={childrenList.length > 0 ? 'Criar Primeira Tarefa' : 'Cadastrar Primeiro Filho'}
            onAction={childrenList.length > 0 ? openCreateModal : () => navigation.navigate('Familia')}
          />
        ) : (
          tasks.map((task) => (
            <Card key={task.id}>
              <View style={styles.taskTop}>
                <Text style={{ fontSize: 28 }}>{getTaskEmoji(task.category_icon)}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.taskTitle}>{task.title}</Text>
                  {task.description ? (
                    <Text style={styles.taskDesc}>{task.description}</Text>
                  ) : null}
                </View>
              </View>

              <View style={styles.badgesRow}>
                <StatusBadge label={`🪙 ${task.coins_reward} coins`} tone="warning" />
                <StatusBadge label={`⚡ ${task.xp_reward} XP`} tone="info" />
                <StatusBadge label={formatRecurrenceLabel(task)} tone="purple" />
                {task.requires_photo ? <StatusBadge label="📷 Foto" tone="neutral" /> : null}
              </View>

              <View style={styles.assignedRow}>
                <Text style={styles.assignedLabel}>Filhos: </Text>
                <Text style={styles.assignedNames}>
                  {(task.child_ids || []).map(childNameById).join(', ') || 'Nenhum'}
                </Text>
              </View>

              <View style={styles.actionsRow}>
                <TouchableOpacity onPress={() => openEditModal(task)}>
                  <Text style={styles.editLink}>Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleArchive(task)}>
                  <Text style={styles.deleteLink}>Arquivar</Text>
                </TouchableOpacity>
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingTask ? 'Editar Tarefa' : 'Nova Tarefa'}
              </Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <Text style={styles.editLink}>Cancelar</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
              {formError ? (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorBannerText}>⚠️ {formError}</Text>
                </View>
              ) : null}

              <InputField
                label="Nome da tarefa"
                value={title}
                onChangeText={setTitle}
                placeholder="Ex.: Lavar a louça do almoço"
              />
              <InputField
                label="Instruções (opcional)"
                value={description}
                onChangeText={setDescription}
                placeholder="Ex.: Lavar pratos, copos e secar a pia."
                multiline
              />

              <Text style={styles.label}>Ícone</Text>
              <View style={styles.chipWrap}>
                {TASK_ICONS.map((ic) => (
                  <TouchableOpacity
                    key={ic.key}
                    onPress={() => setCategoryIcon(ic.key)}
                    style={[styles.chip, categoryIcon === ic.key && styles.chipActive]}
                  >
                    <Text style={styles.chipText}>
                      {ic.emoji} {ic.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.twoCol}>
                <InputField
                  label="Coins 🪙"
                  value={coinsReward}
                  onChangeText={(t) => setCoinsReward(t.replace(/\D/g, ''))}
                  keyboardType="number-pad"
                  style={{ flex: 1 }}
                />
                <InputField
                  label="XP ⚡"
                  value={xpReward}
                  onChangeText={(t) => setXpReward(t.replace(/\D/g, ''))}
                  keyboardType="number-pad"
                  style={{ flex: 1 }}
                />
              </View>

              <Text style={styles.label}>Frequência</Text>
              <View style={styles.chipWrap}>
                {[
                  { key: 'daily', label: 'Todos os dias' },
                  { key: 'weekly_days', label: 'Dias da semana' },
                  { key: 'once', label: 'Só hoje (única)' },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setRecurrenceType(opt.key)}
                    style={[styles.chip, recurrenceType === opt.key && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        recurrenceType === opt.key && styles.chipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {recurrenceType === 'weekly_days' ? (
                <>
                  <Text style={styles.label}>Quais dias da semana?</Text>
                  <View style={styles.chipWrap}>
                    {WEEKDAYS.map((w) => {
                      const active = recurrenceDays.includes(w.iso);
                      return (
                        <TouchableOpacity
                          key={w.iso}
                          onPress={() => toggleDay(w.iso)}
                          style={[styles.dayPill, active && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {w.short}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </>
              ) : null}

              <Text style={styles.label}>Para quais filhos vale esta tarefa?</Text>
              <View style={styles.chipWrap}>
                {childrenList.map((kid) => {
                  const active = selectedChildIds.includes(kid.id);
                  return (
                    <TouchableOpacity
                      key={kid.id}
                      onPress={() => toggleChild(kid.id)}
                      style={[styles.childPickChip, active && styles.chipActive]}
                    >
                      <AvatarCircle
                        avatarKey={kid.avatar_key}
                        photoUrl={kid.avatar_photo_url}
                        size={30}
                        showAccent={false}
                      />
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {active ? '✓ ' : ''}
                        {kid.nickname || kid.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchTitle}>Exigir foto da atividade</Text>
                  <Text style={styles.switchSub}>
                    Foto enviada em baixa resolução e apagada após validação.
                  </Text>
                </View>
                <Switch
                  value={requiresPhoto}
                  onValueChange={setRequiresPhoto}
                  trackColor={{ true: COLORS.parentPrimary }}
                />
              </View>

              <PrimaryButton
                title={editingTask ? 'Salvar Alterações' : 'Criar Tarefa'}
                color={COLORS.parentPrimary}
                loading={saving}
                onPress={handleSave}
                style={{ marginTop: 10 }}
              />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 18, paddingBottom: 36 },
  headerRow: { marginBottom: 14 },
  title: { fontSize: 23, fontWeight: '900', color: COLORS.text },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  warningCard: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
    marginBottom: 16,
  },
  warningTitle: { fontSize: 15, fontWeight: '800', color: COLORS.coinDark },
  warningSub: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  errorBanner: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  errorBannerText: { color: '#B91C1C', fontWeight: '700', fontSize: 13 },
  taskTop: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  taskTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  taskDesc: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  assignedRow: {
    flexDirection: 'row',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  assignedLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  assignedNames: { fontSize: 12, fontWeight: '700', color: COLORS.parentPrimary, flex: 1 },
  actionsRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 18, marginTop: 10 },
  editLink: { fontSize: 13, fontWeight: '700', color: COLORS.parentPrimary },
  deleteLink: { fontSize: 13, fontWeight: '700', color: COLORS.danger },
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
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 8, marginTop: 6 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  childPickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  dayPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.parentSoft,
    borderColor: COLORS.parentPrimary,
  },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  chipTextActive: { color: COLORS.parentPrimary, fontWeight: '800' },
  twoCol: { flexDirection: 'row', gap: 12 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 10,
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  switchTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  switchSub: { fontSize: 12, color: COLORS.textSecondary },
});
