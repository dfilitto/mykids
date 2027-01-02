import React, { useCallback, useState } from 'react';
import {
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { showAlert } from '../../services/feedback';
import {
  Card,
  EmptyState,
  InputField,
  PrimaryButton,
  StatusBadge,
} from '../../components/Ui';
import { AppBackground } from '../../components/AppBackground';
import { COLORS, formatBrlFromCents, formatDateBr } from '../../theme/theme';

export function ChildWalletScreen() {
  const { child, family, refreshSession } = useAuth();
  const [txData, setTxData] = useState({ coins_balance: 0, coins_locked_goals: 0, transactions: [] });
  const [redemptions, setRedemptions] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const [redeemOpen, setRedeemOpen] = useState(false);
  const [coinsInput, setCoinsInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!child?.id) return;
    setRefreshing(true);
    try {
      const [txRes, redRes] = await Promise.all([
        api.getTransactions(child.id),
        api.listRedemptions(),
      ]);
      setTxData(txRes);
      setRedemptions(redRes.redemptions || []);
    } catch (e) {
      showAlert('Erro', e.message || 'Erro ao carregar carteira.');
    } finally {
      setRefreshing(false);
    }
  }, [child?.id]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const coinsPerBrl = family?.coins_per_brl || 10;
  const minRedeem = family?.min_redemption_coins || 50;
  const balance = txData.coins_balance ?? child?.coins_balance ?? 0;
  const locked = txData.coins_locked_goals ?? 0;
  const estimatedCents = Math.round((balance * 100) / Math.max(1, coinsPerBrl));
  const lockedCents = Math.round((locked * 100) / Math.max(1, coinsPerBrl));
  const previewCents = Math.round(((Number(coinsInput) || 0) * 100) / Math.max(1, coinsPerBrl));

  const handleRequestRedemption = async () => {
    const qty = Number(coinsInput) || 0;
    if (qty < minRedeem) {
      showAlert('Mínimo não atingido', `Você precisa de pelo menos ${minRedeem} coins para pedir resgate.`);
      return;
    }
    if (qty > balance) {
      showAlert('Saldo insuficiente', 'Você informou mais coins do que tem disponível.');
      return;
    }

    setSaving(true);
    try {
      await api.requestRedemption({
        coins_amount: qty,
        child_note: noteInput.trim() || null,
      });
      setRedeemOpen(false);
      setCoinsInput('');
      setNoteInput('');
      showAlert('Pedido enviado! 💸', 'Seu pedido de mesada foi enviado para o responsável aprovar.');
      await loadData();
      refreshSession();
    } catch (e) {
      showAlert('Ops', e.message);
    } finally {
      setSaving(false);
    }
  };

  const redStatus = (status) => {
    if (status === 'paid') return { label: 'Pago ✅', tone: 'success' };
    if (status === 'approved') return { label: 'Aprovado', tone: 'info' };
    if (status === 'rejected') return { label: 'Devolvido', tone: 'danger' };
    return { label: 'Aguardando ⏳', tone: 'warning' };
  };

  const txIcon = (type) => {
    if (type === 'earn_task') return { emoji: '⭐', bg: COLORS.successSoft };
    if (type === 'bonus_manual') return { emoji: '🎁', bg: COLORS.coinSoft };
    if (type === 'goal_deposit') return { emoji: '🐷', bg: '#FFF0E5' };
    if (type === 'goal_withdraw') return { emoji: '🎉', bg: '#E0F2FE' };
    if (type === 'redeem_request') return { emoji: '💸', bg: COLORS.dangerSoft };
    return { emoji: '🪙', bg: '#F1F5F9' };
  };

  return (
    <AppBackground fallbackBg="#FFFDF7">
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadData} />}
      >
        <Text style={styles.pageEyebrow}>CONTA DIGITAL INFANTIL</Text>
        <Text style={styles.title}>Minha Carteira</Text>

        {/* Cartao Digital Dourado */}
        <LinearGradient
          colors={['#B45309', '#D97706', '#F59E0B']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.bankCard}
        >
          <View style={styles.bankDecor} />
          <View style={styles.rowBetween}>
            <View style={styles.chipMock} />
            <Text style={styles.cardBrand}>MYKIDS PAY</Text>
          </View>

          <Text style={styles.walletLabel}>Saldo Disponível para Mesada</Text>
          <Text style={styles.walletMoneyBig}>{formatBrlFromCents(estimatedCents)}</Text>
          <Text style={styles.walletCoinsSub}>🪙 {balance} coins livres</Text>

          <View style={styles.cardFooterRow}>
            <View>
              <Text style={styles.footerMiniLabel}>NO COFRINHO</Text>
              <Text style={styles.footerMiniVal}>
                🐷 {locked} coins ({formatBrlFromCents(lockedCents)})
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.footerMiniLabel}>TAXA DA FAMÍLIA</Text>
              <Text style={styles.footerMiniVal}>{coinsPerBrl} coins = R$ 1</Text>
            </View>
          </View>

          <PrimaryButton
            title="💸 Pedir Mesada (Trocar Coins)"
            color="#FFFFFF"
            textStyle={{ color: '#B45309' }}
            onPress={() => {
              setCoinsInput(String(Math.min(balance, Math.max(minRedeem, balance))));
              setRedeemOpen(true);
            }}
            style={{ marginTop: 16 }}
          />
        </LinearGradient>

        {redemptions.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>Meus Pedidos de Mesada</Text>
            {redemptions.map((req) => {
              const st = redStatus(req.status);
              return (
                <Card key={req.id} style={{ paddingVertical: 14 }}>
                  <View style={styles.rowBetween}>
                    <View>
                      <Text style={styles.moneyItem}>{formatBrlFromCents(req.money_amount_cents)}</Text>
                      <Text style={styles.subText}>
                        🪙 {req.coins_amount} coins • {formatDateBr(req.created_at)}
                      </Text>
                    </View>
                    <StatusBadge label={st.label} tone={st.tone} />
                  </View>
                </Card>
              );
            })}
          </>
        ) : null}

        <Text style={styles.sectionTitle}>Extrato de Movimentações</Text>
        {(txData.transactions || []).length === 0 ? (
          <EmptyState
            emoji="📒"
            title="Extrato zerado por enquanto"
            subtitle="Complete suas missões de hoje para começar a ver suas coins entrando aqui!"
          />
        ) : (
          txData.transactions.map((tx) => {
            const positive = tx.amount >= 0;
            const icon = txIcon(tx.type);
            return (
              <Card key={tx.id} style={styles.txCard}>
                <View style={styles.txRow}>
                  <View style={[styles.txIconWrap, { backgroundColor: icon.bg }]}>
                    <Text style={{ fontSize: 20 }}>{icon.emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.txDesc}>{tx.description}</Text>
                    <Text style={styles.subText}>
                      {formatDateBr(tx.created_at)} • Saldo: {tx.balance_after} 🪙
                    </Text>
                  </View>
                  <Text style={[styles.txAmount, { color: positive ? COLORS.success : COLORS.danger }]}>
                    {positive ? `+${tx.amount}` : tx.amount} 🪙
                  </Text>
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      <Modal visible={redeemOpen} transparent animationType="fade" onRequestClose={() => setRedeemOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Trocar Coins por Mesada 💸</Text>
            <Text style={styles.subText}>
              Saldo disponível: {balance} coins • Mínimo: {minRedeem} coins
            </Text>

            <InputField
              label="Quantas coins quer trocar?"
              value={coinsInput}
              onChangeText={(t) => setCoinsInput(t.replace(/\D/g, ''))}
              keyboardType="number-pad"
              style={{ marginTop: 12 }}
            />

            <View style={styles.previewBox}>
              <Text style={styles.previewLabel}>Você vai receber:</Text>
              <Text style={styles.previewMoney}>{formatBrlFromCents(previewCents)}</Text>
            </View>

            <InputField
              label="Recado opcional"
              value={noteInput}
              onChangeText={setNoteInput}
              placeholder="Ex.: Quero comprar um jogo!"
            />

            <View style={styles.btnRow}>
              <PrimaryButton title="Cancelar" outline color={COLORS.textSecondary} onPress={() => setRedeemOpen(false)} style={{ flex: 1 }} />
              <PrimaryButton title="Enviar Pedido" color={COLORS.coin} loading={saving} onPress={handleRequestRedemption} style={{ flex: 1.3 }} />
            </View>
          </View>
        </View>
      </Modal>
      </SafeAreaView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  scroll: { padding: 18, paddingBottom: 34 },
  pageEyebrow: { fontSize: 11, fontWeight: '900', color: COLORS.coinDark, letterSpacing: 1 },
  title: { fontSize: 25, fontWeight: '900', color: COLORS.text, marginBottom: 14 },
  bankCard: {
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#B45309',
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  bankDecor: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.12)',
    top: -60,
    right: -50,
  },
  chipMock: {
    width: 38,
    height: 28,
    borderRadius: 6,
    backgroundColor: 'rgba(254, 243, 199, 0.85)',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  cardBrand: { color: '#FEF3C7', fontWeight: '900', fontSize: 13, letterSpacing: 1.5 },
  walletLabel: { color: '#FEF3C7', fontWeight: '700', fontSize: 12, marginTop: 18 },
  walletMoneyBig: { color: '#FFFFFF', fontWeight: '900', fontSize: 38, letterSpacing: -0.5, marginTop: 2 },
  walletCoinsSub: { color: '#FEF3C7', fontWeight: '800', fontSize: 15, marginTop: 2 },
  cardFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.22)',
  },
  footerMiniLabel: { color: '#FDE68A', fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  footerMiniVal: { color: '#FFFFFF', fontSize: 12, fontWeight: '800', marginTop: 2 },
  sectionTitle: { fontSize: 17, fontWeight: '900', color: COLORS.text, marginBottom: 10, marginTop: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  moneyItem: { fontSize: 17, fontWeight: '900', color: COLORS.text },
  txCard: { paddingVertical: 12, paddingHorizontal: 14, marginBottom: 10 },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  txIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txDesc: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  txAmount: { fontSize: 15, fontWeight: '900' },
  subText: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: COLORS.text },
  previewBox: {
    backgroundColor: COLORS.coinSoft,
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  previewLabel: { fontSize: 12, fontWeight: '700', color: COLORS.coinDark },
  previewMoney: { fontSize: 24, fontWeight: '900', color: COLORS.coinDark },
  btnRow: { flexDirection: 'row', gap: 10 },
});
