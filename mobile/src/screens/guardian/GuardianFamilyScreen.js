import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { api, API_BASE_URL } from '../../services/api';
import { confirmDialog, showAlert } from '../../services/feedback';
import {
  AvatarCircle,
  Card,
  EmptyState,
  InputField,
  PrimaryButton,
  StatusBadge,
} from '../../components/Ui';
import { AppBackground } from '../../components/AppBackground';
import { AppearanceModal } from '../../components/AppearanceModal';
import { AvatarSelector } from '../../components/AvatarSelector';
import {
  COLORS,
  REWARD_ICONS,
  formatBrlFromCents,
  getRewardEmoji,
} from '../../theme/theme';

const REWARD_PRESET_CATEGORIES = [
  { key: 'all', label: '✨ Todos' },
  { key: 'lazer', label: '🎬 Lazer' },
  { key: 'passeios', label: '🍦 Passeios' },
  { key: 'privilegios', label: '👑 Privilégios' },
  { key: 'especiais', label: '🎁 Especiais' },
];

const REWARD_PRESET_AGES = [
  { key: 'all', label: 'Todas as faixas' },
  { key: '4-7 anos', label: '4-7 anos' },
  { key: '6-10 anos', label: '6-10 anos' },
  { key: '8-13 anos', label: '8-13 anos' },
  { key: 'Todas as idades', label: 'Qualquer idade' },
];

