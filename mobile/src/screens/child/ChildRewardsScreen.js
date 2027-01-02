import React, { useCallback, useState } from 'react';
import {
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
import { Card, EmptyState, ProgressBar, StatusBadge } from '../../components/Ui';
import { AppBackground } from '../../components/AppBackground';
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
  const lp = profile?.level_progress || {
    level: 1,
    xp_total: 0,
    next_level_xp: 100,
    xp_needed_for_next: 100,
    progress_percent: 0,
  };

  return (
    <AppBackground fallbackBg="#F0F9FF">
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadData} />}
      >
        <LinearGradient
          colors={['#0369A1', '#0284C7', '#4F46E5']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.levelHero}
        >
          <View style={styles.heroDecor} />
          <View style={styles.trophyCircle}>
            <Text style={{ fontSize: 38 }}>🏆</Text>
          </View>
          <Text style={styles.levelEyebrow}>JORNADA DE CONQUISTAS</Text>
          <Text style={styles.levelBig}>Nível {lp.level}</Text>
          <Text style={styles.levelSub}>
            Faltam apenas {lp.xp_needed_for_next} XP para alcançar o Nível {lp.level + 1}!
          </Text>
          <View style={{ width: '100%', marginTop: 14 }}>
            <ProgressBar
              percent={lp.progress_percent}
              color="#FDE047"
              bg="rgba(255,255,255,0.22)"
              height={12}
            />
          </View>
          <Text style={styles.xpFootnote}>
            ⚡ Seu XP acumulado nunca diminui quando você resgata sua mesada!
          </Text>
        </LinearGradient>

        <View style={styles.body}>
          <Text style={styles.sectionTitle}>Trilha de Prêmios</Text>
          {rewards.length === 0 ? (
            <EmptyState
              emoji="🎁"
              title="Nenhum prêmio cadastrado ainda"
              subtitle="Peça para o seu responsável cadastrar prêmios para cada nível que você alcançar!"
            />
          ) : (
            rewards.map((rw, idx) => {
              const isLast = idx === rewards.length - 1;
              const statusBadge = rw.unlocked
                ? rw.delivery_status === 'delivered'
                  ? { label: 'Recebido ✅', tone: 'success' }
                  : { label: 'Desbloqueado! 🎉', tone: 'warning' }
                : { label: `Nível ${rw.level_required} 🔒`, tone: 'info' };

              return (
                <View key={rw.id} style={styles.timelineRow}>
                  <View style={styles.timelineCol}>
                    <View
                      style={[
                        styles.levelNode,
                        rw.unlocked && { backgroundColor: COLORS.success, borderColor: '#A7F3D0' },
                      ]}
                    >
                      <Text style={styles.levelNodeText}>
                        {rw.unlocked ? '✓' : rw.level_required}
                      </Text>
                    </View>
                    {!isLast ? (
                      <View
                        style={[
                          styles.timelineLine,
                          rw.unlocked && { backgroundColor: COLORS.success },
                        ]}
                      />
                    ) : null}
                  </View>

                  <Card
                    style={[
                      styles.rewardCard,
                      rw.unlocked && { borderColor: COLORS.success, borderWidth: 1.5 },
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <View style={styles.rowCenter}>
                        <View style={[styles.iconTile, rw.unlocked && { backgroundColor: COLORS.successSoft }]}>
                          <Text style={{ fontSize: 28 }}>{getRewardEmoji(rw.icon_key)}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.rwTitle}>{rw.title}</Text>
                          {rw.description ? <Text style={styles.rwDesc}>{rw.description}</Text> : null}
                        </View>
                      </View>
                    </View>
                    <View style={{ marginTop: 10 }}>
                      <StatusBadge label={statusBadge.label} tone={statusBadge.tone} />
                    </View>
                  </Card>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
      </SafeAreaView>
    </AppBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  scroll: { paddingBottom: 34 },
  levelHero: {
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 28,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  heroDecor: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: 'rgba(255,255,255,0.1)',
    top: -60,
    left: -50,
  },
  trophyCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  levelEyebrow: { color: '#BAE6FD', fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  levelBig: { fontSize: 32, fontWeight: '900', color: '#FFFFFF', marginTop: 2 },
  levelSub: { fontSize: 13, fontWeight: '700', color: '#E0F2FE', marginTop: 4, textAlign: 'center' },
  xpFootnote: { fontSize: 11, color: '#BAE6FD', marginTop: 10, textAlign: 'center' },
  body: { padding: 18 },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: '#0C4A6E', marginBottom: 14 },
  timelineRow: { flexDirection: 'row', gap: 12 },
  timelineCol: { alignItems: 'center', width: 34 },
  levelNode: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#0284C7',
    borderWidth: 3,
    borderColor: '#BAE6FD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelNodeText: { color: '#FFFFFF', fontWeight: '900', fontSize: 13 },
  timelineLine: {
    width: 3,
    flex: 1,
    backgroundColor: '#CBD5E1',
    marginVertical: 4,
    borderRadius: 2,
  },
  rewardCard: { flex: 1, marginBottom: 14 },
  iconTile: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  rwTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  rwDesc: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
});
