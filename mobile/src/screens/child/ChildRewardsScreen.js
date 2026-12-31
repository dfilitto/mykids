import React, { useCallback, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { showAlert } from '../../services/feedback';
import { Card, EmptyState, ProgressBar, StatusBadge } from '../../components/Ui';
import { COLORS, getRewardEmoji } from '../../theme/theme';

export function ChildRewardsScreen() {
  const { child } = useAuth();
  const [rewards, setRewards] = useState([]);
  const [dash, setDash] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!child?.id) return;
    setRefreshing(true);
    try {
      const [rwRes, dashRes] = await Promise.all([
        api.listRewards(),
        api.getChildDashboard(child.id),
      ]);
      setRewards(rwRes.rewards || []);
      setDash(dashRes);
    } catch (e) {
      showAlert('Erro', e.message || 'Falha ao carregar prêmios.');
    } finally {
      setRefreshing(false);
    }
  }, [child?.id]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const profile = dash?.child || child;
  const lp = profile?.level_progress || { level: 1, xp_total: 0, next_level_xp: 100, xp_needed_for_next: 100, progress_percent: 0 };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadData} />}
      >
        <Text style={styles.title}>Níveis & Prêmios 🏆</Text>

        <View style={styles.levelHero}>
          <Text style={styles.levelBig}>⭐ Nível {lp.level}</Text>
          <Text style={styles.levelSub}>
            Faltam apenas {lp.xp_needed_for_next} XP para chegar ao Nível {lp.level + 1}!
          </Text>
          <View style={{ width: '100%', marginTop: 12 }}>
            <ProgressBar
              percent={lp.progress_percent}
              color="#FDE047"
              bg="rgba(255,255,255,0.22)"
              height={12}
            />
          </View>
          <Text style={styles.xpFootnote}>
            XP acumulado nunca diminui quando você resgata sua mesada!
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Trilha de Prêmios da Família</Text>
        {rewards.length === 0 ? (
          <EmptyState
            emoji="🎁"
            title="Nenhum prêmio cadastrado ainda"
            subtitle="Peça para o seu responsável cadastrar prêmios para cada nível que você alcançar!"
          />
        ) : (
          rewards.map((rw) => {
            const statusBadge = rw.unlocked
              ? rw.delivery_status === 'delivered'
                ? { label: 'Recebido ✅', tone: 'success' }
                : { label: 'Desbloqueado! 🎉', tone: 'warning' }
              : { label: `Nível ${rw.level_required} 🔒`, tone: 'purple' };

            return (
              <Card
                key={rw.id}
                style={[
                  { borderColor: rw.unlocked ? COLORS.success : '#DDD6FE' },
                  !rw.unlocked && { opacity: 0.88 },
                ]}
              >
                <View style={styles.rowBetween}>
                  <View style={styles.rowCenter}>
                    <Text style={{ fontSize: 32 }}>{getRewardEmoji(rw.icon_key)}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rwTitle}>{rw.title}</Text>
                      {rw.description ? <Text style={styles.rwDesc}>{rw.description}</Text> : null}
                    </View>
                  </View>
                  <StatusBadge label={statusBadge.label} tone={statusBadge.tone} />
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.childBg },
  scroll: { padding: 18, paddingBottom: 32 },
  title: { fontSize: 23, fontWeight: '900', color: COLORS.childPrimaryDark, marginBottom: 14 },
  levelHero: {
    backgroundColor: '#0284C7',
    borderRadius: 22,
    padding: 20,
    alignItems: 'center',
    marginBottom: 18,
  },
  levelBig: { fontSize: 30, fontWeight: '900', color: '#FFFFFF' },
  levelSub: { fontSize: 13, fontWeight: '700', color: '#E0F2FE', marginTop: 4, textAlign: 'center' },
  xpFootnote: { fontSize: 11, color: '#BAE6FD', marginTop: 10, textAlign: 'center' },
  sectionTitle: { fontSize: 17, fontWeight: '900', color: COLORS.childPrimaryDark, marginBottom: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  rwTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  rwDesc: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
});
