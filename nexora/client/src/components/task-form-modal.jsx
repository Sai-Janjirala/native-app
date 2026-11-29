import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Radii, Shadows, Spacing } from '@/constants/theme';
import { addDaysInput, parseDueDateInput, toDateInput } from '@/utils/dates';

const PRIORITIES = ['low', 'medium', 'high'];
const CATEGORIES = ['personal', 'study', 'work'];
const DATE_SHORTCUTS = [
  { label: 'Today', value: () => addDaysInput(0) },
  { label: 'Tomorrow', value: () => addDaysInput(1) },
  { label: 'Next week', value: () => addDaysInput(7) },
];

function labelFor(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function TaskFormContent({ task, initialDate = '', onSave, onClose }) {
  const isEdit = !!task;
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [priority, setPriority] = useState(task?.priority || 'medium');
  const [category, setCategory] = useState(task?.category || 'personal');
  const [dueDate, setDueDate] = useState(task?.dueDate ? toDateInput(task.dueDate) : initialDate);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSave() {
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }

    const parsed = parseDueDateInput(dueDate);
    if (parsed.error) {
      setError(parsed.error);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await onSave({
        title: title.trim(),
        description: description.trim(),
        priority,
        category,
        dueDate: parsed.iso,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not save task.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.modalContainer} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{isEdit ? 'Edit task' : 'New task'}</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Text style={styles.closeText}>Cancel</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Title</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Task title"
            placeholderTextColor={Colors.light.textSecondary}
            maxLength={200}
          />

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Notes or details (optional)"
            placeholderTextColor={Colors.light.textSecondary}
            multiline
            numberOfLines={3}
            maxLength={1000}
          />

          <Text style={styles.label}>Priority</Text>
          <View style={styles.segment}>
            {PRIORITIES.map((p) => {
              const active = priority === p;
              return (
                <Pressable
                  key={p}
                  style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                  onPress={() => setPriority(p)}>
                  <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                    {labelFor(p)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Category</Text>
          <View style={styles.segment}>
            {CATEGORIES.map((c) => {
              const active = category === c;
              return (
                <Pressable
                  key={c}
                  style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                  onPress={() => setCategory(c)}>
                  <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                    {labelFor(c)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Due date (YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            value={dueDate}
            onChangeText={setDueDate}
            placeholder="e.g. 2026-11-30"
            placeholderTextColor={Colors.light.textSecondary}
            maxLength={10}
            autoCapitalize="none"
          />

          <View style={styles.shortcuts}>
            {DATE_SHORTCUTS.map((s) => (
              <Pressable
                key={s.label}
                style={styles.shortcutChip}
                onPress={() => setDueDate(s.value())}>
                <Text style={styles.shortcutText}>{s.label}</Text>
              </Pressable>
            ))}
            {dueDate ? (
              <Pressable style={styles.shortcutChip} onPress={() => setDueDate('')}>
                <Text style={styles.shortcutText}>Clear</Text>
              </Pressable>
            ) : null}
          </View>

          <Pressable
            style={[styles.saveBtn, submitting && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={submitting}>
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveBtnText}>{isEdit ? 'Save changes' : 'Create task'}</Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function TaskFormModal({ visible, task, initialDate = '', onSave, onClose }) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}>
      {visible ? (
        <TaskFormContent
          key={`${task?._id || 'new'}_${initialDate || ''}`}
          task={task}
          initialDate={initialDate}
          onSave={onSave}
          onClose={onClose}
        />
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: { flex: 1, backgroundColor: Colors.light.background },
  flex: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.light.text },
  closeText: { fontSize: 16, color: Colors.light.primary, fontWeight: '600' },
  form: { padding: Spacing.three, gap: Spacing.two },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.textSecondary,
    marginTop: Spacing.one,
  },
  input: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.two,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.light.text,
  },
  textArea: { minHeight: 72, textAlignVertical: 'top' },
  segment: {
    flexDirection: 'row',
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: Radii.md,
    padding: 3,
    gap: 4,
  },
  segmentBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: Radii.sm },
  segmentBtnActive: { backgroundColor: Colors.light.surface, ...Shadows.card },
  segmentText: { fontSize: 13, fontWeight: '600', color: Colors.light.textSecondary },
  segmentTextActive: { color: Colors.light.text },
  shortcuts: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 4 },
  shortcutChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.full,
    backgroundColor: Colors.light.backgroundElement,
  },
  shortcutText: { fontSize: 12, color: Colors.light.textSecondary, fontWeight: '600' },
  saveBtn: {
    backgroundColor: Colors.light.primary,
    borderRadius: Radii.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: Spacing.two,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: Radii.md,
    padding: Spacing.two,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  errorText: { color: Colors.light.danger, fontSize: 13 },
});
