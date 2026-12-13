"use client";

import { useTranslation } from '../i18n';
import { Dialog } from './ui/Dialog';
import { OptionGrid } from './ui/OptionGrid';

interface SubGenrePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (subGenre: string) => void;
  selectedSubGenre?: string;
  subGenres: string[];
  title?: string;
}

/** BigBox mode's sub-genre picker: every sub-genre of the genre, in a Dialog. */
export function SubGenrePickerModal({ isOpen, title, onClose, onSelect, selectedSubGenre, subGenres }: SubGenrePickerModalProps) {
  const { t } = useTranslation();
  if (!isOpen) {
    return null;
  }
  return (
    <Dialog title={title || t('library.chooseSubGenre')} onClose={onClose} className="max-w-[1100px]">
      <OptionGrid
        options={subGenres.map((subGenre) => ({ label: subGenre, value: subGenre }))}
        selected={selectedSubGenre}
        onPick={onSelect}
        className="md:grid-cols-2 xl:grid-cols-4"
      />
    </Dialog>
  );
}
