import * as Haptics from "expo-haptics";
import { useEffect, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { BottomSheet } from "components/settings/BottomSheet";
import { Chip } from "components/ui/Chip";
import { Icon } from "components/ui/Icon";
import { Text } from "components/ui/Text";
import { TextField } from "components/ui/TextField";
import { useTranslation } from "lib/i18n/useTranslation";
import { fonts, opacity, radius, useTheme } from "theme";
import { Glyph } from "./glyphs";

const tap = () => Haptics.selectionAsync().catch(() => {});

/** 11px caps label in ink-muted ("DEAL", "TYPE", "WHAT'S INCLUDED"). */
export function SectionLabel({ children }: { children: string }) {
  return (
    <Text variant="caps" color="inkMuted">
      {children.toUpperCase()}
    </Text>
  );
}

/** Surface track with a raised white segment (Rent / Sell / Lease). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; label: string }[];
  value: T | undefined;
  onChange: (v: T) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.segTrack, { backgroundColor: colors.surface }]} accessibilityRole="radiogroup">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable
            key={o.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => {
              tap();
              onChange(o.id);
            }}
            style={[styles.seg, on && [styles.segOn, { backgroundColor: colors.bg }]]}
          >
            <Text variant="sm" weight={on ? "semibold" : "medium"} color={on ? "ink" : "inkMuted"}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Dashed "+ Other" chip. */
export function AddChip({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.addChip, { borderColor: colors.inkSubtle }, pressed && { opacity: opacity.pressed }]}
    >
      <Icon name="plus" size={12} weight="bold" />
      <Text variant="label">{label}</Text>
    </Pressable>
  );
}

/** Compact 36px chip used for "What's included". */
export function SmallChip(props: { label: string; selected?: boolean; onPress?: () => void }) {
  return <Chip {...props} checkWhenSelected style={styles.smallChip} />;
}

/** Multi-line field with the label row and an optional "142 / 1000" counter. */
export function AreaField({
  label,
  max,
  minHeight = 116,
  value,
  ...rest
}: TextInputProps & { label: string; max?: number; minHeight?: number }) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <Text variant="label">{label}</Text>
        {max ? (
          <Text variant="label" color="inkMuted" style={styles.regular}>
            {(value ?? "").length} / {max}
          </Text>
        ) : null}
      </View>
      <TextInput
        multiline
        value={value}
        maxLength={max}
        textAlignVertical="top"
        placeholderTextColor={colors.inkSubtle}
        selectionColor={colors.ink}
        accessibilityLabel={label}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          styles.area,
          { minHeight, color: colors.ink, backgroundColor: focused ? colors.bg : colors.surface },
          { borderColor: focused ? colors.ink : "transparent" },
        ]}
        {...rest}
      />
    </View>
  );
}

