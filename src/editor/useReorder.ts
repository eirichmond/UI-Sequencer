import { useState, type DragEvent } from 'react';
import { dropIndex } from './reorder';

type Over = { index: number; after: boolean };

/**
 * Drag to reorder a list. Only the grip starts a drag, so text fields and
 * buttons in a row keep working normally.
 *
 *   const r = useReorder((id, to) => move(id, to));
 *   <li {...r.item(id, i)} className={r.lineClass(i)}> <span {...r.grip(id)}>⋮⋮</span> ...
 */
export const useReorder = (onMove: (id: string, to: number) => void) => {
  const [armed, setArmed] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; from: number } | null>(null);
  const [over, setOver] = useState<Over | null>(null);

  const reset = () => {
    setArmed(null);
    setDrag(null);
    setOver(null);
  };

  return {
    dragging: drag?.id ?? null,
    grip: (id: string) => ({
      onPointerDown: () => setArmed(id),
      onPointerUp: () => setArmed(null),
      title: 'Drag to reorder',
      className: 'cursor-grab select-none px-1 text-zinc-500 hover:text-zinc-200 active:cursor-grabbing',
    }),
    item: (id: string, index: number) => ({
      draggable: armed === id,
      onDragStart: (e: DragEvent) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', id);
        setDrag({ id, from: index });
      },
      onDragOver: (e: DragEvent) => {
        if (!drag) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const after = e.clientY > r.top + r.height / 2;
        if (over?.index !== index || over.after !== after) setOver({ index, after });
      },
      onDrop: (e: DragEvent) => {
        e.preventDefault();
        if (drag && over) {
          const to = dropIndex(drag.from, over.index, over.after);
          if (to !== drag.from) onMove(drag.id, to);
        }
        reset();
      },
      onDragEnd: reset,
    }),
    /** Classes that draw the drop line above or below row `index`, and dim the row being dragged. */
    lineClass: (index: number, id: string) => {
      const parts: string[] = [];
      if (drag?.id === id) parts.push('opacity-40');
      if (drag && over?.index === index)
        parts.push(
          'relative before:pointer-events-none before:absolute before:inset-x-0 before:h-[3px] before:rounded-full before:bg-sky-400',
          over.after ? 'before:-bottom-[3px]' : 'before:-top-[3px]',
        );
      return parts.join(' ');
    },
  };
};
