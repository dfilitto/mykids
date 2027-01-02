import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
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
  TaskIconBadge,
} from '../../components/Ui';
import { AppBackground } from '../../components/AppBackground';
import {
  COLORS,
  TASK_ICONS,
  WEEKDAYS,
  formatRecurrenceLabel,
  getTaskEmoji,
} from '../../theme/theme';

const PRESET_CATEGORIES = [
  { key: 'all', label: 'Todas' },
  { key: 'quarto', label: '🛏️ Quarto' },
  { key: 'casa', label: '🍽️ Casa' },
  { key: 'estudos', label: '📚 Estudos' },
  { key: 'habitos', label: '🪥 Hábitos' },
];

const AGE_FILTERS = ['Todas', '4-7 anos', '6-10 anos', '8-13 anos', 'Todas as idades'];

export function GuardianTasksScreen({ navigation }) {
  const [tasks, setTasks] = useState([]);
  const [childrenList, setChildrenList] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Modal Criar/Editar tarefa
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [sourcePresetId, setSourcePresetId] = useState(null);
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

  // Modal Biblioteca de Modelos Prontos (MySQL task_presets)
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [presetsLoading, setPresetsLoading] = useState(false);
  const [presets, setPresets] = useState([]);
  const [presetCategory, setPresetCategory] = useState('all');
  const [presetAge, setPresetAge] = useState('Todas');
  const [selectedPresetIds, setSelectedPresetIds] = useState([]);
  const [presetChildIds, setPresetChildIds] = useState([]);
  const [activatingPresets, setActivatingPresets] = useState(false);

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
    setSourcePresetId(null);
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
    setSourcePresetId(null);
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

  const openPresetsLibrary = async () => {
    if (childrenList.length === 0) {
      showAlert(
        'Cadastre um filho primeiro',
        'Antes de ativar modelos de tarefas, cadastre pelo menos um filho na aba Família.'
      );
      navigation.navigate('Familia');
      return;
    }
    setPresetCategory('all');
    setPresetAge('Todas');
    setSelectedPresetIds([]);
    setPresetChildIds(childrenList.map((c) => c.id));
    setPresetsOpen(true);
    setPresetsLoading(true);
    try {
      const res = await api.listTaskPresets();
      setPresets(res.presets || []);
    } catch (e) {
      showAlert('Erro', e.message || 'Falha ao carregar biblioteca de modelos.');
    } finally {
      setPresetsLoading(false);
    }
  };

  const customizePreset = (preset) => {
    setPresetsOpen(false);
    setEditingTask(null);
    setSourcePresetId(preset.id);
    setTitle(preset.title);
    setDescription(preset.description || '');
    setCategoryIcon(preset.category_icon || 'task_star');
    setCoinsReward(String(preset.coins_reward));
    setXpReward(String(preset.xp_reward));
    setRequiresPhoto(Boolean(preset.requires_photo));
    setRecurrenceType(preset.recurrence_type || 'daily');
    setRecurrenceDays(
      preset.recurrence_days?.length ? preset.recurrence_days : [1, 2, 3, 4, 5]
    );
    setSelectedChildIds(
      presetChildIds.length > 0 ? presetChildIds : childrenList.map((c) => c.id)
    );
    setFormError('');
    setModalOpen(true);
  };

  const togglePreset = (id) => {
    setSelectedPresetIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const togglePresetChild = (id) => {
    setPresetChildIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleActivateSelectedPresets = async () => {
    if (selectedPresetIds.length === 0) return;
    if (presetChildIds.length === 0) {
      showAlert('Selecione um filho', 'Escolha pelo menos um filho no topo para receber os modelos.');
      return;
    }

    setActivatingPresets(true);
    try {
      const res = await api.createTasksFromPresets({
        preset_ids: selectedPresetIds,
        child_ids: presetChildIds,
      });
      setPresetsOpen(false);
      await loadData();
      showAlert(
        'Modelos ativados! ✨',
        `${res.created_count || selectedPresetIds.length} tarefa(s) adicionada(s) à rotina da família!`
      );
    } catch (e) {
      showAlert('Erro', e.message || 'Não foi possível ativar os modelos.');
    } finally {
      setActivatingPresets(false);
    }
  };

  const filteredPresets = useMemo(() => {
    return presets.filter((p) => {
      const catOk = presetCategory === 'all' || p.category === presetCategory;
      const ageOk = presetAge === 'Todas' || p.age_range === presetAge;
      return catOk && ageOk;
    });
  }, [presets, presetCategory, presetAge]);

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
        ...(sourcePresetId ? { preset_id: sourcePresetId } : {}),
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
            <View style={styles.heroTopRow}>
              <View style={styles.heroIconWrap}>
                <Ionicons name="clipboard" size={24} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>Tarefas da Família</Text>
                <Text style={styles.subtitle}>
                  Crie do zero ou ative modelos prontos por categoria e idade.
                </Text>
              </View>
              <View style={styles.countPill}>
                <Text style={styles.countPillText}>{tasks.length}</Text>
              </View>
            </View>
          </LinearGradient>

          <View style={styles.body}>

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
          <View style={styles.topBtnsRow}>
            <PrimaryButton
              title="+ Nova Tarefa"
              color={COLORS.parentPrimary}
              onPress={openCreateModal}
              style={{ flex: 1 }}
              textStyle={{ fontSize: 13 }}
            />
            <PrimaryButton
              title="✨ Modelos Prontos"
              color={COLORS.childPrimary}
              onPress={openPresetsLibrary}
              style={{ flex: 1.15 }}
              textStyle={{ fontSize: 13 }}
            />
          </View>
        )}

        {tasks.length === 0 ? (
          <EmptyState
            emoji="📋"
            title="Nenhuma tarefa cadastrada"
            subtitle="Comece em segundos usando nossos Modelos Prontos ou crie sua própria atividade!"
            actionLabel={childrenList.length > 0 ? '✨ Abrir Modelos Prontos' : 'Cadastrar Primeiro Filho'}
            onAction={childrenList.length > 0 ? openPresetsLibrary : () => navigation.navigate('Familia')}
            accent={childrenList.length > 0 ? COLORS.childPrimary : COLORS.parentPrimary}
          />
        ) : (
          tasks.map((task) => (
            <Card key={task.id}>
              <View style={styles.taskTop}>
                <TaskIconBadge iconKey={task.category_icon} size={46} />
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
          </View>
      </ScrollView>

      {/* Modal Biblioteca de Modelos Prontos */}
      <Modal visible={presetsOpen} animationType="slide" onRequestClose={() => setPresetsOpen(false)}>
        <SafeAreaView style={styles.modalSafe} edges={['top', 'left', 'right', 'bottom']}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>✨ Modelos Prontos</Text>
              <Text style={styles.modalSub}>Toque nos modelos para ativar ou personalize antes</Text>
            </View>
            <TouchableOpacity onPress={() => setPresetsOpen(false)}>
              <Text style={styles.editLink}>Fechar</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.presetsScroll}>
            <Text style={styles.label}>Para quais filhos ativar?</Text>
            <View style={styles.chipWrap}>
              {childrenList.map((kid) => {
                const active = presetChildIds.includes(kid.id);
                return (
                  <TouchableOpacity
                    key={kid.id}
                    onPress={() => togglePresetChild(kid.id)}
                    style={[styles.childPickChip, active && styles.chipActive]}
                  >
                    <AvatarCircle
                      avatarKey={kid.avatar_key}
                      photoUrl={kid.avatar_photo_url}
                      size={28}
                    />
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {active ? '✓ ' : ''}
                      {kid.nickname || kid.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Categoria</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
              {PRESET_CATEGORIES.map((cat) => {
                const active = presetCategory === cat.key;
                return (
                  <TouchableOpacity
                    key={cat.key}
                    onPress={() => setPresetCategory(cat.key)}
                    style={[styles.filterPill, active && styles.filterPillActive]}
                  >
                    <Text style={[styles.filterText, active && styles.filterTextActive]}>
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.label}>Faixa etária sugerida</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
              {AGE_FILTERS.map((age) => {
                const active = presetAge === age;
                return (
                  <TouchableOpacity
                    key={age}
                    onPress={() => setPresetAge(age)}
                    style={[styles.agePill, active && styles.agePillActive]}
                  >
                    <Text style={[styles.filterText, active && styles.ageTextActive]}>
                      {age === 'Todas' ? 'Todas as faixas' : age}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {presetsLoading ? (
              <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                <ActivityIndicator color={COLORS.childPrimary} />
                <Text style={[styles.subtitle, { marginTop: 8 }]}>Carregando modelos...</Text>
              </View>
            ) : filteredPresets.length === 0 ? (
              <EmptyState
                emoji="🔍"
                title="Nenhum modelo nesse filtro"
                subtitle="Limpe os filtros acima para ver todos os modelos disponíveis."
              />
            ) : (
              filteredPresets.map((p) => {
                const isSelected = selectedPresetIds.includes(p.id);
                return (
                  <TouchableOpacity
                    key={p.id}
                    activeOpacity={0.85}
                    onPress={() => togglePreset(p.id)}
                    style={[
                      styles.presetCard,
                      isSelected && styles.presetCardSelected,
                    ]}
                  >
                    <View style={styles.presetTop}>
                      <View style={styles.presetIconBox}>
                        <Text style={{ fontSize: 26 }}>{getTaskEmoji(p.category_icon)}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.presetTitleRow}>
                          <Text style={styles.taskTitle}>{p.title}</Text>
                        </View>
                        {p.description ? (
                          <Text style={styles.taskDesc}>{p.description}</Text>
                        ) : null}
                      </View>
                      <View style={[styles.checkCircle, isSelected && styles.checkCircleActive]}>
                        {isSelected ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : null}
                      </View>
                    </View>

                    <View style={styles.badgesRow}>
                      <StatusBadge label={`👶 ${p.age_range}`} tone="info" />
                      <StatusBadge label={`🪙 ${p.coins_reward}`} tone="warning" />
                      <StatusBadge label={`⚡ ${p.xp_reward} XP`} tone="purple" />
                      <StatusBadge label={formatRecurrenceLabel(p)} tone="neutral" />
                      {p.already_active ? <StatusBadge label="Já ativa ✓" tone="success" /> : null}
                    </View>

                    <View style={styles.presetFooter}>
                      <Text style={styles.presetHint}>
                        {p.requires_photo ? '📷 Com foto' : '✅ Sem foto obrigatória'}
                      </Text>
                      <TouchableOpacity onPress={() => customizePreset(p)}>
                        <Text style={styles.customizeLink}>Personalizar ✏️</Text>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>

          {selectedPresetIds.length > 0 ? (
            <View style={styles.stickyFooter}>
              <PrimaryButton
                title={`✨ Ativar ${selectedPresetIds.length} Tarefa(s) Selecionada(s)`}
                color={COLORS.childPrimary}
                loading={activatingPresets}
                onPress={handleActivateSelectedPresets}
              />
            </View>
          ) : null}
        </SafeAreaView>
      </Modal>

      {/* Modal Criar / Editar Tarefa */}
      <Modal visible={modalOpen} animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <SafeAreaView style={styles.modalSafe} edges={['top', 'left', 'right', 'bottom']}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingTask ? 'Editar Tarefa' : sourcePresetId ? 'Personalizar Modelo' : 'Nova Tarefa'}
              </Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <Text style={styles.editLink}>Cancelar</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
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
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  modalSafe: { flex: 1, backgroundColor: COLORS.background },
  modalScroll: { padding: 18, paddingBottom: 36 },
  scroll: { paddingBottom: 36 },
  hero: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 26,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
    position: 'relative',
  },
  heroDecor: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(255,255,255,0.1)',
    top: -55,
    right: -35,
  },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countPill: {
    minWidth: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  countPillText: { color: '#FFFFFF', fontWeight: '900', fontSize: 15 },
  body: { padding: 18 },
  presetsScroll: { padding: 18, paddingBottom: 96 },
  title: { fontSize: 22, fontWeight: '900', color: '#FFFFFF' },
  subtitle: { fontSize: 12, color: '#E0E7FF', marginTop: 2 },
  topBtnsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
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
  modalTitle: { fontSize: 18, fontWeight: '900', color: COLORS.text },
  modalSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 8, marginTop: 6 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  filterRow: { gap: 8, paddingBottom: 10 },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: {
    backgroundColor: COLORS.childPrimary,
    borderColor: COLORS.childPrimary,
  },
  filterText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  filterTextActive: { color: '#FFFFFF' },
  agePill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  agePillActive: {
    backgroundColor: COLORS.infoSoft,
    borderColor: COLORS.info,
  },
  ageTextActive: { color: '#1D4ED8', fontWeight: '800' },
  presetCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#E8EDF5',
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  presetCardSelected: {
    borderColor: COLORS.childPrimary,
    backgroundColor: '#FAF5FF',
  },
  presetTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  presetIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkCircleActive: {
    backgroundColor: COLORS.childPrimary,
    borderColor: COLORS.childPrimary,
  },
  presetFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  presetHint: { fontSize: 12, color: COLORS.textMuted, fontWeight: '600' },
  customizeLink: { fontSize: 13, fontWeight: '800', color: COLORS.childPrimary },
  stickyFooter: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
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
