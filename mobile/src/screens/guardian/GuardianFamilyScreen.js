import React, { useCallback, useState } from 'react';
import {
  Alert,
  Modal,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { api, API_BASE_URL } from '../../services/api';
import {
  AvatarCircle,
  Card,
  EmptyState,
  InputField,
  PrimaryButton,
  StatusBadge,
} from '../../components/Ui';
import {
  AVATARS,
  COLORS,
  REWARD_ICONS,
  formatBrlFromCents,
  getRewardEmoji,
} from '../../theme/theme';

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

  // Modal Novo Filho
  const [childModal, setChildModal] = useState(false);
  const [childName, setChildName] = useState('');
  const [childNickname, setChildNickname] = useState('');
  const [childAvatar, setChildAvatar] = useState('avatar_astronaut');

  // Modal Novo Premio
  const [rewardModal, setRewardModal] = useState(false);
  const [rewardTitle, setRewardTitle] = useState('');
  const [rewardDesc, setRewardDesc] = useState('');
  const [rewardLevel, setRewardLevel] = useState('2');
  const [rewardIcon, setRewardIcon] = useState('reward_trophy');

  // Modal Bonus Manual
  const [bonusChild, setBonusChild] = useState(null);
  const [bonusAmount, setBonusAmount] = useState('20');
  const [bonusDesc, setBonusDesc] = useState('');

  // PIN
  const [pinInput, setPinInput] = useState('');
  const [pinPassword, setPinPassword] = useState('');
  const [saving, setSaving] = useState(false);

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
      Alert.alert('Erro', e.message || 'Erro ao carregar dados da família.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll])
  );

  const handleCreateChild = async () => {
    if (childName.trim().length < 2) {
      Alert.alert('Atenção', 'Informe o nome da criança.');
      return;
    }
    setSaving(true);
    try {
      const created = await api.createChild({
        name: childName.trim(),
        nickname: childNickname.trim() || null,
        avatar_key: childAvatar,
      });
      setChildModal(false);
      setChildName('');
      setChildNickname('');
      Alert.alert(
        'Filho cadastrado!',
        `Código de acesso de ${created.nickname || created.name}: ${created.access_code}`
      );
      loadAll();
    } catch (e) {
      Alert.alert('Erro', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerateCode = (kid) => {
    Alert.alert(
      'Gerar novo código?',
      `O código antigo (${kid.access_code}) deixará de funcionar e o celular de ${kid.nickname || kid.name} precisará logar com o novo código.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Gerar Novo',
          onPress: async () => {
            try {
              const res = await api.regenerateChildCode(kid.id);
              Alert.alert('Novo código gerado', `Código atual: ${res.access_code}`);
              loadAll();
            } catch (e) {
              Alert.alert('Erro', e.message);
            }
          },
        },
      ]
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
      Alert.alert('Salvo!', 'Regras da mesada atualizadas.');
    } catch (e) {
      Alert.alert('Erro', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleReviewRedemption = async (req, decision) => {
    try {
      await api.reviewRedemption(req.id, { decision });
      Alert.alert(
        'Atualizado',
        decision === 'paid'
          ? 'Resgate marcado como pago!'
          : decision === 'rejected'
            ? 'Pedido recusado e coins devolvidas para a criança.'
            : 'Pedido aprovado!'
      );
      loadAll();
    } catch (e) {
      Alert.alert('Erro', e.message);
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
      Alert.alert('Bônus enviado!', 'As coins já entraram na carteira da criança.');
      loadAll();
    } catch (e) {
      Alert.alert('Erro', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateReward = async () => {
    if (rewardTitle.trim().length < 2) {
      Alert.alert('Atenção', 'Informe o nome do prêmio.');
      return;
    }
    setSaving(true);
    try {
      await api.createReward({
        title: rewardTitle.trim(),
        description: rewardDesc.trim() || null,
        level_required: Number(rewardLevel) || 2,
        icon_key: rewardIcon,
      });
      setRewardModal(false);
      setRewardTitle('');
      setRewardDesc('');
      loadAll();
    } catch (e) {
      Alert.alert('Erro', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeliverReward = async (unlocked) => {
    try {
      await api.deliverUnlockedReward(unlocked.id);
      Alert.alert('Prêmio entregue!', `${unlocked.title} marcado como entregue.`);
      loadAll();
    } catch (e) {
      Alert.alert('Erro', e.message);
    }
  };

  const handleSavePin = async () => {
    if (pinInput.length !== 4) {
      Alert.alert('PIN inválido', 'Digite exatamente 4 números.');
      return;
    }
    setSaving(true);
    try {
      await api.setPin(pinInput, pinPassword || undefined);
      await refreshSession();
      setPinInput('');
      setPinPassword('');
      Alert.alert(
        'PIN salvo!',
        'Agora você já pode ativar o Modo Criança neste aparelho com segurança.'
      );
    } catch (e) {
      Alert.alert('Erro', e.message);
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
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadAll} />}
      >
        <Text style={styles.title}>Família & Gestão</Text>

        <View style={styles.subTabs}>
          {[
            { key: 'children', label: 'Filhos' },
            { key: 'allowance', label: 'Mesada' },
            { key: 'rewards', label: 'Prêmios' },
            { key: 'security', label: 'PIN/Conta' },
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
              onPress={() => setChildModal(true)}
              style={{ marginBottom: 14 }}
            />

            {childrenList.length === 0 ? (
              <EmptyState
                emoji="👶"
                title="Sem filhos cadastrados"
                subtitle="Cadastre seu primeiro filho para gerar o código de acesso individual."
              />
            ) : (
              childrenList.map((kid) => (
                <Card key={kid.id}>
                  <View style={styles.rowCenter}>
                    <AvatarCircle avatarKey={kid.avatar_key} size={48} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{kid.name}</Text>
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
                          Alert.alert('Configure o PIN', 'Defina seu PIN de 4 dígitos abaixo primeiro.');
                          return;
                        }
                        try {
                          await enterSharedChildMode(kid.id);
                        } catch (e) {
                          Alert.alert('Erro', e.message);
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
            <PrimaryButton
              title="+ Novo Prêmio por Nível"
              color={COLORS.parentPrimary}
              onPress={() => setRewardModal(true)}
              style={{ marginBottom: 14 }}
            />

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
                    </View>
                    <StatusBadge label={`Nível ${rw.level_required}`} tone="purple" />
                  </View>
                </Card>
              ))
            )}
          </>
        ) : null}

        {/* SEGURANCA / PIN */}
        {section === 'security' ? (
          <>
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
              <Text style={styles.cardTitle}>Conta Conectada</Text>
              <Text style={styles.subText}>{guardian?.name} ({guardian?.email})</Text>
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
      </ScrollView>

      {/* Modal Cadastrar Filho */}
      <Modal visible={childModal} transparent animationType="fade" onRequestClose={() => setChildModal(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.cardTitle}>Cadastrar Filho</Text>
            <InputField
              label="Nome"
              value={childName}
              onChangeText={setChildName}
              placeholder="Ex.: Lucas Silva"
              style={{ marginTop: 10 }}
            />
            <InputField
              label="Apelido (opcional)"
              value={childNickname}
              onChangeText={setChildNickname}
              placeholder="Ex.: Luquinhas"
            />
            <Text style={styles.codeLabel}>Escolha um Avatar</Text>
            <View style={styles.avatarGrid}>
              {AVATARS.map((av) => (
                <TouchableOpacity
                  key={av.key}
                  onPress={() => setChildAvatar(av.key)}
                  style={[
                    styles.avatarPick,
                    childAvatar === av.key && styles.avatarPickActive,
                  ]}
                >
                  <Text style={{ fontSize: 26 }}>{av.emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.btnRow}>
              <PrimaryButton title="Cancelar" outline color={COLORS.textSecondary} onPress={() => setChildModal(false)} style={{ flex: 1 }} />
              <PrimaryButton title="Cadastrar" color={COLORS.parentPrimary} loading={saving} onPress={handleCreateChild} style={{ flex: 1.3 }} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Novo Premio */}
      <Modal visible={rewardModal} transparent animationType="fade" onRequestClose={() => setRewardModal(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.cardTitle}>Novo Prêmio de Nível</Text>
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
              <PrimaryButton title="Salvar Prêmio" color={COLORS.parentPrimary} loading={saving} onPress={handleCreateReward} style={{ flex: 1.3 }} />
            </View>
          </View>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 18, paddingBottom: 32 },
  title: { fontSize: 23, fontWeight: '900', color: COLORS.text, marginBottom: 14 },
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
  moneyBig: { fontSize: 16, fontWeight: '900', color: COLORS.success, marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 10 },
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
});
