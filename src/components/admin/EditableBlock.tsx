import React from 'react';
import { EyeOff, Pencil } from 'lucide-react';
import { useVisualEditor, type EditableSectionId } from '../../context/VisualEditorContext';

interface EditableBlockProps {
  id: EditableSectionId;
  label: string;
  isHidden?: boolean;
  children: React.ReactNode;
}

/**
 * Wraps storefront sections with zero DOM overhead on the live storefront,
 * while making every block clickable & highlightable inside Visual Editor mode.
 */
export const EditableBlock: React.FC<EditableBlockProps> = ({
  id,
  label,
  isHidden = false,
  children,
}) => {
  const { isVisualEditing, selectedSection, selectSection } = useVisualEditor();

  if (!isVisualEditing) {
    if (isHidden) return null;
    return <>{children}</>;
  }

  const isSelected = selectedSection === id;

  const handleSelectCapture = (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
    selectSection(id);
  };

  if (isHidden) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={handleSelectCapture}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') handleSelectCapture(e);
        }}
        className={`relative mx-3 my-2 rounded-xl border-2 border-dashed px-4 py-3 flex items-center justify-between gap-3 cursor-pointer transition-all ${
          isSelected
            ? 'border-blue-600 bg-blue-50/90 text-blue-900 ring-2 ring-blue-500/30'
            : 'border-neutral-300 bg-neutral-100/90 text-neutral-600 hover:border-blue-400 hover:bg-blue-50/40'
        }`}
      >
        <div className="flex items-center gap-2.5 text-xs font-semibold">
          <EyeOff size={15} className="shrink-0" />
          <span>{label}</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-neutral-200 text-neutral-700">
            Hidden on Website
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white border border-neutral-200 shadow-xs">
          <Pencil size={11} /> Click to Show / Edit
        </span>
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      data-visual-block={id}
      onClickCapture={handleSelectCapture}
      onSubmitCapture={(e) => {
        e.preventDefault();
        e.stopPropagation();
        selectSection(id);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectSection(id);
        }
      }}
      className={`group/vblock relative cursor-pointer transition-all ${
        isSelected
          ? 'ring-2 ring-blue-600 ring-offset-0 z-10'
          : 'hover:ring-2 hover:ring-blue-500/70 hover:z-10'
      }`}
    >
      {/* Floating label pill on hover or selection */}
      <div
        className={`pointer-events-none absolute top-2.5 left-2.5 z-30 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold shadow-md transition-opacity ${
          isSelected
            ? 'opacity-100 bg-blue-600 text-white'
            : 'opacity-0 group-hover/vblock:opacity-100 bg-neutral-900/90 text-white'
        }`}
      >
        <Pencil size={11} />
        <span>{label}</span>
        {isSelected && <span className="text-[10px] opacity-80">• Editing</span>}
      </div>

      {/* Subtle tint overlay when hovered */}
      <div
        className={`pointer-events-none absolute inset-0 z-20 transition-colors ${
          isSelected
            ? 'bg-blue-500/[0.04]'
            : 'bg-transparent group-hover/vblock:bg-blue-500/[0.04]'
        }`}
      />

      {children}
    </div>
  );
};