export function GuardianFamilyScreen() {
  const { guardian, family, refreshSession, enterSharedChildMode, logout } = useAuth();
  const [section, setSection] = useState('children'); // children | allowance | rewards | security
  const [refreshing, setRefreshing] = useState(false);

  const [childrenList, setChildrenList] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [unlockedRewards, setUnlockedRewards] = useState([]);

  // Config familia
  const [coinsPerBrl, setCoinsPerBrl] = useState(String(family?.coins_per_brl || 10));
  const [minRedemption, setMinRedemption] = useState(String(family?.min_redemption_coins || 50));

  // Modal Criar / Editar Filho (com avatares grandes + foto)
  const [childModal, setChildModal] = useState(false);
  const [editingChild, setEditingChild] = useState(null);
  const [childName, setChildName] = useState('');
  const [childNickname, setChildNickname] = useState('');
  const [childAvatar, setChildAvatar] = useState('fantasy_warrior');
  const [childPhotoFile, setChildPhotoFile] = useState(null);
  const [childClearPhoto, setChildClearPhoto] = useState(false);

  // Modal Perfil do Responsavel (Avatar grande + foto)
  const [profileModal, setProfileModal] = useState(false);
  const [parentName, setParentName] = useState(guardian?.name || '');
  const [parentAvatar, setParentAvatar] = useState(guardian?.avatar_key || 'person_mom');
  const [parentPhotoFile, setParentPhotoFile] = useState(null);
  const [parentClearPhoto, setParentClearPhoto] = useState(false);

  // Modal Novo / Editar Premio
  const [rewardModal, setRewardModal] = useState(false);
  const [editingReward, setEditingReward] = useState(null);
  const [rewardTitle, setRewardTitle] = useState('');
  const [rewardDesc, setRewardDesc] = useState('');
  const [rewardLevel, setRewardLevel] = useState('2');
  const [rewardIcon, setRewardIcon] = useState('reward_trophy');
  const [rewardChildId, setRewardChildId] = useState(null);
  const [rewardPresetId, setRewardPresetId] = useState(null);

  // Modal Biblioteca de Modelos Prontos de Premios
  const [presetModal, setPresetModal] = useState(false);
  const [rewardPresets, setRewardPresets] = useState([]);
  const [presetsLoading, setPresetsLoading] = useState(false);
  const [presetCategory, setPresetCategory] = useState('all');
  const [presetAge, setPresetAge] = useState('all');
  const [selectedPresetIds, setSelectedPresetIds] = useState([]);
  const [presetChildId, setPresetChildId] = useState(null);

  // Modal Bonus Manual
  const [bonusChild, setBonusChild] = useState(null);
  const [bonusAmount, setBonusAmount] = useState('20');
  const [bonusDesc, setBonusDesc] = useState('');

  // PIN & Papel de parede do responsavel
  const [pinInput, setPinInput] = useState('');
  const [pinPassword, setPinPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [savingAppearance, setSavingAppearance] = useState(false);

  const loadAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [kidsRes, redRes, rwRes, famRes] = await Promise.all([
        api.listChildren(),
        api.listRedemptions(),
        api.listRewards(),
        api.getFamily(),
      ]);
      setChildrenList(kidsRes.children || []);
      setRedemptions(redRes.redemptions || []);
      setRewards(rwRes.rewards || []);
      setUnlockedRewards(rwRes.unlocked_rewards || []);
      setCoinsPerBrl(String(famRes.coins_per_brl || 10));
      setMinRedemption(String(famRes.min_redemption_coins || 50));
    } catch (e) {
      showAlert('Erro', e.message || 'Erro ao carregar dados da família.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll])
  );

  const openNewChildModal = () => {
    setEditingChild(null);
    setChildName('');
    setChildNickname('');
    setChildAvatar('fantasy_warrior');
    setChildPhotoFile(null);
    setChildClearPhoto(false);
    setChildModal(true);
  };

  const openEditChildModal = (kid) => {
    setEditingChild(kid);
    setChildName(kid.name || '');
    setChildNickname(kid.nickname || '');
    setChildAvatar(kid.avatar_key || 'fantasy_warrior');
    setChildPhotoFile(null);
    setChildClearPhoto(false);
    setChildModal(true);
  };

  const openParentProfileModal = () => {
    setParentName(guardian?.name || '');
    setParentAvatar(guardian?.avatar_key || 'person_mom');
    setParentPhotoFile(null);
    setParentClearPhoto(false);
    setProfileModal(true);
  };

  const handleSaveChild = async () => {
    if (childName.trim().length < 2) {
      showAlert('Atenção', 'Informe o nome da criança.');
      return;
    }
    setSaving(true);
    try {
      let targetChildId = editingChild?.id;
      let createdCode = null;

      if (editingChild) {
        await api.updateChild(editingChild.id, {
          name: childName.trim(),
          nickname: childNickname.trim() || null,
          avatar_key: childAvatar,
          clear_photo: childClearPhoto,
        });
      } else {
        const created = await api.createChild({
          name: childName.trim(),
          nickname: childNickname.trim() || null,
          avatar_key: childAvatar,
        });
        targetChildId = created.id;
        createdCode = created.access_code;
      }

      if (childPhotoFile?.uri && targetChildId) {
        await api.uploadChildAvatarPhoto(targetChildId, childPhotoFile);
      }

      setChildModal(false);
      await loadAll();

      if (createdCode) {
        showAlert(
          'Filho cadastrado!',
          `Código de acesso de ${childNickname.trim() || childName.trim()}: ${createdCode}`
        );
      } else {
        showAlert('Perfil atualizado!', 'As alterações da criança foram salvas.');
      }
    } catch (e) {
      showAlert('Erro', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveParentProfile = async () => {
    if (parentName.trim().length < 2) {
      showAlert('Atenção', 'Informe seu nome.');
      return;
    }
    setSaving(true);
    try {
      await api.updateGuardianProfile({
        name: parentName.trim(),
        avatar_key: parentAvatar,
        clear_photo: parentClearPhoto,
      });
      if (parentPhotoFile?.uri) {
        await api.uploadGuardianAvatarPhoto(parentPhotoFile);
      }
      await refreshSession();
      setProfileModal(false);
      showAlert('Perfil atualizado!', 'Seu avatar/foto foi salvo com sucesso.');
    } catch (e) {
      showAlert('Erro', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerateCode = (kid) => {
    confirmDialog(
      'Gerar novo código?',
      `O código antigo (${kid.access_code}) deixará de funcionar e o celular de ${kid.nickname || kid.name} precisará logar com o novo código.`,
      async () => {
        try {
          const res = await api.regenerateChildCode(kid.id);
          showAlert('Novo código gerado', `Código atual: ${res.access_code}`);
          loadAll();
        } catch (e) {
          showAlert('Erro', e.message);
        }
      },
      'Gerar Novo'
    );
  };

  const handleSaveFinanceConfig = async () => {
    setSaving(true);
    try {
      await api.updateFamily({
        coins_per_brl: Number(coinsPerBrl) || 10,
        min_redemption_coins: Number(minRedemption) || 50,
      });
      await refreshSession();
      showAlert('Salvo!', 'Regras da mesada atualizadas.');
    } catch (e) {
      showAlert('Erro', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleReviewRedemption = async (req, decision) => {
    try {
      await api.reviewRedemption(req.id, { decision });
      showAlert(
        'Atualizado',
        decision === 'paid'
          ? 'Resgate marcado como pago!'
          : decision === 'rejected'
            ? 'Pedido recusado e coins devolvidas para a criança.'
            : 'Pedido aprovado!'
      );
      loadAll();
    } catch (e) {
      showAlert('Erro', e.message);
    }
  };

  const handleGrantBonus = async () => {
    if (!bonusChild) return;
    setSaving(true);
    try {
      await api.grantBonus(bonusChild.id, {
        coins_amount: Number(bonusAmount) || 0,
        description: bonusDesc.trim() || 'Bônus especial do responsável',
      });
      setBonusChild(null);
      setBonusDesc('');
      showAlert('Bônus enviado!', 'As coins já entraram na carteira da criança.');
      loadAll();
    } catch (e) {
      showAlert('Erro', e.message);
    } finally {
      setSaving(false);
    }
  };

  const openNewRewardModal = () => {
    setEditingReward(null);
    setRewardPresetId(null);
    setRewardChildId(null);
    setRewardTitle('');
    setRewardDesc('');
    setRewardLevel('2');
    setRewardIcon('reward_trophy');
    setRewardModal(true);
  };

  const openEditRewardModal = (rw) => {
    setEditingReward(rw);
    setRewardPresetId(rw.preset_id || null);
    setRewardChildId(rw.child_id || null);
    setRewardTitle(rw.title || '');
    setRewardDesc(rw.description || '');
    setRewardLevel(String(rw.level_required || 2));
    setRewardIcon(rw.icon_key || 'reward_trophy');
    setRewardModal(true);
  };

  const openRewardPresetsModal = async () => {
    setPresetCategory('all');
    setPresetAge('all');
    setSelectedPresetIds([]);
    setPresetChildId(null);
    setPresetModal(true);
    setPresetsLoading(true);
    try {
      const res = await api.listRewardPresets();
      setRewardPresets(res.presets || []);
    } catch (e) {
      showAlert('Erro', e.message || 'Não foi possível carregar os modelos de prêmios.');
    } finally {
      setPresetsLoading(false);
    }
  };

  const togglePresetSelection = (id) => {
    setSelectedPresetIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const customizeRewardPreset = (preset) => {
    setPresetModal(false);
    setEditingReward(null);
    setRewardPresetId(preset.id);
    setRewardChildId(presetChildId);
    setRewardTitle(preset.title || '');
    setRewardDesc(preset.description || '');
    setRewardLevel(String(preset.suggested_level || 2));
    setRewardIcon(preset.icon_key || 'reward_trophy');
    setRewardModal(true);
  };

  const handleActivateSelectedPresets = async () => {
    if (selectedPresetIds.length === 0) {
      showAlert('Selecione um modelo', 'Toque em pelo menos 1 prêmio para ativar.');
      return;
    }
    setSaving(true);
    try {
      const res = await api.createRewardsFromPresets({
        preset_ids: selectedPresetIds,
        child_id: presetChildId,
      });
      setPresetModal(false);
      setSelectedPresetIds([]);
      await loadAll();
      const count = res.created_count || selectedPresetIds.length;
      showAlert(
        'Prêmios ativados! 🏆',
        count === 1
          ? '1 prêmio foi adicionado ao catálogo da família.'
          : `${count} prêmios foram adicionados ao catálogo da família.`
      );
    } catch (e) {
      showAlert('Erro', e.message || 'Não foi possível ativar os prêmios selecionados.');
    } finally {
      setSaving(false);
    }
  };

  const filteredRewardPresets = useMemo(() => {
    return rewardPresets.filter((p) => {
      if (presetCategory !== 'all' && p.category !== presetCategory) return false;
      if (presetAge !== 'all' && p.age_range !== presetAge) return false;
      return true;
    });
  }, [rewardPresets, presetCategory, presetAge]);

  const handleSaveReward = async () => {
    if (rewardTitle.trim().length < 2) {
      showAlert('Atenção', 'Informe o nome do prêmio.');
      return;
    }
    const levelNum = Number(rewardLevel) || 0;
    if (levelNum < 2 || levelNum > 100) {
      showAlert('Atenção', 'O nível do prêmio deve estar entre 2 e 100.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: rewardTitle.trim(),
        description: rewardDesc.trim() || null,
        level_required: levelNum,
        icon_key: rewardIcon,
        child_id: rewardChildId,
        ...(rewardPresetId ? { preset_id: rewardPresetId } : {}),
      };
      if (editingReward) {
        await api.updateReward(editingReward.id, payload);
      } else {
        await api.createReward(payload);
      }
      setRewardModal(false);
      setEditingReward(null);
      setRewardPresetId(null);
      setRewardTitle('');
      setRewardDesc('');
      loadAll();
    } catch (e) {
      showAlert('Erro', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveReward = (rw) => {
    confirmDialog(
      'Remover prêmio?',
      `O prêmio "${rw.title}" (Nível ${rw.level_required}) sairá do catálogo. Prêmios que já foram desbloqueados continuam no histórico.`,
      async () => {
        try {
          await api.updateReward(rw.id, { is_active: false });
          loadAll();
        } catch (e) {
          showAlert('Erro', e.message);
        }
      },
      'Remover'
    );
  };

  const handleDeliverReward = async (unlocked) => {
    try {
      await api.deliverUnlockedReward(unlocked.id);
      showAlert('Prêmio entregue!', `${unlocked.title} marcado como entregue.`);
      loadAll();
    } catch (e) {
      showAlert('Erro', e.message);
    }
  };

  const handleSaveWallpaper = async ({ wallpaper_key }) => {
    setSavingAppearance(true);
    try {
      await api.updateGuardianProfile({ wallpaper_key });
      await refreshSession();
      setAppearanceOpen(false);
      showAlert('Fundo atualizado! 🎨', 'O papel de parede do seu painel foi salvo.');
    } catch (e) {
      showAlert('Erro', e.message || 'Não foi possível salvar o papel de parede.');
    } finally {
      setSavingAppearance(false);
    }
  };

  const handleSavePin = async () => {
    if (pinInput.length !== 4) {
      showAlert('PIN inválido', 'Digite exatamente 4 números.');
      return;
    }
    setSaving(true);
    try {
      await api.setPin(pinInput, pinPassword || undefined);
      await refreshSession();
      setPinInput('');
      setPinPassword('');
      showAlert(
        'PIN salvo!',
        'Agora você já pode ativar o Modo Criança neste aparelho com segurança.'
      );
    } catch (e) {
      showAlert('Erro', e.message);
    } finally {
      setSaving(false);
    }
  };

  const redemptionTone = (status) => {
    if (status === 'paid') return { label: 'Pago', tone: 'success' };
    if (status === 'approved') return { label: 'Aprovado', tone: 'info' };
    if (status === 'rejected') return { label: 'Recusado', tone: 'danger' };
    return { label: 'Pendente', tone: 'warning' };
  };

  return (
    <AppBackground>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadAll} />}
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
                <Ionicons name="people" size={24} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>Família & Gestão</Text>
                <Text style={styles.heroSubtitle}>
                  Filhos, mesada, prêmios por nível e aparência
                </Text>
              </View>
              <TouchableOpacity onPress={() => setAppearanceOpen(true)} style={styles.wallBtn}>
                <Ionicons name="color-palette" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </LinearGradient>

          <View style={styles.body}>
            <View style={styles.subTabs}>
          {[
            { key: 'children', label: 'Filhos' },
            { key: 'allowance', label: 'Mesada' },
            { key: 'rewards', label: 'Prêmios' },
            { key: 'security', label: 'Perfil/PIN' },
          ].map((t) => (
            <TouchableOpacity
              key={t.key}
              onPress={() => setSection(t.key)}
              style={[styles.subTab, section === t.key && styles.subTabActive]}
            >
              <Text style={[styles.subTabText, section === t.key && styles.subTabTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* FILHOS */}
        {section === 'children' ? (
          <>
            <PrimaryButton
              title="+ Cadastrar Filho"
              color={COLORS.parentPrimary}
              onPress={openNewChildModal}
              style={{ marginBottom: 14 }}
            />

            {childrenList.length === 0 ? (
              <EmptyState
                emoji="🧒👧"
                title="Sem filhos cadastrados"
                subtitle="Cadastre seu primeiro filho escolhendo um avatar incrível ou foto real!"
              />
            ) : (
              childrenList.map((kid) => (
                <Card key={kid.id}>
                  <View style={styles.rowCenter}>
                    <AvatarCircle
                      avatarKey={kid.avatar_key}
                      photoUrl={kid.avatar_photo_url}
                      size={66}
                    />
                    <View style={{ flex: 1 }}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.cardTitle}>{kid.name}</Text>
                        <TouchableOpacity onPress={() => openEditChildModal(kid)}>
                          <Text style={styles.linkText}>Editar / Foto</Text>
                        </TouchableOpacity>
                      </View>
                      <Text style={styles.subText}>
                        Nível {kid.current_level} • 🪙 {kid.coins_balance} coins ({formatBrlFromCents(kid.estimated_brl_cents)})
                      </Text>
                    </View>
                  </View>

                  <View style={styles.codeBanner}>
                    <View>
                      <Text style={styles.codeLabel}>Código para o celular da criança</Text>
                      <Text style={styles.codeBig}>{kid.access_code}</Text>
                    </View>
                    <TouchableOpacity onPress={() => handleRegenerateCode(kid)}>
                      <Text style={styles.linkText}>Trocar código</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.btnRow}>
                    <PrimaryButton
                      title="Dar Bônus 🪙"
                      outline
                      color={COLORS.coinDark}
                      onPress={() => {
                        setBonusChild(kid);
                        setBonusAmount('20');
                        setBonusDesc('');
                      }}
                      style={{ flex: 1, minHeight: 40, paddingVertical: 8 }}
                      textStyle={{ fontSize: 13 }}
                    />
                    <PrimaryButton
                      title="Modo Criança"
                      color={COLORS.childPrimary}
                      onPress={async () => {
                        if (!guardian?.has_pin) {
                          setSection('security');
                          showAlert('Configure o PIN', 'Defina seu PIN de 4 dígitos abaixo primeiro.');
                          return;
                        }
                        try {
                          await enterSharedChildMode(kid.id);
                        } catch (e) {
                          showAlert('Erro', e.message);
                        }
                      }}
                      style={{ flex: 1, minHeight: 40, paddingVertical: 8 }}
                      textStyle={{ fontSize: 13 }}
                    />
                  </View>
                </Card>
              ))
            )}
          </>
        ) : null}

        {/* MESADA */}
        {section === 'allowance' ? (
          <>
            <Card>
              <Text style={styles.cardTitle}>Taxa de Conversão da Mesada</Text>
              <Text style={styles.subText}>
                Defina quantas coins equivalem a R$ 1,00 (ex.: 10 coins = R$ 1,00 → 100 coins = R$ 10,00).
              </Text>
              <View style={[styles.btnRow, { marginTop: 12 }]}>
                <InputField
                  label="Coins por R$ 1,00"
                  value={coinsPerBrl}
                  onChangeText={(t) => setCoinsPerBrl(t.replace(/\D/g, ''))}
                  keyboardType="number-pad"
                  style={{ flex: 1 }}
                />
                <InputField
                  label="Mínimo p/ resgate"
                  value={minRedemption}
                  onChangeText={(t) => setMinRedemption(t.replace(/\D/g, ''))}
                  keyboardType="number-pad"
                  style={{ flex: 1 }}
                />
              </View>
              <PrimaryButton
                title="Salvar Regras da Mesada"
                color={COLORS.parentPrimary}
                loading={saving}
                onPress={handleSaveFinanceConfig}
              />
            </Card>

            <Text style={styles.sectionTitle}>Solicitações de Resgate</Text>
            {redemptions.length === 0 ? (
              <EmptyState
                emoji="💸"
                title="Nenhum pedido de resgate"
                subtitle="Quando um filho pedir para trocar coins por dinheiro, o pedido aparecerá aqui."
              />
            ) : (
              redemptions.map((req) => {
                const st = redemptionTone(req.status);
                return (
                  <Card key={req.id}>
                    <View style={styles.rowBetween}>
                      <View>
                        <Text style={styles.cardTitle}>{req.child_name}</Text>
                        <Text style={styles.moneyBig}>
                          {formatBrlFromCents(req.money_amount_cents)} ({req.coins_amount} coins)
                        </Text>
                      </View>
                      <StatusBadge label={st.label} tone={st.tone} />
                    </View>
                    {req.child_note ? <Text style={styles.subText}>"{req.child_note}"</Text> : null}

                    {req.status === 'pending' || req.status === 'approved' ? (
                      <View style={[styles.btnRow, { marginTop: 12 }]}>
                        <PrimaryButton
                          title="Recusar"
                          outline
                          color={COLORS.danger}
                          onPress={() => handleReviewRedemption(req, 'rejected')}
                          style={{ flex: 1, minHeight: 40, paddingVertical: 8 }}
                          textStyle={{ fontSize: 13 }}
                        />
                        <PrimaryButton
                          title="Marcar Pago"
                          color={COLORS.success}
                          onPress={() => handleReviewRedemption(req, 'paid')}
                          style={{ flex: 1.4, minHeight: 40, paddingVertical: 8 }}
                          textStyle={{ fontSize: 13 }}
                        />
                      </View>
                    ) : null}
                  </Card>
                );
              })
            )}
          </>
        ) : null}

        {/* PREMIOS */}
        {section === 'rewards' ? (
          <>
            <View style={[styles.btnRow, { marginBottom: 14 }]}>
              <PrimaryButton
                title="✨ Modelos Prontos"
                color={COLORS.childPrimary}
                onPress={openRewardPresetsModal}
                style={{ flex: 1.15 }}
                textStyle={{ fontSize: 14 }}
              />
              <PrimaryButton
                title="+ Novo Prêmio"
                color={COLORS.parentPrimary}
                onPress={openNewRewardModal}
                style={{ flex: 1 }}
                textStyle={{ fontSize: 14 }}
              />
            </View>

            {unlockedRewards.length > 0 ? (
              <>
                <Text style={styles.sectionTitle}>Prêmios Desbloqueados pelos Filhos</Text>
                {unlockedRewards.map((u) => (
                  <Card key={u.id}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>
                          {getRewardEmoji(u.icon_key)} {u.title}
                        </Text>
                        <Text style={styles.subText}>
                          {u.child_name} • Atingiu Nível {u.level_required}
                        </Text>
                      </View>
                      <StatusBadge
                        label={u.status === 'delivered' ? 'Entregue' : 'A entregar'}
                        tone={u.status === 'delivered' ? 'success' : 'warning'}
                      />
                    </View>
                    {u.status === 'pending_delivery' ? (
                      <PrimaryButton
                        title="Marcar como Entregue"
                        color={COLORS.success}
                        onPress={() => handleDeliverReward(u)}
                        style={{ marginTop: 10, minHeight: 40, paddingVertical: 8 }}
                        textStyle={{ fontSize: 13 }}
                      />
                    ) : null}
                  </Card>
                ))}
              </>
            ) : null}

            <Text style={styles.sectionTitle}>Catálogo de Prêmios por Nível</Text>
            {rewards.length === 0 ? (
              <EmptyState
                emoji="🏆"
                title="Sem prêmios cadastrados"
                subtitle="Crie prêmios para cada nível (ex.: Nível 2 = escolher o filme de sexta)!"
              />
            ) : (
              rewards.map((rw) => (
                <Card key={rw.id}>
                  <View style={styles.rowCenter}>
                    <Text style={{ fontSize: 28 }}>{getRewardEmoji(rw.icon_key)}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{rw.title}</Text>
                      {rw.description ? <Text style={styles.subText}>{rw.description}</Text> : null}
                      <Text style={styles.rewardScopeText}>
                        {rw.child_name ? `👤 Exclusivo para ${rw.child_name}` : '👨‍👩‍👧‍👦 Válido para toda a família'}
                      </Text>
                    </View>
                    <StatusBadge label={`Nível ${rw.level_required}`} tone="purple" />
                  </View>
                  <View style={styles.rewardActions}>
                    <TouchableOpacity onPress={() => openEditRewardModal(rw)}>
                      <Text style={styles.linkText}>Editar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleRemoveReward(rw)}>
                      <Text style={styles.dangerLink}>Remover</Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              ))
            )}
          </>
        ) : null}

        {/* PERFIL / PIN */}
        {section === 'security' ? (
          <>
            <Card>
              <View style={styles.rowCenter}>
                <AvatarCircle
                  avatarKey={guardian?.avatar_key || 'person_mom'}
                  photoUrl={guardian?.avatar_photo_url}
                  size={68}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{guardian?.name}</Text>
                  <Text style={styles.subText}>{guardian?.email}</Text>
                </View>
              </View>
              <PrimaryButton
                title="Alterar Meu Avatar ou Foto 📷"
                outline
                color={COLORS.parentPrimary}
                onPress={openParentProfileModal}
                style={{ marginTop: 14 }}
              />
              <PrimaryButton
                title="Personalizar Papel de Parede 🎨"
                outline
                color={COLORS.childPrimary}
                onPress={() => setAppearanceOpen(true)}
                style={{ marginTop: 10 }}
              />
            </Card>

            <Card>
              <Text style={styles.cardTitle}>PIN do Modo Compartilhado</Text>
              <Text style={styles.subText}>
                {guardian?.has_pin
                  ? 'Seu PIN está configurado! Ele é exigido para sair do Modo Criança quando seu filho usa este celular.'
                  : 'Configure um PIN de 4 dígitos para liberar o Modo Criança neste mesmo celular.'}
              </Text>

              <InputField
                label="Novo PIN (4 dígitos)"
                value={pinInput}
                onChangeText={(t) => setPinInput(t.replace(/\D/g, '').slice(0, 4))}
                keyboardType="number-pad"
                secureTextEntry
                placeholder="Ex.: 1234"
                style={{ marginTop: 12 }}
              />
              {guardian?.has_pin ? (
                <InputField
                  label="Sua senha atual da conta"
                  value={pinPassword}
                  onChangeText={setPinPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  placeholder="Necessária para alterar o PIN"
                />
              ) : null}
              <PrimaryButton
                title={guardian?.has_pin ? 'Alterar PIN' : 'Salvar PIN'}
                color={COLORS.parentPrimary}
                loading={saving}
                onPress={handleSavePin}
              />
            </Card>

            <Card>
              <Text style={styles.cardTitle}>Conexão & Sessão</Text>
              <Text style={[styles.subText, { marginTop: 4 }]}>Servidor: {API_BASE_URL}</Text>
              <PrimaryButton
                title="Sair da Conta"
                outline
                color={COLORS.danger}
                onPress={logout}
                style={{ marginTop: 14 }}
              />
            </Card>
          </>
        ) : null}
          </View>
      </ScrollView>

      {/* Modal Cadastrar / Editar Filho (tela cheia com scroll para avatares grandes + foto) */}
      <Modal visible={childModal} animationType="slide" onRequestClose={() => setChildModal(false)}>
        <SafeAreaView style={styles.modalSafe} edges={['top', 'left', 'right', 'bottom']}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingChild ? 'Editar Perfil do Filho' : 'Cadastrar Filho'}
              </Text>
              <TouchableOpacity onPress={() => setChildModal(false)}>
                <Text style={styles.linkText}>Cancelar</Text>
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
              <AvatarSelector
                selectedKey={childAvatar}
                onSelectKey={setChildAvatar}
                photoUrl={!childClearPhoto ? editingChild?.avatar_photo_url : null}
                pickedPhoto={childPhotoFile}
                onPickPhoto={(file) => {
                  setChildPhotoFile(file);
                  setChildClearPhoto(false);
                }}
                onClearPhoto={() => {
                  setChildPhotoFile(null);
                  setChildClearPhoto(true);
                }}
                defaultCategory="fantasy"
                accentColor={COLORS.childPrimary}
              />

              <InputField
                label="Nome da criança"
                value={childName}
                onChangeText={setChildName}
                placeholder="Ex.: Lucas Silva"
                style={{ marginTop: 12 }}
              />
              <InputField
                label="Apelido (opcional)"
                value={childNickname}
                onChangeText={setChildNickname}
                placeholder="Ex.: Luquinhas"
              />

              <PrimaryButton
                title={editingChild ? 'Salvar Alterações' : 'Cadastrar Filho'}
                color={COLORS.parentPrimary}
                loading={saving}
                onPress={handleSaveChild}
                style={{ marginTop: 8 }}
              />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* Modal Editar Perfil / Avatar / Foto do Responsavel */}
      <Modal visible={profileModal} animationType="slide" onRequestClose={() => setProfileModal(false)}>
        <SafeAreaView style={styles.modalSafe} edges={['top', 'left', 'right', 'bottom']}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Meu Perfil</Text>
              <TouchableOpacity onPress={() => setProfileModal(false)}>
                <Text style={styles.linkText}>Cancelar</Text>
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
              <AvatarSelector
                selectedKey={parentAvatar}
                onSelectKey={setParentAvatar}
                photoUrl={!parentClearPhoto ? guardian?.avatar_photo_url : null}
                pickedPhoto={parentPhotoFile}
                onPickPhoto={(file) => {
                  setParentPhotoFile(file);
                  setParentClearPhoto(false);
                }}
                onClearPhoto={() => {
                  setParentPhotoFile(null);
                  setParentClearPhoto(true);
                }}
                defaultCategory="people"
                accentColor={COLORS.parentPrimary}
              />

              <InputField
                label="Seu nome"
                value={parentName}
                onChangeText={setParentName}
                placeholder="Seu nome"
                style={{ marginTop: 12 }}
              />

              <PrimaryButton
                title="Salvar Meu Perfil"
                color={COLORS.parentPrimary}
                loading={saving}
                onPress={handleSaveParentProfile}
                style={{ marginTop: 8 }}
              />
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* Modal Biblioteca de Modelos Prontos de Premios */}
      <Modal visible={presetModal} animationType="slide" onRequestClose={() => setPresetModal(false)}>
        <SafeAreaView style={styles.modalSafe} edges={['top', 'left', 'right', 'bottom']}>
          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>✨ Modelos de Prêmios</Text>
              <Text style={styles.presetHeaderSub}>
                Escolha vários níveis de uma vez ou personalize cada prêmio
              </Text>
            </View>
            <TouchableOpacity onPress={() => setPresetModal(false)}>
              <Text style={styles.linkText}>Fechar</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={[styles.modalScroll, { paddingBottom: 110 }]}>
            {/* Destinatario: Toda a familia ou filho especifico */}
            <Text style={styles.filterLabel}>Para quem vale o prêmio?</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
              <View style={styles.chipRow}>
                <TouchableOpacity
                  onPress={() => setPresetChildId(null)}
                  style={[styles.targetChip, presetChildId === null && styles.targetChipActive]}
                >
                  <Text style={[styles.targetChipText, presetChildId === null && styles.targetChipTextActive]}>
                    👨‍👩‍👧‍👦 Toda a família
                  </Text>
                </TouchableOpacity>
                {childrenList.map((kid) => {
                  const active = presetChildId === kid.id;
                  return (
                    <TouchableOpacity
                      key={kid.id}
                      onPress={() => setPresetChildId(kid.id)}
                      style={[styles.targetChip, active && styles.targetChipActive]}
                    >
                      <AvatarCircle
                        avatarKey={kid.avatar_key}
                        photoUrl={kid.avatar_photo_url}
                        size={22}
                      />
                      <Text style={[styles.targetChipText, active && styles.targetChipTextActive]}>
                        {kid.nickname || kid.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            {/* Filtro Categoria */}
            <Text style={styles.filterLabel}>Categoria</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
              <View style={styles.chipRow}>
                {REWARD_PRESET_CATEGORIES.map((cat) => {
                  const active = presetCategory === cat.key;
                  return (
                    <TouchableOpacity
                      key={cat.key}
                      onPress={() => setPresetCategory(cat.key)}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                    >
                      <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                        {cat.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            {/* Filtro Faixa Etaria */}
            <Text style={styles.filterLabel}>Faixa etária sugerida</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
              <View style={styles.chipRow}>
                {REWARD_PRESET_AGES.map((age) => {
                  const active = presetAge === age.key;
                  return (
                    <TouchableOpacity
                      key={age.key}
                      onPress={() => setPresetAge(age.key)}
                      style={[styles.ageChip, active && styles.ageChipActive]}
                    >
                      <Text style={[styles.ageChipText, active && styles.ageChipTextActive]}>
                        {age.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            {presetsLoading ? (
              <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                <ActivityIndicator size="large" color={COLORS.childPrimary} />
                <Text style={[styles.subText, { marginTop: 10 }]}>Carregando biblioteca de prêmios...</Text>
              </View>
            ) : filteredRewardPresets.length === 0 ? (
              <EmptyState
                emoji="🔍"
                title="Nenhum modelo neste filtro"
                subtitle="Tente trocar a categoria ou a faixa etária para ver mais ideias."
              />
            ) : (
              filteredRewardPresets.map((preset) => {
                const isSelected = selectedPresetIds.includes(preset.id);
                return (
                  <TouchableOpacity
                    key={preset.id}
                    activeOpacity={0.85}
                    onPress={() => togglePresetSelection(preset.id)}
                    style={[styles.presetCard, isSelected && styles.presetCardSelected]}
                  >
                    <View style={styles.presetTopRow}>
                      <View style={[styles.presetCheck, isSelected && styles.presetCheckActive]}>
                        {isSelected ? <Text style={styles.presetCheckMark}>✓</Text> : null}
                      </View>
                      <Text style={styles.presetEmoji}>{getRewardEmoji(preset.icon_key)}</Text>
                      <View style={{ flex: 1 }}>
                        <View style={styles.presetTitleRow}>
                          <Text style={styles.cardTitle}>{preset.title}</Text>
                        </View>
                        {preset.description ? (
                          <Text style={styles.subText}>{preset.description}</Text>
                        ) : null}
                      </View>
                    </View>

                    <View style={styles.presetFooter}>
                      <View style={styles.presetBadges}>
                        <StatusBadge label={`🏆 Nível ${preset.suggested_level}`} tone="purple" />
                        <View style={styles.agePill}>
                          <Text style={styles.agePillText}>👶 {preset.age_range}</Text>
                        </View>
                        {preset.already_active ? (
                          <StatusBadge label="Já ativo ✓" tone="success" />
                        ) : null}
                      </View>

                      <TouchableOpacity
                        onPress={() => customizeRewardPreset(preset)}
                        style={styles.customizeBtn}
                      >
                        <Text style={styles.customizeBtnText}>Personalizar ✏️</Text>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>

          <View style={styles.presetBottomBar}>
            <View style={{ flex: 1 }}>
              <Text style={styles.presetBottomCount}>
                {selectedPresetIds.length === 0
                  ? 'Toque nos cards para selecionar'
                  : selectedPresetIds.length === 1
                    ? '1 prêmio selecionado'
                    : `${selectedPresetIds.length} prêmios selecionados`}
              </Text>
              <Text style={styles.presetBottomTarget}>
                {presetChildId === null
                  ? 'Para toda a família'
                  : `Para ${childrenList.find((c) => c.id === presetChildId)?.nickname || childrenList.find((c) => c.id === presetChildId)?.name || 'filho'}`}
              </Text>
            </View>
            <PrimaryButton
              title={
                selectedPresetIds.length > 0
                  ? `Ativar (${selectedPresetIds.length})`
                  : 'Ativar'
              }
              color={COLORS.childPrimary}
              loading={saving}
              disabled={selectedPresetIds.length === 0}
              onPress={handleActivateSelectedPresets}
              style={{ minWidth: 136, minHeight: 46 }}
            />
          </View>
        </SafeAreaView>
      </Modal>

      {/* Modal Novo / Editar Premio */}
      <Modal visible={rewardModal} transparent animationType="fade" onRequestClose={() => setRewardModal(false)}>
        <View style={styles.backdrop}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
            <View style={styles.modalCard}>
              <Text style={styles.cardTitle}>
                {editingReward ? 'Editar Prêmio de Nível' : 'Novo Prêmio de Nível'}
              </Text>

              {childrenList.length > 0 ? (
                <>
                  <Text style={[styles.filterLabel, { marginTop: 10 }]}>Para quem?</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
                    <View style={styles.chipRow}>
                      <TouchableOpacity
                        onPress={() => setRewardChildId(null)}
                        style={[styles.targetChip, rewardChildId === null && styles.targetChipActive]}
                      >
                        <Text style={[styles.targetChipText, rewardChildId === null && styles.targetChipTextActive]}>
                          👨‍👩‍👧‍👦 Toda a família
                        </Text>
                      </TouchableOpacity>
                      {childrenList.map((kid) => {
                        const active = rewardChildId === kid.id;
                        return (
                          <TouchableOpacity
                            key={kid.id}
                            onPress={() => setRewardChildId(kid.id)}
                            style={[styles.targetChip, active && styles.targetChipActive]}
                          >
                            <Text style={[styles.targetChipText, active && styles.targetChipTextActive]}>
                              {kid.nickname || kid.name}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>
                </>
              ) : null}

              <InputField
                label="Nível necessário (a partir do 2)"
                value={rewardLevel}
                onChangeText={(t) => setRewardLevel(t.replace(/\D/g, ''))}
                keyboardType="number-pad"
                style={{ marginTop: 10 }}
              />
              <InputField
                label="Prêmio"
                value={rewardTitle}
                onChangeText={setRewardTitle}
                placeholder="Ex.: Escolher o filme de sexta"
              />
              <InputField
                label="Descrição (opcional)"
                value={rewardDesc}
                onChangeText={setRewardDesc}
                placeholder="Ex.: Com direito a pipoca!"
              />
              <View style={styles.avatarGrid}>
                {REWARD_ICONS.map((ic) => (
                  <TouchableOpacity
                    key={ic.key}
                    onPress={() => setRewardIcon(ic.key)}
                    style={[styles.avatarPick, rewardIcon === ic.key && styles.avatarPickActive]}
                  >
                    <Text style={{ fontSize: 24 }}>{ic.emoji}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.btnRow}>
                <PrimaryButton title="Cancelar" outline color={COLORS.textSecondary} onPress={() => setRewardModal(false)} style={{ flex: 1 }} />
                <PrimaryButton
                  title={editingReward ? 'Salvar Alterações' : 'Salvar Prêmio'}
                  color={COLORS.parentPrimary}
                  loading={saving}
                  onPress={handleSaveReward}
                  style={{ flex: 1.3 }}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Modal Bonus Manual */}
      <Modal visible={Boolean(bonusChild)} transparent animationType="fade" onRequestClose={() => setBonusChild(null)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.cardTitle}>
              Enviar Bônus para {bonusChild?.nickname || bonusChild?.name}
            </Text>
            <InputField
              label="Quantidade de Coins"
              value={bonusAmount}
              onChangeText={(t) => setBonusAmount(t.replace(/\D/g, ''))}
              keyboardType="number-pad"
              style={{ marginTop: 10 }}
            />
            <InputField
              label="Motivo"
              value={bonusDesc}
              onChangeText={setBonusDesc}
              placeholder="Ex.: Ajudou a vovó hoje!"
            />
            <View style={styles.btnRow}>
              <PrimaryButton title="Cancelar" outline color={COLORS.textSecondary} onPress={() => setBonusChild(null)} style={{ flex: 1 }} />
              <PrimaryButton title="Creditar Coins" color={COLORS.coin} loading={saving} onPress={handleGrantBonus} style={{ flex: 1.3 }} />
            </View>
          </View>
        </View>
      </Modal>
      <AppearanceModal
        visible={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
        mode="guardian"
        initialWallpaper={guardian?.wallpaper_key}
        onSave={handleSaveWallpaper}
        saving={savingAppearance}
      />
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
    paddingBottom: 28,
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
  wallBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 22, fontWeight: '900', color: '#FFFFFF' },
  heroSubtitle: { fontSize: 12, color: '#E0E7FF', marginTop: 2 },
  body: { paddingHorizontal: 18, marginTop: -14 },
  subTabs: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  subTab: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  subTabActive: { backgroundColor: '#FFFFFF' },
  subTabText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  subTabTextActive: { color: COLORS.parentPrimary },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text, marginVertical: 10 },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  subText: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  codeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.parentSoft,
    padding: 12,
    borderRadius: 12,
    marginVertical: 12,
  },
  codeLabel: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
  codeBig: { fontSize: 20, fontWeight: '900', color: COLORS.parentPrimaryDark, letterSpacing: 1.5 },
  linkText: { fontSize: 13, fontWeight: '700', color: COLORS.parentPrimary },
  dangerLink: { fontSize: 13, fontWeight: '700', color: COLORS.danger },
  rewardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 18,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  moneyBig: { fontSize: 16, fontWeight: '900', color: COLORS.success, marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 10 },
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
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: COLORS.surface, borderRadius: 20, padding: 20 },
  avatarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 12 },
  avatarPick: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  avatarPickActive: {
    borderColor: COLORS.parentPrimary,
    backgroundColor: COLORS.parentSoft,
  },
  rewardScopeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginTop: 4,
  },
  presetHeaderSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 16,
  },
  targetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  targetChipActive: {
    borderColor: COLORS.childPrimary,
    backgroundColor: COLORS.childSoft,
  },
  targetChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  targetChipTextActive: {
    color: COLORS.childPrimaryDark,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.parentPrimary,
    borderColor: COLORS.parentPrimary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  ageChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  ageChipActive: {
    backgroundColor: COLORS.childSoft,
    borderColor: COLORS.childPrimary,
  },
  ageChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  ageChipTextActive: {
    color: COLORS.childPrimaryDark,
  },
  presetCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  presetCardSelected: {
    borderColor: COLORS.childPrimary,
    backgroundColor: '#FAF5FF',
  },
  presetTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  presetCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  presetCheckActive: {
    backgroundColor: COLORS.childPrimary,
    borderColor: COLORS.childPrimary,
  },
  presetCheckMark: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 13,
  },
  presetEmoji: {
    fontSize: 28,
    marginTop: -2,
  },
  presetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  presetFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  presetBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  agePill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  agePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  customizeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: COLORS.parentSoft,
  },
  customizeBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.parentPrimary,
  },
  presetBottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  presetBottomCount: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  presetBottomTarget: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
