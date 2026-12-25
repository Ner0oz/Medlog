import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { getAvatar } from '../services/avatars';
import { on } from '../services/events';

/** The picture of a person, or null while there is none. Updates when it is changed on another screen. */
export function useAvatar(subjectId: string | null | undefined): string | null {
  const [found, setFound] = useState<{ id: string; uri: string | null } | null>(null);

  const load = useCallback(async (force = false) => {
    if (!subjectId) return;
    const uri = await getAvatar(subjectId, { force });
    setFound({ id: subjectId, uri });
  }, [subjectId]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));
  useEffect(() => on('avatar:changed', (changed) => { if (changed.subjectId === subjectId) void load(true); }), [load, subjectId]);

  return found && found.id === subjectId ? found.uri : null;
}
