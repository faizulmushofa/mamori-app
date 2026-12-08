import React from 'react';
import { TextInput, View } from 'react-native';
import { useTheme, useThemedStyles } from '../../hooks/useTheme';
import { createStyles } from '../../styles/report.style';
import { REPORT_TITLE_MAX_LENGTH } from '../../lib/constants/report.constants';

interface ReportCaptionInputsProps {
  title: string;
  description: string;
  onTitleChange: (text: string) => void;
  onDescriptionChange: (text: string) => void;
  /** Mode split composer memakai tinggi minimum keterangan lebih ringkas. */
  compact?: boolean;
}

/** Input judul (satu baris) & keterangan (multiline) ala caption Instagram. */
export const ReportCaptionInputs: React.FC<ReportCaptionInputsProps> = ({
  title,
  description,
  onTitleChange,
  onDescriptionChange,
  compact = false,
}) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.captionBlock}>
      <TextInput
        style={styles.titleInput}
        placeholder="Tulis judul masalah singkat..."
        placeholderTextColor={colors.textLight}
        value={title}
        onChangeText={onTitleChange}
        maxLength={REPORT_TITLE_MAX_LENGTH}
      />
      <TextInput
        style={[styles.descInput, compact && { minHeight: 56 }]}
        placeholder="Tulis keterangan detail lokasi gedung UMM, dampak, atau kondisi..."
        placeholderTextColor={colors.textLight}
        value={description}
        onChangeText={onDescriptionChange}
        multiline
        textAlignVertical="top"
      />
    </View>
  );
};