/** Label + surface box with a chevron; opens a picker. */
export function SelectField({
  label,
  value,
  placeholder,
  onPress,
}: {
  label: string;
  value?: string;
  placeholder: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.field, styles.flex]}>
      <Text variant="label">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || placeholder}`}
        onPress={onPress}
        style={({ pressed }) => [styles.select, { backgroundColor: colors.surface }, pressed && { opacity: opacity.pressed }]}
      >
        <Text variant="base" color={value ? "ink" : "inkSubtle"} numberOfLines={1} style={styles.flex}>
          {value || placeholder}
        </Text>
        <Icon name="chevronDown" size={16} weight="bold" />
      </Pressable>
    </View>
  );
}

/** Title + hint on the left, 50×30 ink switch on the right. */
export function ToggleRow({
  title,
  hint,
  value,
  onChange,
}: {
  title: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={title}
      onPress={() => {
        tap();
        onChange(!value);
      }}
      style={styles.toggleRow}
    >
      <View style={styles.flex}>
        <Text variant="base" weight="semibold">
          {title}
        </Text>
        {hint ? (
          <Text variant="label" color="inkMuted" style={styles.regular}>
            {hint}
          </Text>
        ) : null}
      </View>
      <View
        style={[
          styles.track,
          { backgroundColor: value ? colors.ink : colors.line, alignItems: value ? "flex-end" : "flex-start" },
        ]}
      >
        <View style={[styles.thumb, { backgroundColor: value ? colors.bg : "#FFFFFF" }]} />
      </View>
    </Pressable>
  );
}

/** "Bedrooms   (–) 2 (+)" row with a hairline under it. */
export function StepperRow({
  label,
  value,
  onChange,
  min = 0,
  max = 20,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const canDec = value > min;
  const canInc = value < max;
  const step = (d: number) => {
    tap();
    onChange(Math.min(max, Math.max(min, value + d)));
  };
  return (
    <Row label={label}>
      <View style={styles.stepper} accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ now: value, min, max }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("listingForm.details.less", { label })}
          disabled={!canDec}
          onPress={() => step(-1)}
          hitSlop={6}
          style={[styles.stepBtn, { borderColor: colors.line }, !canDec && { opacity: opacity.disabled }]}
        >
          <Glyph name="minus" size={14} />
        </Pressable>
        <Text variant="title" align="center" style={styles.stepValue}>
          {value}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("listingForm.details.more", { label })}
          disabled={!canInc}
          onPress={() => step(1)}
          hitSlop={6}
          style={[styles.stepBtn, { borderColor: colors.ink }, !canInc && { opacity: opacity.disabled }]}
        >
          <Icon name="plus" size={14} weight="bold" />
        </Pressable>
      </View>
    </Row>
  );
}

/** Settings-like row: label left, control right, hairline under. */
export function Row({ label, children, last }: { label: string; children: ReactNode; last?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, !last && { borderBottomColor: colors.line, borderBottomWidth: 1 }]}>
      <Text variant="base" weight="medium">
        {label}
      </Text>
      {children}
    </View>
  );
}

/**
 * Bottom-sheet picker: popular options as chips plus a free-text field, since
 * we can't know every neighbourhood.
 */
export function PickerSheet({
  visible,
  title,
  options,
  value,
  placeholder,
  onClose,
  onPick,
}: {
  visible: boolean;
  title: string;
  options: string[];
  value?: string;
  placeholder: string;
  onClose: () => void;
  onPick: (v: string) => void;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState("");
  useEffect(() => {
    if (visible) setText(value && !options.includes(value) ? value : "");
  }, [visible, value, options]);
  const custom = text.trim();
  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      <TextField
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        autoCapitalize="words"
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={() => custom && onPick(custom)}
        accessibilityLabel={placeholder}
        trailing={
          custom ? (
            <Pressable accessibilityRole="button" hitSlop={10} onPress={() => onPick(custom)}>
              <Text variant="label" underline>
                {t("listingForm.use")}
              </Text>
            </Pressable>
          ) : null
        }
      />
      {options.length > 0 && (
        <ScrollView style={styles.sheetList} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
          {options
            .filter((o) => !custom || o.toLowerCase().includes(custom.toLowerCase()))
            .map((o) => (
              <Chip key={o} label={o} checkWhenSelected selected={o === value} onPress={() => onPick(o)} />
            ))}
        </ScrollView>
      )}
    </BottomSheet>
  );
}

export const fieldStyles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  block: { gap: 10 },
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  regular: { fontFamily: fonts.regular },
  segTrack: { flexDirection: "row", borderRadius: radius.md, padding: 4 },
  seg: { flex: 1, height: 40, alignItems: "center", justifyContent: "center", borderRadius: 10 },
  segOn: {
    shadowColor: "#121212",
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  addChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderStyle: "dashed",
  },
  smallChip: { height: 36, paddingHorizontal: 12 },
  field: { gap: 8 },
  labelRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  area: {
    borderRadius: radius.md,
    borderWidth: 2,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  select: {
    height: 52,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  track: { width: 50, height: 30, borderRadius: radius.full, padding: 3, justifyContent: "center" },
  thumb: { width: 24, height: 24, borderRadius: 12 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12, minHeight: 64 },
  stepper: { flexDirection: "row", alignItems: "center", gap: 16 },
  stepBtn: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  stepValue: { width: 20, fontSize: 18, lineHeight: 22, fontFamily: fonts.display },
  sheetList: { maxHeight: 260 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingBottom: 4 },
});
