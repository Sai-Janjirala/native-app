import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/screen-header';
import { Colors, Spacing } from '@/constants/theme';

export default function CalendarScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader title="Calendar" subtitle="Your tasks by date" />
      <View style={styles.content}>
        <Text style={styles.empty}>Calendar view coming soon. Use the Tasks tab to manage your tasks.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.light.background },
  content: { padding: Spacing.three, gap: Spacing.three },
  empty: { fontSize: 15, color: Colors.light.textSecondary, textAlign: 'center', marginTop: 40 },
});
