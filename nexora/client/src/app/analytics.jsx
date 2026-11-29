import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassCard } from '@/components/glass-card';
import { Icon } from '@/components/icon';
import { ScreenHeader } from '@/components/screen-header';
import { Colors, Radii, Shadows, Spacing } from '@/constants/theme';
import { useTasks } from '@/hooks/use-tasks';

function getMomentumLabel(rate, total) {
  if (total === 0) return 'Fresh slate';
  if (rate === 100) return 'All completed! 🎉';
  if (rate >= 75) return 'Strong finish';
  if (rate >= 50) return 'Halfway there';
  if (rate > 0) return 'In motion';
  return 'Ready to start';
}

function BarChart({ data, maxValue }) {
  const max = maxValue || Math.max(...data.map((d) => d.value), 1);
  return (
    <View style={bar.container}>
      {data.map((item, i) => (
        <View key={i} style={bar.col}>
          <Text style={bar.valueLabel}>{item.value > 0 ? item.value : ''}</Text>
          <View style={bar.track}>
            {item.value > 0 ? (
              <View
                style={[
                  bar.fill,
                  {
                    height: `${Math.max(10, Math.round((item.value / max) * 100))}%`,
                    backgroundColor: item.color || Colors.light.primary,
                  },
                ]}
              />
            ) : null}
          </View>
          <Text style={bar.label} numberOfLines={1}>
            {item.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

function GroupCard({ title, rows }) {
  const ACCENTS = {
    High: '#F43F5E',
    Medium: '#F59E0B',
    Low: '#22C55E',
    Work: '#3B82F6',
    Study: '#8B5CF6',
    Personal: '#10B981',
  };

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {rows.map((row) => {
        const pct = row.total > 0 ? Math.round((row.completed / row.total) * 100) : 0;
        const accent = ACCENTS[row.label] || Colors.light.primary;
        return (
          <View key={row.label} style={styles.groupRow}>
            <View style={styles.groupRowTop}>
              <View style={styles.groupLabel}>
                <View style={[styles.groupDot, { backgroundColor: accent }]} />
                <Text style={styles.groupLabelText}>{row.label}</Text>
              </View>
              <Text style={styles.groupStat}>
                {row.completed}/{row.total} ({pct}%)
              </Text>
            </View>
            <View style={styles.miniProgress}>
              <View
                style={[
                  styles.miniProgressFill,
                  { width: `${pct}%`, backgroundColor: accent },
                ]}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

export default function AnalyticsScreen() {
  const router = useRouter();
  const { tasks, stats, analytics, loading, refreshing, refreshTasks } = useTasks();

  const momentum = useMemo(
    () => getMomentumLabel(stats.completionRate, stats.total),
    [stats.completionRate, stats.total]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshTasks}
            tintColor={Colors.light.primary}
          />
        }>
        <ScreenHeader
          title="Task Progress"
          subtitle="Real-time productivity & completion stats"
        />

        {loading && tasks.length === 0 ? (
          <ActivityIndicator color={Colors.light.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            {/* Primary Progress Summary Card */}
            <GlassCard variant="dark" style={styles.summaryCard}>
              <View style={styles.summaryHeader}>
                <View>
                  <Text style={styles.summaryRate}>{stats.completionRate}%</Text>
                  <Text style={styles.summarySub}>Overall Completion</Text>
                </View>
                <View style={styles.momentumBadge}>
                  <Text style={styles.momentumText}>{momentum}</Text>
                </View>
              </View>

              {/* Dynamic Progress Bar */}
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.min(100, Math.max(0, stats.completionRate))}%` },
                  ]}
                />
              </View>

              {/* Key Metric Counters */}
              <View style={styles.metricsRow}>
                <View style={styles.metricItem}>
                  <Text style={[styles.metricVal, { color: '#22C55E' }]}>
                    {stats.completed}
                  </Text>
                  <Text style={styles.metricLbl}>Completed</Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricItem}>
                  <Text style={[styles.metricVal, { color: '#F59E0B' }]}>
                    {stats.pending}
                  </Text>
                  <Text style={styles.metricLbl}>Pending</Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricItem}>
                  <Text style={[styles.metricVal, { color: '#3B82F6' }]}>
                    {stats.total}
                  </Text>
                  <Text style={styles.metricLbl}>Total Tasks</Text>
                </View>
              </View>
            </GlassCard>

            {/* Quick Actions Row */}
            <View style={styles.actionRow}>
              <Pressable
                style={styles.actionCard}
                onPress={() => router.push('/tasks')}>
                <Icon ios="checklist" android="checklist" size={18} color={Colors.light.primary} />
                <Text style={styles.actionCardText}>View All Tasks</Text>
              </Pressable>
              <Pressable
                style={styles.actionCard}
                onPress={() => router.push('/calendar')}>
                <Icon ios="calendar" android="calendar_month" size={18} color={Colors.light.indigo} />
                <Text style={styles.actionCardText}>Open Calendar</Text>
              </Pressable>
            </View>

            {/* 7-Day Velocity Chart */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Tasks Completed — Last 7 Days</Text>
              <BarChart
                data={analytics.weekly.map((d) => ({
                  label: d.label.split(',')[0],
                  value: d.completed,
                  color: Colors.light.primary,
                }))}
              />
              <View style={styles.chartLegend}>
                <View style={[styles.legendDot, { backgroundColor: Colors.light.primary }]} />
                <Text style={styles.legendText}>Completed Tasks</Text>
              </View>
            </View>

            {/* Daily Breakdown Table */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Daily Breakdown</Text>
              {analytics.weekly.map((day, i) => (
                <View
                  key={i}
                  style={[
                    styles.tableRow,
                    i < analytics.weekly.length - 1 && styles.tableRowBorder,
                  ]}>
                  <Text style={styles.tableLabel} numberOfLines={1}>
                    {day.label}
                  </Text>
                  <Text style={styles.tableVal}>
                    {day.completed} done · {day.created} added
                  </Text>
                </View>
              ))}
            </View>

            {/* Breakdown By Priority */}
            <GroupCard title="Progress by Priority" rows={analytics.byPriority} />

            {/* Breakdown By Category */}
            <GroupCard title="Progress by Category" rows={analytics.byCategory} />

            {/* Recently Completed Tasks */}
            {analytics.recentCompleted.length > 0 ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Recently Completed</Text>
                {analytics.recentCompleted.map((t) => (
                  <View key={t._id} style={styles.recentRow}>
                    <View style={styles.recentIconWrap}>
                      <Icon ios="checkmark.circle.fill" android="check_circle" size={16} color="#22C55E" />
                    </View>
                    <View style={styles.recentContent}>
                      <Text style={styles.recentTitle} numberOfLines={1}>
                        {t.title}
                      </Text>
                      <Text style={styles.recentMeta}>
                        {t.category ? t.category.toUpperCase() : 'GENERAL'} ·{' '}
                        {t.priority ? t.priority.toUpperCase() : 'NORMAL'} ·{' '}
                        {t.completedAt
                          ? new Date(t.completedAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })
                          : 'Completed'}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const bar = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    height: 120,
    marginTop: Spacing.two,
  },
  col: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' },
  track: {
    width: '70%',
    height: 90,
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: Radii.sm,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  fill: { width: '100%', borderRadius: Radii.sm, minHeight: 4 },
  valueLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.light.textSecondary,
    marginBottom: 2,
    minHeight: 14,
  },
  label: {
    fontSize: 10,
    color: Colors.light.textSecondary,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
});

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: Spacing.three, paddingBottom: 110, gap: Spacing.three },

  summaryCard: {
    padding: Spacing.four,
    borderRadius: Radii.xl,
    backgroundColor: '#0F172A',
    borderColor: 'rgba(59, 130, 246, 0.25)',
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  summaryRate: {
    fontSize: 36,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -1,
  },
  summarySub: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 2,
    fontWeight: '600',
  },
  momentumBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.35)',
  },
  momentumText: {
    color: '#60A5FA',
    fontSize: 12,
    fontWeight: '700',
  },

  progressBar: {
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: Spacing.three,
    marginBottom: Spacing.three,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3B82F6',
    borderRadius: 4,
  },

  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: Spacing.two,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  metricItem: {
    alignItems: 'center',
  },
  metricVal: {
    fontSize: 20,
    fontWeight: '800',
  },
  metricLbl: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
    fontWeight: '600',
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },

  actionRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  actionCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.light.surface,
    paddingVertical: 12,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.light.border,
    ...Shadows.card,
  },
  actionCardText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.light.text,
  },

  card: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radii.lg,
    padding: Spacing.three,
    ...Shadows.card,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.light.text,
    marginBottom: Spacing.two,
    letterSpacing: -0.2,
  },

  chartLegend: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12, color: Colors.light.textSecondary, fontWeight: '600' },

  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
  },
  tableRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.border,
  },
  tableLabel: { fontSize: 13, color: Colors.light.text, fontWeight: '600' },
  tableVal: { fontSize: 12, color: Colors.light.textSecondary, fontWeight: '500' },

  groupRow: {
    marginTop: Spacing.two,
    gap: 6,
  },
  groupRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  groupLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  groupDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  groupLabelText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.text,
  },
  groupStat: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.textSecondary,
  },
  miniProgress: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.light.backgroundElement,
    overflow: 'hidden',
  },
  miniProgressFill: {
    height: '100%',
    borderRadius: 3,
  },

  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.border,
  },
  recentIconWrap: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  recentContent: {
    flex: 1,
    gap: 2,
  },
  recentTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.text,
  },
  recentMeta: {
    fontSize: 11,
    color: Colors.light.textSecondary,
  },
});
