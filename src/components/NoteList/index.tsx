import { cn } from '@/lib/utils';
import { useCurrentUserStore } from '@/modules/auth/current-user.state';
import { Note } from '@/modules/notes/note.entity';
import { noteRepository } from '@/modules/notes/note.reporsitory';
import { useNoteStore } from '@/modules/notes/note.state';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { NoteItem } from './NoteItem';

interface NoteListProps {
  layer?: number;
  parentId?: number;
}

export function NoteList({ layer = 0, parentId }: NoteListProps) {
  const params = useParams();
  const id = params.id != null ? parseInt(params.id) : undefined;
  const navigate = useNavigate();
  const noteStore = useNoteStore();
  const notes = noteStore.getAll();
  const { currentUser } = useCurrentUserStore();
  const [expanded, setExpanded] = useState<Map<number, boolean>>(new Map()); // NOTE: 展開状態を管理するためのMap

  const createChild = async (e: React.MouseEvent, parentId: number) => {
    e.stopPropagation();
    const newNote = await noteRepository.create(currentUser!.id, {
      parentId,
    });
    noteStore.set([newNote]);
    setExpanded((prev) => prev.set(parentId, true)); // 新しいノートを作成したら親ノートを展開する
    moveToDetail(newNote.id); // 作成したノートの詳細ページに移動
  };

  const fetchChildren = async (e: React.MouseEvent, note: Note) => {
    e.stopPropagation();
    const children = await noteRepository.find(currentUser!.id, note.id);
    if (children == null) return;
    noteStore.set(children);
    setExpanded((prev) => {
      const newExpanded = new Map(prev);
      newExpanded.set(note.id, !prev.get(note.id)); // トグルする
      return newExpanded;
    });
  };

  const deleteNote = async (e: React.MouseEvent, noteId: number) => {
    e.stopPropagation();
    await noteRepository.delete(noteId);
    noteStore.delete(noteId);
    navigate('/'); // 削除後はトップに戻る
  };

  const moveToDetail = (noteId: number) => {
    navigate(`/notes/${noteId}`);
  };

  return (
    <>
      <p
        className={cn(
          `hidden text-sm font-medium text-muted-foreground/80`,
          layer === 0 && 'hidden'
        )}
        style={{ paddingLeft: layer ? `${layer * 12 + 25}px` : undefined }}
      >
        ページがありません
      </p>
      {notes
        .filter((note) => note.parent_document == parentId)
        .map((note) => {
          return (
            <div key={note.id}>
              <NoteItem
                note={note}
                layer={layer}
                isSelected={id == note.id}
                expanded={expanded.get(note.id)}
                onClick={() => moveToDetail(note.id)}
                onExpand={(e: React.MouseEvent) => fetchChildren(e, note)}
                onCreate={(e) => createChild(e, note.id)} // NOTE: ここもe: React.MouseEventでも良さそう
                onDelete={(e) => deleteNote(e, note.id)}
              />
              {expanded.get(note.id) && (
                <NoteList layer={layer + 1} parentId={note.id} />
              )}
            </div>
          );
        })}
    </>
  );
}
